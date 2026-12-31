import { LAPTOP, MAT, TABLET, TABLET_KEYS, TABLET_LENS } from "./deviceGeometry.js";
import { FRAGMENT_HEAD, LIGHTING, SURFACE, lensGlass, num } from "./phoneShaders.js";

// Tablet and laptop stand in the same room as the phone and are lit by the
// same code (phoneShaders.js); only their materials are described here.

// Bead-blasted, anodised aluminium: finer and more even than the phone's
// titanium. Space black, or silver where the phone is natural titanium.
const ALUMINIUM = `
void aluminium(inout vec3 shine, inout vec3 albedo, inout float rough) {
  shine = mix(vec3(0.066, 0.068, 0.078), vec3(0.560, 0.565, 0.590), uFinish);
  albedo = mix(vec3(0.004, 0.004, 0.0055), vec3(0.150, 0.152, 0.162), uFinish);
  rough = 0.42;
}`;

const WORDMARK = `
    // The Zevo wordmark: mirror-polished letters, blue cuts
    vec3 mirror = mix(vec3(0.60, 0.62, 0.68), vec3(0.17, 0.17, 0.18), uFinish);
    float mark = max(logo.r, logo.g);
    albedo = mix(albedo, vec3(0.010, 0.035, 0.90), logo.g) * (1.0 - logo.r);
    shine = mix(shine, mirror, logo.r);
    shine = mix(shine, vec3(0.05, 0.06, 0.18), logo.g);
    rough = mix(rough, 0.16, mark);`;

export const TABLET_FRAGMENT = `${FRAGMENT_HEAD}
const vec2 HALF = vec2(${num(TABLET.W / 2)}, ${num(TABLET.H / 2)});
${ALUMINIUM}

float sdBody(vec2 p, float inset, float r) {
  vec2 q = abs(p) - (HALF - inset) + r;
  if (q.x > 0.0 && q.y > 0.0) return pow(pow(q.x, ${num(TABLET.N)}) + pow(q.y, ${num(TABLET.N)}), ${num(1 / TABLET.N)}) - r;
  return max(q.x, q.y) - r;
}

void main() {
${SURFACE}  // (read before the materials part ways: a chip that has to look something up
  // inside one of them works out all of them)
  vec2 behind = vec2(-vLocal.x, vLocal.y);
  vec2 logo = texture(uLogo, behind / vec2(152.0, 38.0) + 0.5).rg;

  if (vMat == ${MAT.FRAME} || vMat == ${MAT.KEY}) {
    vec3 p = vLocal;
    aluminium(shine, albedo, rough);
    rough = 0.3;
    brush = uRot[2] * 0.6;
    if (vMat == ${MAT.FRAME}) {
      // A dark hairline round every key
      float gap = 0.0;
${TABLET_KEYS.map((k) =>
  k.edge === "top"
    ? `      gap = max(gap, step(p.y, -HALF.y + 4.0) * line(sdCapsule(vec2(p.x - ${num(k.at)}, p.z), ${num(k.len / 2 + 1)}, 3.4), 0.6, aa));`
    : `      gap = max(gap, step(HALF.x - 4.0, p.x) * line(sdCapsule(vec2(p.y - ${num(k.at)}, p.z), ${num(k.len / 2 + 1)}, 3.4), 0.6, aa));`
).join("\n")}
      shade *= 1.0 - 0.8 * gap;
      // Speaker holes at both ends, the port in the middle of the lower one
      if (abs(p.y) > HALF.y - 2.0) {
        vec2 hole = vec2(abs(p.x), p.z);
        float nearest = clamp(floor((hole.x - 78.0) / 6.6 + 0.5), 0.0, 9.0);
        // (no holes where the top key is)
        float clear = p.y < 0.0 ? step(30.0, abs(p.x - ${num(TABLET_KEYS[0].at)})) : 1.0;
        hidden = inside(length(hole - vec2(78.0 + nearest * 6.6, 0.0)) - 1.7, aa) * clear;
        if (p.y > 0.0) {
          float port = sdCapsule(p.xz, 13.5, 3.2);
          shade *= 1.0 + 0.6 * line(port - 0.5, 0.5, aa);
          hidden = max(hidden, inside(port, aa));
        }
      }
    }
  } else if (vMat == ${MAT.FRONT}) {
    // Front glass: black border, a camera in it, the live screen in the middle
    float d = sdBody(vLocal.xy, ${num(TABLET.EDGE)}, ${num(TABLET.R - 1.2 * TABLET.EDGE)});
    float edge = clamp(1.0 + d / 2.4, 0.0, 1.0);
    vec2 outward = abs(vLocal.x) / HALF.x > abs(vLocal.y) / HALF.y ? vec2(sign(vLocal.x), 0.0) : vec2(0.0, sign(vLocal.y));
    n = normalize(uRot * vec3(outward * edge * edge * 0.9, 1.0));
    albedo = vec3(0.0012);
    rough = 0.02;
    lights = 0.5 * edge * edge;
    shade = 1.0 - 0.92 * smoothstep(-1.0 - aa, -0.2, d);
    float eye = length(vLocal.xy - vec2(0.0, -HALF.y + 10.0));
    emit = vec3(0.010, 0.014, 0.034) * inside(eye - 2.4, aa) + vec3(0.016) * line(eye - 3.0, 0.3, aa);
    through = inside(sdBody(vLocal.xy, ${num(TABLET.SCREEN_INSET)}, ${num(TABLET.SCREEN_R)}), aa) * uScreenOn;
    pane = true;
    rim = d;
  } else if (vMat == ${MAT.BACK}) {
    aluminium(shine, albedo, rough);
    rough = 0.6;
    // Shade round the camera and at the rim
    float ring = length(behind - vec2(${num(TABLET_LENS.U)}, ${num(TABLET_LENS.V)})) - ${num(TABLET_LENS.R)};
    shade = 1.0 - 0.45 * exp(-max(ring, 0.0) / 3.6);
${WORDMARK}
  } else if (vMat == ${MAT.LENS_RING}) {
    aluminium(shine, albedo, rough);
    shine *= 1.25;
    rough = 0.14;
  } else if (vMat == ${MAT.LENS_WALL}) {
    shine = vec3(0.012);
    rough = 0.2;
  } else if (vMat == ${MAT.LENS_GLASS}) {
${lensGlass(TABLET_LENS.GLASS)}  } else {
    hidden = 1.0;
  }

${LIGHTING}`;

const { W, D, SCREEN } = LAPTOP;

export const LAPTOP_FRAGMENT = `${FRAGMENT_HEAD}
uniform sampler2D uArt;   // the deck: keys, letters, shading
uniform float uGlow;      // light of the display falling on the keyboard
${ALUMINIUM}

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
${SURFACE}  // (read before the materials part ways, as above)
  vec3 turns = fwidth(vNormal);
  vec3 art = texture(uArt, vUv / vec2(${num(W)}, ${num(D)}) + 0.5).rgb;
  vec2 logo = texture(uLogo, vec2(-vLocal.x, vLocal.y + ${num(D / 2)}) / vec2(172.0, 43.0) + 0.5).rg;

  if (vMat == ${MAT.SIDE}) {
    // The polished edge: a bright line round the whole body. Where it turns
    // faster than the picture can show, it mirrors softly, so the line stays
    // whole and doesn't sparkle while the laptop moves.
    aluminium(shine, albedo, rough);
    shine *= 1.18;
    rough = mix(0.2, 0.66, smoothstep(0.08, 0.7, max(turns.x, max(turns.y, turns.z))));
    brush = uRot[0] * 0.4;
  } else if (vMat == ${MAT.DECK}) {
    aluminium(shine, albedo, rough);
    // On the metal blue is shade; on the black parts it is how light they are
    shade = 1.0 - 0.9 * art.b * (1.0 - art.r);
    shine = mix(shine, vec3(0.012, 0.0125, 0.015) * (0.3 + 1.7 * art.b), art.r);
    albedo = mix(albedo, vec3(0.0085, 0.0088, 0.0105) * art.b, art.r);
    rough = mix(0.48, 0.55, art.r);
    // Printed letters, softly lit from below
    albedo = mix(albedo, vec3(0.42), art.g);
    emit = art.g * vec3(0.10, 0.105, 0.12) * uGlow;
    // The display lights the back of the deck
    float back = vLocal.z + ${num(D / 2)};
    float across = 1.0 - smoothstep(0.55, 1.0, abs(vLocal.x) / ${num(W / 2)});
    emit += uGlow * across * exp(-back / 62.0) * mix(vec3(0.040, 0.043, 0.056), vec3(0.010, 0.011, 0.015), art.r) * (1.0 + 1.6 * uFinish);
    // Shade under the open lid
    shade *= 1.0 - 0.5 * exp(-back / 9.0);
  } else if (vMat == ${MAT.UNDER}) {
    aluminium(shine, albedo, rough);
    rough = 0.6;
    float seam = sdBox(vLocal.xz, vec2(${num(W / 2 - 14)}, ${num(D / 2 - 14)}), 18.0);
    shade = 1.0 - 0.6 * line(seam, 0.6, aa);
  } else if (vMat == ${MAT.LID_BACK}) {
    aluminium(shine, albedo, rough);
    rough = 0.58;
${WORDMARK}
  } else if (vMat == ${MAT.LID_FRONT}) {
    // Black glass to the edge, a soft seal round it, the live screen inside
    vec2 q = vec2(vLocal.x, vLocal.y + ${num(D / 2)});
    float d = sdBox(q, vec2(${num(W / 2 - 1.3)}, ${num(D / 2 - 1.3)}), ${num(LAPTOP.R - 1.3)});
    albedo = vec3(0.0014);
    rough = 0.03;
    lights = 0.0;
    float seal = smoothstep(-3.4 - aa, -2.6, d);
    albedo += vec3(0.006) * seal;
    rough = mix(rough, 0.7, seal);
    float eye = length(q - vec2(0.0, ${num(-D / 2 + 6.6)}));
    emit = vec3(0.010, 0.014, 0.034) * inside(eye - 1.6, aa) + vec3(0.014) * line(eye - 2.2, 0.3, aa);
    vec2 s = q - vec2(0.0, ${num(-D / 2 + SCREEN.TOP + SCREEN.H / 2)});
    through = inside(sdBox(s, vec2(${num(SCREEN.W / 2)}, ${num(SCREEN.H / 2)}), ${num(SCREEN.R)}), aa) * uScreenOn;
    pane = true;
    rim = d;
  } else if (vMat == ${MAT.HINGE}) {
    shine = vec3(0.030);
    albedo = vec3(0.004);
    rough = 0.4;
  } else {
    albedo = vec3(0.008);
    rough = 0.8;
  }

${LIGHTING}`;
