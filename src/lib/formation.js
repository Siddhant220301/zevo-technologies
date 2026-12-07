// The die's small-cube animations ("formations").
//
// One formation per visit: a first visit opens on the first switched-on
// formation, and every reload or return visit moves on to the next switched-on
// one, so the same animation never shows twice in a row. Which formations take
// part is chosen in Admin → Theme → Small Cubes ("Animations in the rotation").
// The browser remembers the last one shown (localStorage).
//
// QA: ?formation=<id> (any id below) forces one without moving the rotation on.

export const FORMATIONS = [
  { id: "dice", label: "Dice Rail", hint: "Three rings of cubes swirl around the die.", die: "tumble" },
  { id: "grid", label: "Voxel Matrix", hint: "Cubes lock into a 3×3 puzzle that keeps twisting.", die: "click" },
  { id: "helix", label: "DNA Helix", hint: "Two strands of cubes spiral up around the die.", die: "spindle" },
  { id: "saturn", label: "Saturn Rings", hint: "Flat rings of cubes orbit the die like a planet.", die: "planet" },
  { id: "vortex", label: "Cyber Vortex", hint: "A tornado of cubes spirals up and outwards.", die: "spindle" },
  { id: "constellation", label: "Constellation", hint: "Cubes spread over a slowly turning sphere.", die: "orbit-tilt" },
  { id: "wave", label: "Ribbon Wave", hint: "A rippling ring of cubes rises and falls.", die: "planet" },
  { id: "burst", label: "Pulse Crown", hint: "Two crowns of cubes pulse in and out.", die: "bounce" },
];

export const FORMATION_IDS = FORMATIONS.map((f) => f.id);

// The number of small cubes each animation looks best with: the original four
// keep their tuned 26 (the voxel puzzle shell holds exactly 26); the sphere and
// the tornado need more to read as shapes; the crown wants an even number.
export const RECOMMENDED_COUNTS = {
  dice: 26,
  grid: 26,
  helix: 26,
  saturn: 26,
  vortex: 42,
  constellation: 40,
  wave: 30,
  burst: 32,
};

// On unless changed in the admin panel: the four original animations plus
// Cyber Vortex. Constellation, Ribbon Wave and Pulse Crown can be switched on there.
export const DEFAULT_ROTATION = ["dice", "grid", "helix", "saturn", "vortex"];

// Kept for older imports: every formation, in rotation order
export const FORMATION_ORDER = FORMATION_IDS;

export function formationLabel(id) {
  return FORMATIONS.find((f) => f.id === id)?.label || id;
}

// Known ids only, no repeats, in catalogue order. Never empty: an empty or
// unreadable list falls back to the default rotation.
export function normalizeRotation(list) {
  if (!Array.isArray(list)) return [...DEFAULT_ROTATION];
  const wanted = new Set(list.filter((id) => typeof id === "string"));
  const clean = FORMATION_IDS.filter((id) => wanted.has(id));
  return clean.length > 0 ? clean : [...DEFAULT_ROTATION];
}

const STORAGE_KEY = "zevo-formation";

// Decided once per page load, so a component that mounts twice still gets the same answer
let chosen = null;

export function pickVisitFormation(rotation) {
  const list = normalizeRotation(rotation);
  if (chosen && list.includes(chosen)) return chosen;
  if (typeof window === "undefined") return list[0];

  const forced = new URLSearchParams(window.location.search).get("formation");
  if (FORMATION_IDS.includes(forced)) {
    chosen = forced;
    return chosen;
  }

  let next = list[0];
  try {
    const last = window.localStorage.getItem(STORAGE_KEY);
    const lastIndex = FORMATION_IDS.indexOf(last);
    if (lastIndex !== -1) {
      // The next switched-on formation after the one shown last time
      for (let step = 1; step <= FORMATION_IDS.length; step++) {
        const candidate = FORMATION_IDS[(lastIndex + step) % FORMATION_IDS.length];
        if (list.includes(candidate)) {
          next = candidate;
          break;
        }
      }
    }
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Storage is blocked (private browsing): every visit counts as a first visit
  }
  chosen = next;
  return chosen;
}
