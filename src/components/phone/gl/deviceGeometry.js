import { LAPTOP_STANCE } from "../devices.js";
import { HALF_PI, Mesh, arc, circle, outline } from "./meshTools.js";
import { MAT as PHONE_MAT } from "./phoneGeometry.js";

// The tablet and the laptop, in the same space as the phone: CSS pixels, x
// right, y down, z towards the viewer, origin at the centre of the stage.
// Their live screens are ordinary HTML too (screens/WideScreen.jsx).

export const MAT = { ...PHONE_MAT, SIDE: 20, DECK: 21, UNDER: 22, LID_FRONT: 23, LID_BACK: 24, HINGE: 25, FOOT: 26 };

/* ------------------------------ Tablet ------------------------------ */
// An 11-inch tablet standing upright, as tall on the page as the phone
export const TABLET = {
  W: 462,
  H: 640,
  // Half the thickness
  T: 7.5,
  R: 50,
  N: 2.5,
  EDGE: 2.4,
  EDGE_DEPTH: 3.6,
  SCREEN_INSET: 15.5,
  SCREEN_R: 33,
};
export const TABLET_LENS = { R: 23, RISE: 3.2, GLASS: 18.4, U: -TABLET.W / 2 + 47, V: -TABLET.H / 2 + 47 };
// Keys: on the top edge or the right side, centre along that edge, length
export const TABLET_KEYS = [
  { edge: "top", at: 160, len: 46 },
  { edge: "right", at: -236, len: 40 },
  { edge: "right", at: -182, len: 40 },
];

export function buildTabletMesh() {
  const mesh = new Mesh();
  const { W, H, T, R, N, EDGE, EDGE_DEPTH } = TABLET;
  const shell = outline(W / 2, H / 2, R, N, 24);
  const straight = (x, y, z, nx, ny, nz) => ({ p: [x, y, z], n: [nx, ny, nz] });
  const front = arc(EDGE, T - EDGE_DEPTH, EDGE, EDGE_DEPTH, 0, HALF_PI, 7);
  const back = arc(EDGE, -(T - EDGE_DEPTH), EDGE, EDGE_DEPTH, HALF_PI, Math.PI, 7);
  mesh.sweep(shell, [...front, ...back], straight, MAT.FRAME, (p, q) => [p.s, q.h]);
  mesh.face(shell, EDGE, T, straight, MAT.FRONT);

  // Seen from behind: u to the right, v down, h standing out of the back
  const behind = (cu, cv, base) => (u, v, h, nu, nv, nh) => ({
    p: [-(cu + u), cv + v, -T - base - h],
    n: [-nu, nv, -nh],
  });
  mesh.face(shell.map((p) => ({ ...p, x: -p.x, nx: -p.nx })), EDGE, 0, behind(0, 0, 0), MAT.BACK);

  // One camera
  const { U, V, RISE, GLASS } = TABLET_LENS;
  const ring = circle(TABLET_LENS.R, 48);
  const inner = TABLET_LENS.R - GLASS;
  const at = behind(U, V, 0);
  mesh.sweep(
    ring,
    [
      { a: 0, h: -0.4, nr: 1, nh: 0 },
      ...arc(1.4, RISE - 1.4, 1.4, 1.4, HALF_PI, 0.42, 4),
      { a: inner - 1.2, h: RISE, nr: -0.36, nh: 0.93 },
    ],
    at,
    MAT.LENS_RING
  );
  mesh.sweep(
    ring,
    [
      { a: inner - 1.2, h: RISE, nr: -0.7, nh: 0.7 },
      { a: inner, h: RISE - 1.1, nr: -0.7, nh: 0.7 },
    ],
    at,
    MAT.LENS_WALL
  );
  mesh.face(ring, inner, RISE - 1.1, at, MAT.LENS_GLASS, 1 / GLASS);
  mesh.face(circle(1.7, 20), 0, 0.2, behind(U + 40, V, 0), MAT.MIC, 1 / 1.7);

  TABLET_KEYS.forEach((key) => {
    const capsule = outline(key.len / 2, 2.6, 2.6, 2, 7);
    const place =
      key.edge === "top"
        ? (x, y, h, nx, ny, nh) => ({ p: [key.at + x, -(H / 2 + h), y], n: [nx, -nh, ny] })
        : (x, y, h, nx, ny, nh) => ({ p: [W / 2 + h, key.at + x, y], n: [nh, nx, ny] });
    mesh.sweep(capsule, [{ a: 0, h: -1.5, nr: 1, nh: 0 }, ...arc(0.8, 0.7, 0.8, 0.8, HALF_PI, 0, 3)], place, MAT.KEY);
    mesh.face(capsule, 0.8, 1.5, place, MAT.KEY);
  });

  return mesh.finish();
}

/* ------------------------------ Laptop ------------------------------ */
// A 13-inch laptop. The base lies flat (its deck faces up), the lid turns
// round the hinge at the back; `lid` is its opening angle in degrees.
export const LAPTOP = {
  W: 600,
  // Front to back, and the height of the lid: the same footprint
  D: 384,
  BASE_T: 13,
  LID_T: 7,
  R: 25,
  N: 2.3,
  DECK_Y: LAPTOP_STANCE.DECK_Y,
  // The border is the same all round: 10 at the sides, 11 above and below
  SCREEN: { W: 580, H: 362, TOP: 11, R: 11 },
};
export const HINGE = { Y: LAPTOP_STANCE.HINGE_Y, Z: LAPTOP_STANCE.HINGE_Z };

export function buildLaptopMesh() {
  const mesh = new Mesh();
  const { W, D, BASE_T, LID_T, R, N, DECK_Y } = LAPTOP;
  const plate = outline(W / 2, D / 2, R, N, 18);

  /* Base: a flat slab, deck up */
  const onBase = (x, y, h, nx, ny, nh) => ({ p: [x, DECK_Y - h, y], n: [nx, -nh, ny] });
  mesh.sweep(
    plate,
    [...arc(2, -1.8, 2, 1.8, 0, HALF_PI, 5), ...arc(8, -(BASE_T - 7), 8, 7, HALF_PI, Math.PI, 7)],
    onBase,
    MAT.SIDE
  );
  mesh.face(plate, 2, 0, onBase, MAT.DECK);
  mesh.face(plate, 8, -BASE_T, onBase, MAT.UNDER);
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sy]) => {
    const foot = (x, y, h, nx, ny, nh) => onBase(sx * (W / 2 - 52) + x, sy * (D / 2 - 42) + y, -BASE_T - h, nx, ny, -nh);
    mesh.sweep(circle(9, 24), arc(1.4, 0, 1.4, 1.4, 0, HALF_PI, 3), foot, MAT.FOOT);
    mesh.face(circle(9, 24), 1.4, 1.4, foot, MAT.FOOT);
  });
  // The bar the lid turns on
  mesh.sweep(
    circle(4.6, 18),
    [
      { a: 0, h: -212, nr: 1, nh: 0 },
      { a: 0, h: 212, nr: 1, nh: 0 },
    ],
    (x, y, h, nx, ny, nh) => ({ p: [h, HINGE.Y + 1.5 + y, HINGE.Z - 3 + x], n: [nh, ny, nx] }),
    MAT.HINGE
  );
  mesh.part("base");

  /* Lid, in its own space: hinge at 0, top edge at -D, screen facing +z */
  const onLid = (x, y, z, nx, ny, nz) => ({ p: [x, y - D / 2, z], n: [nx, ny, nz] });
  mesh.sweep(
    plate,
    [...arc(1.3, -1.3, 1.3, 1.3, 0, HALF_PI, 4), ...arc(3, -(LID_T - 3), 3, 3, HALF_PI, Math.PI, 5)],
    onLid,
    MAT.SIDE
  );
  mesh.face(plate, 1.3, 0, onLid, MAT.LID_FRONT);
  mesh.face(plate, 3, -LID_T, onLid, MAT.LID_BACK);
  mesh.part("lid");

  return mesh.finish();
}

/* The keyboard: rows of keys, each [width in units, what is printed on it] */
export const KEYBOARD = {
  // One unit = one key with its gap; every row adds up to 14.5
  UNIT: 34.6,
  GAP: 4.2,
  TOP: 26,
  // Black bed the keys stand in, and the speakers on both sides of it
  BED: 5,
  SPEAKER: { W: 17, AWAY: 9 },
  ROWS: [
    { h: 20, keys: [[1.5, "esc"], ...Array.from({ length: 12 }, (_, i) => [1, `F${i + 1}`]), [1, "○"]] },
    { h: 33, keys: [..."`1234567890-="].map((c) => [1, c]).concat([[1.5, "delete"]]) },
    { h: 33, keys: [[1.5, "tab"], ...[..."QWERTYUIOP[]\\"].map((c) => [1, c])] },
    { h: 33, keys: [[1.8, "caps lock"], ...[..."ASDFGHJKL;'"].map((c) => [1, c]), [1.7, "return"]] },
    { h: 33, keys: [[2.35, "shift"], ...[..."ZXCVBNM,./"].map((c) => [1, c]), [2.15, "shift"]] },
    {
      h: 33,
      keys: [[1, "fn"], [1, "⌃"], [1, "⌥"], [1.25, "⌘"], [5.25, ""], [1.25, "⌘"], [1, "⌥"], [2.75 / 3, "◂"], [2.75 / 3, "↕"], [2.75 / 3, "▸"]],
    },
  ],
  PAD: { W: 252, H: 146, BOTTOM: 10, R: 9 },
};
