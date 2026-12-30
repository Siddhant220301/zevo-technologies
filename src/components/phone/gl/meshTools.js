// Shared tools for building the device bodies (phoneGeometry.js and
// deviceGeometry.js): outlines, rounded profiles and the mesh they add up to.

export const HALF_PI = Math.PI / 2;

// A closed outline of a rounded rectangle whose corners are superellipses
export function outline(halfW, halfH, r, n, segments) {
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

export const circle = (r, segments) =>
  Array.from({ length: segments }, (_, i) => {
    const t = (i / segments) * Math.PI * 2;
    return { x: Math.cos(t) * r, y: Math.sin(t) * r, nx: Math.cos(t), ny: Math.sin(t), s: t * r };
  });

// A quarter turn of an ellipse in a profile. `from`/`to` are angles from the
// upright direction; a = distance in from the outline, h = height
export function arc(a0, h0, ra, rh, from, to, steps) {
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

/**
 * Collects one triangle mesh: position, normal, texture position and material
 * for every corner. `part()` closes a piece that moves on its own (a lid).
 */
export class Mesh {
  constructor() {
    this.vertices = [];
    this.indices = [];
    this.count = 0;
    this.parts = [];
    this.partStart = 0;
  }

  push(p, n, u, v, mat) {
    this.vertices.push(p[0], p[1], p[2], n[0], n[1], n[2], u, v, mat);
    return this.count++;
  }

  // Drags a profile round an outline
  sweep(shape, profile, place, mat, uvOf) {
    const start = this.count;
    shape.forEach((p) => {
      profile.forEach((q) => {
        const placed = place(p.x - p.nx * q.a, p.y - p.ny * q.a, q.h, p.nx * q.nr, p.ny * q.nr, q.nh);
        const uv = uvOf ? uvOf(p, q) : [p.x - p.nx * q.a, p.y - p.ny * q.a];
        this.push(placed.p, placed.n, uv[0], uv[1], mat);
      });
    });
    const m = profile.length;
    const rows = shape.length;
    for (let i = 0; i < rows; i++) {
      const next = (i + 1) % rows;
      for (let j = 0; j < m - 1; j++) {
        const a = start + i * m + j;
        const b = start + next * m + j;
        this.indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  // Fills an outline (moved in by `a`) with a flat face
  face(shape, a, h, place, mat, scale = 1) {
    const mid = place(0, 0, h, 0, 0, 1);
    const centre = this.push(mid.p, mid.n, 0, 0, mat);
    const first = this.count;
    shape.forEach((p) => {
      const x = p.x - p.nx * a;
      const y = p.y - p.ny * a;
      const placed = place(x, y, h, 0, 0, 1);
      this.push(placed.p, placed.n, x * scale, y * scale, mat);
    });
    shape.forEach((_, i) => {
      this.indices.push(centre, first + i, first + ((i + 1) % shape.length));
    });
  }

  part(name) {
    this.parts.push({ name, first: this.partStart, count: this.indices.length - this.partStart });
    this.partStart = this.indices.length;
  }

  finish() {
    if (this.partStart < this.indices.length) this.part("body");
    return {
      vertices: new Float32Array(this.vertices),
      indices: new Uint16Array(this.indices),
      count: this.count,
      parts: this.parts,
    };
  }
}
