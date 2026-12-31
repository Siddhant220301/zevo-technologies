import { BODY, CAMERA, KEYS, LENS, LENSES, MAT } from "./phoneGeometry.js";

// The phone is lit the way a product is photographed: a few large soft lights
// in a plain room. Every surface mirrors that room, per pixel, so highlights
// run along the metal and across the glass as the phone turns. Directions are
// in screen space: x right, y down, z towards the viewer.

export const num = (v) => (Number.isInteger(v) ? `${v}.0` : `${Number(v.toFixed(5))}`);
const vec3 = (v) => `vec3(${v.map(num).join(", ")})`;
const norm = (v) => {
  const l = Math.hypot(...v);
  return v.map((c) => c / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// Rectangular soft lights: where each hangs, half its width and height. Their
// colours and power change with the page's light and dark chapters.
const LIGHTS = [
  { at: [-0.7, -0.5, 0.42], size: [0.4, 0.8] }, // key, upper left
  { at: [0.93, -0.22, -0.26], size: [0.2, 0.85] }, // edge light, right
  { at: [-0.92, -0.2, -0.36], size: [0.2, 0.8] }, // edge light, left
  { at: [0.1, -0.98, 0.16], size: [1.3, 0.3] }, // overhead
];
export const LIGHT_COUNT = LIGHTS.length;

const lightBasis = LIGHTS.map(({ at, size }) => {
  const c = norm(at);
  const up = Math.abs(c[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const r = norm(cross(up, c));
  return { c, r, u: cross(c, r), size };
});

export const BODY_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in float aMat;
uniform mat3 uRot;
uniform vec3 uPos;
uniform vec2 uView;
uniform float uEye;
centroid out vec3 vPos;
centroid out vec3 vNormal;
centroid out vec3 vLocal;
centroid out vec2 vUv;
flat out int vMat;
void main() {
  vec3 w = uRot * aPos + uPos;
  vPos = w;
  vNormal = uRot * aNormal;
  vLocal = aPos;
  vUv = aUv;
  vMat = int(aMat + 0.5);
  // The same projection as CSS "perspective", so the live screen and this
  // body can never drift apart
  gl_Position = vec4(w.x / uView.x, -w.y / uView.y, -w.z / 1200.0 + 0.3, (uEye - w.z) / uEye);
}`;

// What every body's fragment shader starts with: inputs, the room and its
// lights, and a few drawing tools (deviceShaders.js uses it too)
export const FRAGMENT_HEAD = `#version 300 es
precision highp float;
precision highp int;
centroid in vec3 vPos;
centroid in vec3 vNormal;
centroid in vec3 vLocal;
centroid in vec2 vUv;
flat in int vMat;
uniform mat3 uRot;
uniform float uEye;
uniform float uFinish;   // 0 black titanium, 1 natural titanium
uniform float uScreenOn; // 0 display off, 1 on
uniform float uGlass;    // strength of the reflection over the live screen
uniform vec4 uSway;      // the room leans a little with the cursor (cos, sin, cos, sin)
uniform vec3 uLight[${LIGHT_COUNT}];
uniform vec3 uSky;
uniform vec3 uFloor;
uniform vec3 uWindow;
uniform sampler2D uLogo;
out vec4 outColor;

const vec3 L_AT[${LIGHT_COUNT}] = vec3[${LIGHT_COUNT}](${lightBasis.map((l) => vec3(l.c)).join(", ")});
const vec3 L_RIGHT[${LIGHT_COUNT}] = vec3[${LIGHT_COUNT}](${lightBasis.map((l) => vec3(l.r)).join(", ")});
const vec3 L_UP[${LIGHT_COUNT}] = vec3[${LIGHT_COUNT}](${lightBasis.map((l) => vec3(l.u)).join(", ")});
const vec2 L_SIZE[${LIGHT_COUNT}] = vec2[${LIGHT_COUNT}](${lightBasis
  .map((l) => `vec2(${num(l.size[0])}, ${num(l.size[1])})`)
  .join(", ")});

// What the room looks like in direction d. Rough surfaces see it blurred.
// The lights are near, not infinitely far, so a long flat side picks up a
// gradient along its length.
vec3 room(vec3 d, float rough, float lights) {
  d = normalize(d * 1150.0 + vPos);
  d.xz = mat2(uSway.x, uSway.y, -uSway.y, uSway.x) * d.xz;
  d.yz = mat2(uSway.z, uSway.w, -uSway.w, uSway.z) * d.yz;
  float blur = mix(0.06, 0.95, rough);
  vec3 c = mix(uFloor, uSky, smoothstep(-0.9, 0.9, -d.y));
  // The side of the room behind the visitor is in shade
  c *= 1.0 - 0.7 * smoothstep(0.1, 0.95, d.z) * (1.0 - rough);
  // The glass over the live screen mirrors the room, not its lights
  if (lights <= 0.0) return c;
  for (int i = 0; i < ${LIGHT_COUNT}; i++) {
    float k = dot(d, L_AT[i]);
    vec2 q = abs(vec2(dot(d, L_RIGHT[i]), dot(d, L_UP[i])) / max(k, 0.05)) - L_SIZE[i];
    vec2 e = 1.0 - smoothstep(vec2(-blur), vec2(blur), q);
    c += uLight[i] * (e.x * e.y * step(0.05, k) * lights);
  }
  return c;
}

float fresnel(float nv, float f0) {
  return f0 + (1.0 - f0) * pow(1.0 - nv, 5.0);
}

float sdCapsule(vec2 p, float halfLen, float r) {
  p.x = max(abs(p.x) - (halfLen - r), 0.0);
  return length(p) - r;
}

// 1 on a line of half width w around d = 0
float line(float d, float w, float aa) {
  return 1.0 - smoothstep(w - aa, w + aa, abs(d));
}

// 1 inside (d < 0)
float inside(float d, float aa) {
  return 1.0 - smoothstep(-aa, aa, d);
}

`;

// The start of main(): what a material may set before the lighting
export const SURFACE = `  vec3 n = normalize(vNormal);
  vec3 v = normalize(vec3(0.0, 0.0, uEye) - vPos);
  vec3 wide = fwidth(vLocal);
  float aa = 0.7 * max(wide.x, max(wide.y, wide.z)) + 0.02;

  // Each material only describes itself here; the lighting is worked out once,
  // below, for all of them
  vec3 albedo = vec3(0.0);
  vec3 shine = vec3(0.04);   // reflection strength and colour, face on
  float rough = 0.3;
  float lights = 1.0;        // how much of the direct lights it mirrors
  vec3 brush = vec3(0.0);    // direction the metal is brushed in
  vec3 emit = vec3(0.0);
  vec3 n2 = n;               // second, inner reflection (camera lenses)
  vec3 shine2 = vec3(0.0);
  float shade = 1.0;
  float hidden = 0.0;        // painted over with \`paint\`
  vec3 paint = vec3(0.002);
  float through = 0.0;       // the live screen shows through
  bool pane = false;         // the front glass
  float rim = 0.0;           // and the distance to its edge
`;

// A camera lens. Expects its texture position from -1 to 1 across the glass.
export const lensGlass = (radius) => `    // Glass elements at different depths, so they shift as the phone turns
    vec2 q = vUv;
    float r = length(q);
    vec3 e = transpose(uRot) * v;
    vec2 slant = -vec2(-e.x, e.y) / max(-e.z, 0.3);
    float s = aa / ${num(radius)};
    float r1 = length(q + slant * 0.10);
    float r2 = length(q + slant * 0.26);
    vec2 q3 = q + slant * 0.46;
    float r3 = length(q3);
    float r4 = length(q + slant * 0.62);
    emit = vec3(0.0018, 0.002, 0.003);
    emit += vec3(0.024, 0.026, 0.034) * line(r1 - 0.80, 0.014, s) + vec3(0.008) * smoothstep(0.80, 0.52, r1);
    emit = mix(emit, vec3(0.001, 0.0012, 0.0024), inside(r2 - 0.55, s));
    emit += vec3(0.040, 0.044, 0.060) * line(r2 - 0.555, 0.012, s);
    vec3 coat = mix(vec3(0.012, 0.036, 0.120), vec3(0.070, 0.018, 0.120), smoothstep(-0.30, 0.30, q3.x + q3.y));
    emit += coat * (1.0 - smoothstep(0.22, 0.40, r3)) * (0.35 + dot(uSky, vec3(0.5)));
    emit = mix(emit, vec3(0.0006), (1.0 - smoothstep(0.13, 0.16, r4)) * 0.9);
    // The curved front element mirrors the lights as bent windows; a fainter
    // green reflection sits deeper inside
    n = normalize(uRot * vec3(-q.x * 0.66, q.y * 0.66, -1.0));
    shine = mix(vec3(0.026, 0.034, 0.048), vec3(0.046, 0.028, 0.050), r);
    rough = 0.0;
    n2 = normalize(uRot * vec3(q.x * 0.95, -q.y * 0.95, -1.0));
    shine2 = vec3(0.004, 0.020, 0.015) * (1.0 - smoothstep(0.42, 0.8, r));
    shade = 1.0 - 0.8 * smoothstep(0.92, 1.0, r);
`;

// The end of main(): the lighting, worked out once for all materials
export const LIGHTING = `  float nv = clamp(dot(n, v), 0.0, 1.0);
  vec3 r = reflect(-v, n);
  // The room is the costly part, so it is only looked up where it shows: three
  // times on brushed metal, once on glass (most of the picture is the live
  // screen, which only needs its reflection)
  vec3 mirrored = room(r, rough, lights);
  if (dot(brush, brush) > 0.0) {
    mirrored *= 0.46;
    mirrored += room(r + brush * 0.24, rough, lights) * 0.27;
    mirrored += room(r - brush * 0.24, rough, lights) * 0.27;
  }
  vec3 f = shine + (1.0 - shine) * pow(1.0 - nv, 5.0) * (1.0 - rough);
  vec3 c = emit + mirrored * f;
  if (through < 0.999 && dot(albedo, albedo) > 0.0) c += albedo * room(n, 1.0, 1.0) * 1.25;
  if (dot(shine2, shine2) > 0.0) c += room(reflect(-v, n2), 0.1, 1.0) * shine2;

  // The front glass mirrors two tall windows, one to each side, that cross
  // the screen as the device turns from one side of the page to the other
  if (pane) {
    vec3 w = normalize(r * 1150.0 + vPos);
    float tall = abs(w.x) + w.y * 0.22;
    float lit = smoothstep(0.40, 0.56, tall) * (1.0 - smoothstep(0.62, 0.98, tall));
    c += uWindow * lit * fresnel(nv, 0.04) * (1.0 - smoothstep(-2.0, 0.0, rim));
  }

  c = mix(c * shade, paint, hidden);

  // Soft shoulder, so bright lights roll off instead of clipping
  vec3 shown = pow(1.0 - exp(-c * 1.15), vec3(1.0 / 2.2));
  // Over the live screen only a trace of the reflection stays: a lit display
  // outshines the room
  vec3 veil = pow(1.0 - exp(-c * uGlass), vec3(1.0 / 2.2));
  float cover = clamp(dot(veil, vec3(0.28)), 0.0, 1.0);
  outColor = mix(vec4(shown, 1.0), vec4(veil, cover), through);
}`;

export const BODY_FRAGMENT = `${FRAGMENT_HEAD}
const vec2 HALF = vec2(${num(BODY.W / 2)}, ${num(BODY.H / 2)});

float sdBody(vec2 p, float inset) {
  vec2 b = HALF - inset;
  float r = ${num(BODY.R)} - 1.2 * inset;
  vec2 q = abs(p) - b + r;
  if (q.x > 0.0 && q.y > 0.0) return pow(pow(q.x, ${num(BODY.N)}) + pow(q.y, ${num(BODY.N)}), ${num(1 / BODY.N)}) - r;
  return max(q.x, q.y) - r;
}

vec2 bodyNormal(vec2 p) {
  vec2 q = abs(p) - HALF + ${num(BODY.R)};
  vec2 s = sign(p);
  if (q.x > 0.0 && q.y > 0.0) return normalize(pow(q, vec2(${num(BODY.N - 1)}))) * s;
  return q.x > q.y ? vec2(s.x, 0.0) : vec2(0.0, s.y);
}

void main() {
${SURFACE}  vec2 behind = vec2(-vLocal.x, vLocal.y);
  vec2 logo = texture(uLogo, behind / vec2(112.0, 28.0) + 0.5).rg;

  if (vMat == ${MAT.FRAME} || vMat == ${MAT.KEY}) {
    vec3 p = vLocal;
    shine = mix(vec3(0.074, 0.076, 0.084), vec3(0.560, 0.520, 0.470), uFinish);
    rough = 0.24;
    brush = uRot[2];
    if (vMat == ${MAT.FRAME}) {
      float sideX = step(HALF.x - 6.0, abs(p.x));
      float sideY = step(HALF.y - 6.0, abs(p.y));

      // Antenna breaks: thin polymer lines across the band
      float seam = sideX * line(abs(p.y) - (HALF.y - 82.0), 0.9, aa);
      seam = max(seam, sideY * step(p.y, 0.0) * line(p.x - (HALF.x - 90.0), 0.9, aa));
      seam = max(seam, sideY * step(0.0, p.y) * line(p.x + (HALF.x - 90.0), 0.9, aa));
      albedo = mix(vec3(0.030), vec3(0.330, 0.305, 0.275), uFinish) * seam;
      shine = mix(shine, vec3(0.03), seam * 0.9);

      // A dark hairline round every key
      float gap = 0.0;
${KEYS.map(
  (k) =>
    `      gap = max(gap, step(0.0, p.x * ${num(k.side)}) * sideX * line(sdCapsule(vec2(p.y - ${num(k.y)}, p.z), ${num(
      k.len / 2 + 1
    )}, 5.6), 0.7, aa));`
).join("\n")}
      shade *= 1.0 - 0.85 * gap;

      // Bottom edge: port, screws, speaker holes
      if (p.y > HALF.y - 3.0) {
        float port = sdCapsule(p.xz, 18.4, 5.3);
        shade *= 1.0 + 0.7 * line(port - 0.6, 0.6, aa);
        hidden = inside(port, aa);
        paint += 0.018 * inside(sdCapsule(p.xz, 13.0, 1.4), aa);
        vec2 hole = vec2(abs(p.x), p.z);
        float nearest = clamp(floor((hole.x - 41.0) / 7.6 + 0.5), 0.0, 5.0);
        hidden = max(hidden, inside(length(hole - vec2(41.0 + nearest * 7.6, 0.0)) - 2.05, aa));
        float screw = length(hole - vec2(28.6, 0.0));
        shade *= 1.0 - 0.55 * line(screw - 2.5, 0.4, aa);
        hidden = max(hidden, inside(screw - 1.0, aa));
      }
    }
  } else if (vMat == ${MAT.FRONT}) {
    // Front glass: rounded edge, black border, the live screen in the middle
    float d = sdBody(vLocal.xy, ${num(BODY.EDGE)});
    float edge = clamp(1.0 + d / 3.0, 0.0, 1.0);
    n = normalize(uRot * vec3(bodyNormal(vLocal.xy) * edge * edge * 1.1, 1.0));
    albedo = vec3(0.0012);
    rough = 0.02;
    lights = 0.55 * edge * edge;
    shade = 1.0 - 0.92 * smoothstep(-1.1 - aa, -0.2, d);
    through = inside(sdBody(vLocal.xy, ${num(BODY.SCREEN_INSET)}), aa) * uScreenOn;
    pane = true;
    rim = d;
  } else if (vMat == ${MAT.BACK}) {
    albedo = mix(vec3(0.0105, 0.0108, 0.0125), vec3(0.840, 0.790, 0.720), uFinish);
    rough = 0.72;
    lights = mix(0.55, 0.4, uFinish);
    // Shade where the camera island rises out of the glass, and at the rim
    vec2 b = abs(behind - vec2(${num(LENSES[2][0] - 36)}, ${num(LENSES[2][1])})) - ${num(CAMERA.SIZE / 2)} + ${num(CAMERA.R)};
    float island = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - ${num(CAMERA.R)};
    shade = 1.0 - 0.38 * exp(-max(island - 2.0, 0.0) / 7.0);
    shade *= 1.0 - 0.85 * smoothstep(-1.1 - aa, -0.2, sdBody(vLocal.xy, ${num(BODY.EDGE)}));
    // The Zevo wordmark: mirror-polished letters, blue cuts
    vec3 mirror = mix(vec3(0.60, 0.62, 0.68), vec3(0.20, 0.185, 0.165), uFinish);
    float mark = max(logo.r, logo.g);
    albedo = mix(albedo, vec3(0.010, 0.035, 0.90), logo.g) * (1.0 - logo.r);
    shine = mix(shine, mirror, logo.r);
    shine = mix(shine, vec3(0.05, 0.06, 0.18), logo.g);
    rough = mix(rough, 0.2, mark);
    lights = mix(lights, 0.9, mark);
  } else if (vMat == ${MAT.PLATEAU}) {
    albedo = mix(vec3(0.0085, 0.0088, 0.0102), vec3(0.800, 0.750, 0.680), uFinish);
    rough = 0.34;
    lights = 0.9;
    // Shade round each lens barrel
    float ring = 1e3;
${LENSES.map(([u, w]) => `    ring = min(ring, abs(length(behind - vec2(${num(u)}, ${num(w)})) - ${num(LENS.R)}));`).join("\n")}
    shade = 1.0 - 0.55 * exp(-ring / 3.4) * step(0.9, abs(dot(n, uRot[2])));
  } else if (vMat == ${MAT.LENS_RING}) {
    shine = mix(vec3(0.200, 0.205, 0.225), vec3(0.700, 0.660, 0.605), uFinish);
    rough = 0.13;
  } else if (vMat == ${MAT.LENS_WALL}) {
    shine = vec3(0.012);
    rough = 0.2;
  } else if (vMat == ${MAT.LENS_GLASS}) {
${lensGlass(LENS.GLASS)}  } else if (vMat == ${MAT.FLASH}) {
    float r = length(vUv);
    float facets = 0.95 + 0.05 * sin(vUv.x * 30.0) * sin(vUv.y * 30.0);
    albedo = mix(vec3(0.62, 0.47, 0.23), vec3(0.90, 0.82, 0.64), 1.0 - smoothstep(0.0, 0.74, r)) * facets;
    rough = 0.1;
    shade = 1.0 - 0.85 * smoothstep(0.80, 0.90, r);
  } else if (vMat == ${MAT.LIDAR}) {
    float r = length(vUv);
    albedo = vec3(0.0016);
    shine = vec3(0.022, 0.020, 0.026);
    rough = 0.04;
    emit = vec3(0.022) * line(r - 0.86, 0.03, 0.04);
  } else {
    hidden = 1.0;
  }

${LIGHTING}`;

export const SHADOW_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
uniform vec2 uView;
out vec2 vP;
void main() {
  vP = aCorner * uView;
  gl_Position = vec4(aCorner.x, -aCorner.y, 0.9999, 1.0);
}`;

// Soft shadow of the device on the page behind it: a blurred rounded box,
// integrated exactly along x and in a few steps along y. It has no detail, so
// it is worked out on a quarter-size picture and enlarged (SHADOW_LAY).
export const SHADOW_FRAGMENT = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec2 uView;
uniform vec2 uCentre;
uniform vec2 uHalf;
uniform vec2 uAxis;
uniform float uStrength;
uniform float uLift;
out vec4 outColor;

vec2 erf2(vec2 x) {
  vec2 s = sign(x), a = abs(x);
  x = 1.0 + (0.278393 + (0.230389 + 0.078108 * (a * a)) * a) * a;
  x *= x;
  return s - s / (x * x);
}

float blurred(vec2 p, vec2 h, float corner, float sigma) {
  float low = p.y - h.y, high = p.y + h.y;
  float from = clamp(-3.0 * sigma, low, high);
  float to = clamp(3.0 * sigma, low, high);
  float stepY = (to - from) / 4.0;
  float y = from + stepY * 0.5;
  float value = 0.0;
  for (int i = 0; i < 4; i++) {
    float delta = min(h.y - corner - abs(p.y - y), 0.0);
    float curved = h.x - corner + sqrt(max(0.0, corner * corner - delta * delta));
    vec2 edge = 0.5 + 0.5 * erf2((p.x + vec2(-curved, curved)) * (0.70711 / sigma));
    value += (edge.y - edge.x) * exp(-(y * y) / (2.0 * sigma * sigma)) / (2.50663 * sigma) * stepY;
    y += stepY;
  }
  return clamp(value, 0.0, 1.0);
}

void main() {
  // Turns page positions into the phone's own upright frame
  mat2 turn = mat2(uAxis.y, uAxis.x, -uAxis.x, uAxis.y);
  float corner = min(56.0, uHalf.x * 0.9);
  // Close and darker, then wider and fainter, as from one large light above
  float a = 0.26 * blurred(turn * (vP - uCentre - vec2(3.0, 11.0) * uLift), uHalf - 6.0, corner, 13.0 * uLift);
  a += 0.30 * blurred(turn * (vP - uCentre - vec2(10.0, 38.0) * uLift), uHalf - 14.0, corner, 34.0 * uLift);
  a += 0.22 * blurred(turn * (vP - uCentre - vec2(20.0, 76.0) * uLift), uHalf - 26.0, corner, 66.0 * uLift);
  vec2 rim = uView - abs(vP);
  a *= uStrength * smoothstep(0.0, 70.0, min(rim.x, rim.y));
  outColor = vec4(clamp(a, 0.0, 1.0));
}`;

export const SHADOW_LAY = `#version 300 es
precision highp float;
in vec2 vP;
uniform vec2 uView;
uniform vec3 uTint;
uniform sampler2D uSoft;
out vec4 outColor;
void main() {
  float a = texture(uSoft, vec2(vP.x, -vP.y) / uView * 0.5 + 0.5).r;
  // A little grain keeps the long gradient free of banding
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  a = clamp(a + grain / 255.0, 0.0, 1.0) * step(0.002, a);
  outColor = vec4(uTint * a, a);
}`;
