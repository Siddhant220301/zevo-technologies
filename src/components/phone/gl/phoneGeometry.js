import { HALF_PI, Mesh, arc, circle, outline } from "./meshTools.js";

// The phone's body as one triangle mesh, built once in the phone's own space:
// CSS pixels, x right, y down, z towards the viewer, origin at the centre of
// the body. Proportions follow a current large "Pro" phone (163 x 77.6 x 8.25
// mm at 4.07 px per mm). The live screen is ordinary HTML under this mesh; it
// shows through the opening the shader leaves in the front glass.

export const BODY = {
  W: 316,
  H: 652,
  // Half the thickness
  T: 16,
  // Corners follow a superellipse (continuous curvature, no visible join with
  // the straight sides) instead of a circular arc
  R: 74,
  N: 3.05,
  // Metal visible from the front, and how far its rounding reaches down the side
  EDGE: 3,
  EDGE_DEPTH: 5.4,
  // Metal edge plus black border: where the live screen starts
  SCREEN_INSET: 9,
};

// What the shader paints a surface as
export const MAT = {
  FRAME: 0,
  FRONT: 1,
  BACK: 2,
  PLATEAU: 3,
  LENS_RING: 4,
  LENS_WALL: 5,
  LENS_GLASS: 6,
  FLASH: 7,
  LIDAR: 8,
  MIC: 9,
  KEY: 10,
};

// Camera island, seen from behind: distance from the top-left corner of the
// back, size, and how far it stands out
export const CAMERA = { INSET: 15, SIZE: 160, R: 58, N: 3, RISE: 6.5 };
const CAM_U = -BODY.W / 2 + CAMERA.INSET + CAMERA.SIZE / 2;
const CAM_V = -BODY.H / 2 + CAMERA.INSET + CAMERA.SIZE / 2;
export const LENS = { R: 33, RISE: 7.5, GLASS: 26.6 };
export const LENSES = [
  [CAM_U - 38, CAM_V - 38],
  [CAM_U - 38, CAM_V + 38],
  [CAM_U + 36, CAM_V],
];

// Side keys: which side, centre along the height, length
export const KEYS = [
  { side: -1, y: -205, len: 26 }, // action
  { side: -1, y: -146, len: 46 }, // volume up
  { side: -1, y: -90, len: 46 }, // volume down
  { side: 1, y: -116, len: 76 }, // side button
];

export function buildPhoneMesh() {
  const mesh = new Mesh();
  const sweep = mesh.sweep.bind(mesh);
  const face = mesh.face.bind(mesh);
  const { W, H, T, R, N, EDGE, EDGE_DEPTH } = BODY;

  /* ---------- Frame: flat sides, softly rounded into the two glasses ---------- */
  const shell = outline(W / 2, H / 2, R, N, 26);
  const straight = (x, y, z, nx, ny, nz) => ({ p: [x, y, z], n: [nx, ny, nz] });
  const front = arc(EDGE, T - EDGE_DEPTH, EDGE, EDGE_DEPTH, 0, HALF_PI, 8);
  const back = arc(EDGE, -(T - EDGE_DEPTH), EDGE, EDGE_DEPTH, HALF_PI, Math.PI, 8);
  sweep(shell, [...front, ...back], straight, MAT.FRAME, (p, q) => [p.s, q.h]);
  face(shell, EDGE, T, straight, MAT.FRONT);

  // Seen from behind: u to the right, v down, h standing out of the back
  const behind = (cu, cv, base) => (u, v, h, nu, nv, nh) => ({
    p: [-(cu + u), cv + v, -T - base - h],
    n: [-nu, nv, -nh],
  });
  const backMirror = shell.map((p) => ({ ...p, x: -p.x, nx: -p.nx }));
  face(backMirror, EDGE, 0, behind(0, 0, 0), MAT.BACK);

  /* ---------- Camera island: one piece with the back, flowing up out of it ---------- */
  const island = outline(CAMERA.SIZE / 2, CAMERA.SIZE / 2, CAMERA.R, CAMERA.N, 18);
  const onIsland = behind(CAM_U, CAM_V, 0);
  const rise = CAMERA.RISE;
  const foot = [];
  for (let k = 0; k <= 5; k++) {
    const t = (k / 5) * HALF_PI;
    foot.push({ a: -3 * (1 - Math.sin(t)), h: 3 * (1 - Math.cos(t)), nr: Math.sin(t), nh: Math.cos(t) });
  }
  const shoulder = arc(3.4, rise - 3.4, 3.4, 3.4, HALF_PI, 0, 6);
  sweep(island, [...foot, ...shoulder], onIsland, MAT.PLATEAU);
  face(island, 3.4, rise, onIsland, MAT.PLATEAU);

  /* ---------- Three lens barrels ---------- */
  const ring = circle(LENS.R, 56);
  const top = LENS.RISE;
  const inner = LENS.R - LENS.GLASS;
  LENSES.forEach(([u, v]) => {
    const at = behind(u, v, rise);
    sweep(
      ring,
      [
        { a: 0, h: -0.4, nr: 1, nh: 0 },
        ...arc(1.6, top - 1.6, 1.6, 1.6, HALF_PI, 0.42, 4),
        // The top is very slightly domed, so its shine runs round the ring
        { a: inner - 1.4, h: top, nr: -0.36, nh: 0.93 },
      ],
      at,
      MAT.LENS_RING
    );
    sweep(
      ring,
      [
        { a: inner - 1.4, h: top, nr: -0.7, nh: 0.7 },
        { a: inner, h: top - 1.3, nr: -0.7, nh: 0.7 },
      ],
      at,
      MAT.LENS_WALL
    );
    face(ring, inner, top - 1.3, at, MAT.LENS_GLASS, 1 / LENS.GLASS);
  });

  /* ---------- Flash, depth sensor, microphone ---------- */
  const spot = (u, v, r, mat) => face(circle(r, 32), 0, 0.25, behind(CAM_U + u, CAM_V + v, rise), mat, 1 / r);
  spot(39, -53, 9.6, MAT.FLASH);
  spot(39, 53, 9.6, MAT.LIDAR);
  spot(2, -56, 2, MAT.MIC);

  /* ---------- Side keys: capsules standing out of the frame ---------- */
  KEYS.forEach((key) => {
    const capsule = outline(key.len / 2, 4.6, 4.6, 2, 8);
    const at = (x, y, h, nx, ny, nh) => ({
      p: [key.side * (W / 2 + h), key.y + x, y],
      n: [key.side * nh, nx, ny],
    });
    sweep(capsule, [{ a: 0, h: -1.5, nr: 1, nh: 0 }, ...arc(1.1, 1.1, 1.1, 1.1, HALF_PI, 0, 4)], at, MAT.KEY);
    face(capsule, 1.1, 2.2, at, MAT.KEY);
  });

  return mesh.finish();
}
