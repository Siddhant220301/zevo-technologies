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

const HALF_PI = Math.PI / 2;

// A closed outline of a rounded rectangle whose corners are superellipses
function outline(halfW, halfH, r, n, segments) {
  const points = [];
  const corner = (sx, sy, forward) => {
    for (let k = 0; k <= segments; k++) {
      const t = ((forward ? k : segments - k) / segments) * HALF_PI;
      const x = Math.pow(Math.cos(t), 2 / n);
      const y = Math.pow(Math.sin(t), 2 / n);
      let nx = Math.pow(x, n - 1);
      let ny = Math.pow(y, n - 1);
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l;
      points.push({
        x: sx * (halfW - r + r * x),
        y: sy * (halfH - r + r * y),
        nx: sx * nx,
        ny: sy * ny,
      });
    }
  };
  corner(1, 1, true);
  corner(-1, 1, false);
  corner(-1, -1, true);
  corner(1, -1, false);
  let s = 0;
  points.forEach((p, i) => {
    if (i > 0) s += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
    p.s = s;
  });
  return points;
}

// A quarter turn of an ellipse in a profile. `from`/`to` are angles from the
// upright direction; a = distance in from the outline, h = height
function arc(a0, h0, ra, rh, from, to, steps) {
  const out = [];
  for (let k = 0; k <= steps; k++) {
    const t = from + ((to - from) * k) / steps;
    const sin = Math.sin(t);
    const cos = Math.cos(t);
    const l = Math.hypot(sin / ra, cos / rh);
    out.push({ a: a0 - ra * sin, h: h0 + rh * cos, nr: sin / ra / l, nh: cos / rh / l });
  }
  return out;
}

export function buildPhoneMesh() {
  const vertices = [];
  const indices = [];
  let count = 0;

  const push = (p, n, u, v, mat) => {
    vertices.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, mat);
    return count++;
  };

  // Drags a profile round an outline
  const sweep = (shape, profile, place, mat, uvOf) => {
    const start = count;
    shape.forEach((p) => {
      profile.forEach((q) => {
        const placed = place(
          p.x - p.nx * q.a,
          p.y - p.ny * q.a,
          q.h,
          p.nx * q.nr,
          p.ny * q.nr,
          q.nh
        );
        const uv = uvOf ? uvOf(p, q) : [p.x - p.nx * q.a, p.y - p.ny * q.a];
        push(placed.p, placed.n, uv[0], uv[1], mat);
      });
    });
    const m = profile.length;
    const rows = shape.length;
    for (let i = 0; i < rows; i++) {
      const next = (i + 1) % rows;
      for (let j = 0; j < m - 1; j++) {
        const a = start + i * m + j;
        const b = start + next * m + j;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  };

  // Fills an outline (moved in by `a`) with a flat face
  const face = (shape, a, h, place, mat, scale = 1) => {
    const mid = place(0, 0, h, 0, 0, 1);
    const centre = push(mid.p, mid.n, 0, 0, mat);
    const first = count;
    shape.forEach((p) => {
      const x = p.x - p.nx * a;
      const y = p.y - p.ny * a;
      const placed = place(x, y, h, 0, 0, 1);
      push(placed.p, placed.n, x * scale, y * scale, mat);
    });
    shape.forEach((_, i) => {
      indices.push(centre, first + i, first + ((i + 1) % shape.length));
    });
  };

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
  const circle = (r, segments) =>
    Array.from({ length: segments }, (_, i) => {
      const t = (i / segments) * Math.PI * 2;
      return { x: Math.cos(t) * r, y: Math.sin(t) * r, nx: Math.cos(t), ny: Math.sin(t), s: t * r };
    });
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

  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices), count };
}
