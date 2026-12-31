import { sizesBeside } from "../devices.js";
import { clamp, ease, mix } from "./springs.js";

// Where the phone belongs for every scroll position (desktop).
//
// The page is read as a list of rests: beside each section the phone keeps
// still, in the free column. It only changes sides while the gap between two
// sections passes the middle of the screen, so it never sits on something the
// visitor is reading.

// The phone with its app switcher underneath, before scaling
export const PHONE_W = 316;
export const PHONE_H = 652;
export const DOCK_H = 74;
const ROOM_W = 330;
const ROOM_H = PHONE_H + DOCK_H;

// How large the phone may get: more on a tall monitor
const maxScale = (H) => mix(1.12, 1.36, clamp((H - 1080) / 300, 0, 1));

// Resting pose: the screen turns towards the text it stands next to
const REST = { yaw: 27, pitch: 5, roll: 1.4 };

// Where the gap between two sections is on the screen (share of its height)
// when the phone sets off and when it has arrived
const LEAVE = 0.9;
const ARRIVE = 0.32;

const pose = (side) => ({
  yaw: -side * REST.yaw,
  pitch: REST.pitch,
  roll: side * REST.roll,
});

// The free column beside a section's content
function freeColumn(el, side, W, H) {
  const top = 92;
  const height = Math.max(300, H - top - 34);
  const grid = el?.classList?.contains("content-grid") ? el : document.querySelector("main .content-grid");
  const box = grid ? grid.getBoundingClientRect() : { left: 44, right: W - 44, width: W - 88 };
  let left = side < 0 ? Math.max(20, box.left) : box.left + box.width * 0.62;
  let right = side < 0 ? box.left + box.width * 0.38 : Math.min(W - 20, box.right);

  const content = el
    ? Array.from(el.children).filter(
        (c) => !c.classList.contains("stage-slot") && c.offsetWidth > 8 && c.offsetHeight > 8
      )
    : [];
  if (content.length > 0) {
    if (side < 0) {
      const edge = Math.min(...content.map((c) => c.getBoundingClientRect().left));
      if (edge - box.left > 200) {
        left = Math.max(18, box.left);
        right = edge - 26;
      }
    } else {
      const edge = Math.max(...content.map((c) => c.getBoundingClientRect().right));
      if (box.right - edge > 200) {
        left = edge + 26;
        right = Math.min(W - 18, box.right);
      }
    }
  }

  const scale = clamp(Math.min((right - left - 12) / ROOM_W, height / ROOM_H), 0.5, maxScale(H));
  return {
    cx: (left + right) / 2,
    cy: top + height / 2,
    scale,
    // A laptop may reach a little into the gap beside the text
    fits: sizesBeside(scale, right - left + 24, height),
  };
}

/**
 * Reads the page and returns the rests (in scroll order) and the sections
 * with the app each one shows.
 *   appFor(id, el)  the app for a section
 *   contactDock     the phone takes the enquiry form's place
 */
export function buildStagePath({ appFor, contactDock }) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
  const rests = [];
  const sections = [];
  let docks = false;

  const stops = Array.from(document.querySelectorAll("[data-die-stop]")).filter(
    (el) => (el.dataset.dieRail || "right") !== "none"
  );

  stops.forEach((el, i) => {
    const rect = el.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const bottom = rect.bottom + window.scrollY;
    const id = el.dataset.sectionId || el.id || `section-${i}`;
    const form = id === "contact" && contactDock ? el.querySelector(".contact-form-col") : null;
    sections.push({ id, el, top, enquiry: Boolean(form), ...appFor(id, el) });

    // At the enquiry form the phone lands in the form's column, turns to face
    // the visitor and from then on belongs to the page: it scrolls with it
    if (form) {
      const f = form.getBoundingClientRect();
      const scale = clamp(
        Math.min((f.width - 24) / ROOM_W, (H - 150) / ROOM_H, (bottom - top - 40) / ROOM_H),
        0.55,
        maxScale(H)
      );
      const half = (ROOM_H * scale) / 2;
      const centre = clamp(f.top + window.scrollY + f.height / 2, top + 24 + half, bottom - 16 - half);
      rests.push({
        id,
        from: clamp(centre - H * 0.62, 0, maxScroll),
        to: Infinity,
        cx: f.left + f.width / 2,
        page: centre,
        scale,
        fits: sizesBeside(scale, f.width - 24, ROOM_H * scale),
        yaw: -9,
        pitch: 2,
        roll: 0,
        dock: true,
      });
      docks = true;
      return;
    }

    const side = (el.dataset.dieRail || "right") === "left" ? -1 : 1;
    const from = i === 0 ? -Infinity : top - H * ARRIVE;
    const to = i === stops.length - 1 ? Infinity : bottom - H * LEAVE;

    // The page's own form is switched on instead: no room beside it, so the
    // phone steps out of the way
    if (id === "contact") {
      const before = rests[rests.length - 1];
      rests.push({ ...(before || freeColumn(el, side, W, H)), ...pose(side), id, from, to, small: false, gone: 1 });
      return;
    }

    // Our work: a smaller phone above the list of projects
    const stage = el.querySelector(".work-stage");
    const sticky = el.querySelector(".work-sticky");
    if (stage && sticky && stage.offsetWidth > 40 && stage.offsetHeight > 200) {
      const s = stage.getBoundingClientRect();
      // Held still on the screen, the phone stands still with it; otherwise it
      // moves with the page, like everything else in the section
      const held = getComputedStyle(sticky).position === "sticky";
      const place = held
        ? { cy: s.top - sticky.getBoundingClientRect().top + s.height / 2 }
        : { page: s.top + window.scrollY + s.height / 2 };
      const scale = clamp(Math.min((s.width - 8) / ROOM_W, s.height / (PHONE_H * 1.09)), 0.46, 0.92);
      rests.push({
        id,
        from,
        to,
        cx: s.left + s.width / 2,
        ...place,
        scale,
        fits: sizesBeside(scale, s.width + 24, s.height * 1.04),
        ...pose(1),
        small: true,
      });
      return;
    }

    rests.push({ id, from, to, ...freeColumn(el, side, W, H), ...pose(side) });
  });

  if (rests.length === 0) {
    rests.push({ id: "page", from: -Infinity, to: Infinity, ...freeColumn(null, 1, W, H), ...pose(1) });
  }

  // When the footer comes into view the phone leaves with the page, so it
  // never stands in front of the footer
  const footer = document.querySelector("footer");
  const footerIn = footer && !docks ? Math.max(0, footer.getBoundingClientRect().top + window.scrollY - H) : Infinity;

  // Rests may not overlap: short sections share the time between them
  for (let i = 1; i < rests.length; i++) {
    const a = rests[i - 1];
    const b = rests[i];
    if (b.from < a.to + 160) {
      const middle = (a.to + b.from) / 2;
      a.to = middle - 80;
      b.from = middle + 80;
    }
    if (a.to < a.from) a.to = a.from;
  }

  return { rests, sections: sections.sort((a, b) => a.top - b.top), docks, footerIn };
}

const heightAt = (rest, scroll) => (rest.page !== undefined ? rest.page - scroll : rest.cy);

/**
 * The pose for one scroll position.
 *   follow  how far the phone already belongs to the page (0 = stays on the
 *           screen, 1 = scrolls with the page)
 *   cross   on the way between two sections: { a, b, t } (t 0 at a, 1 at b)
 */
export function samplePath(path, scroll) {
  const pose = sampleRests(path.rests, scroll);
  const past = scroll - (path.footerIn ?? Infinity);
  return past > 0 ? { ...pose, cy: pose.cy - past, follow: 1 } : pose;
}

function sampleRests(rests, scroll) {
  let i = 0;
  while (i < rests.length - 1 && scroll >= rests[i + 1].from) i++;
  const a = rests[i];
  const b = rests[i + 1];
  if (!b || scroll <= a.to) {
    return {
      ...a,
      cy: heightAt(a, scroll),
      follow: a.page !== undefined ? 1 : 0,
      docked: Boolean(a.dock),
      away: 0,
      gone: a.gone || 0,
    };
  }

  const t = clamp((scroll - a.to) / Math.max(1, b.from - a.to), 0, 1);
  const e = ease(t);
  // The phone sets off still looking where it is going and turns to its new
  // place as it arrives
  const turn = ease((t - 0.14) / 0.86);
  const crossing = Math.min(1, Math.abs(b.cx - a.cx) / 420);
  return {
    id: t < 0.5 ? a.id : b.id,
    cross: { a: a.id, b: b.id, t, side: a.yaw < 0 ? -1 : 1 },
    cx: mix(a.cx, b.cx, e),
    cy: mix(heightAt(a, scroll), heightAt(b, scroll), e),
    scale: mix(a.scale, b.scale, e),
    yaw: mix(a.yaw, b.yaw, turn),
    pitch: mix(a.pitch, b.pitch, e),
    roll: mix(a.roll, b.roll, turn),
    follow: b.page !== undefined ? e : 0,
    docked: false,
    gone: mix(a.gone || 0, b.gone || 0, e),
    small: e > 0.5 ? Boolean(b.small) : Boolean(a.small),
    fits: e > 0.5 ? b.fits : a.fits,
    // Swings a little away from the visitor half-way across
    away: Math.sin(Math.PI * e) * crossing,
  };
}
