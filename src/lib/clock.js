import { gsap } from "@/lib/gsap";

// One clock for everything that moves with the page. In each frame the scroll
// position changes first (SmoothScroll), then the sections follow, then the 3D
// stage: one pass, in the order they were added. Parts with a timer of their
// own make the browser measure the page over and over within a single frame,
// which a fast display (120 or 144 frames a second) has no time for.

const jobs = new Set();
// Every second frame only (see guardPace)
let halved = false;
let skip = false;

// The moment this frame belongs to, in ms. The display sets it, so it advances
// evenly; the time at which the code happens to run is off by a millisecond or
// two, which at speed is several pixels.
const frameTime = () => document.timeline?.currentTime ?? performance.now();

function run() {
  skip = halved && !skip;
  if (skip) return;
  const time = frameTime();
  jobs.forEach((fn) => fn(time));
}

// Calls fn(time) every frame; returns the function that stops it
export function everyFrame(fn) {
  if (jobs.size === 0) gsap.ticker.add(run);
  jobs.add(fn);
  return () => {
    jobs.delete(fn);
    if (jobs.size === 0) gsap.ticker.remove(run);
  };
}

let y = 0;
let watching = false;

// Where the page is now, without asking the browser to measure anything
export function scrollNow() {
  const lenis = window.__zevoLenis;
  if (lenis) return lenis.animatedScroll;
  if (!watching) {
    watching = true;
    y = window.scrollY;
    window.addEventListener(
      "scroll",
      () => {
        y = window.scrollY;
      },
      { passive: true }
    );
  }
  return y;
}

/**
 * Runs fn at a moment when nobody would notice a short pause: the page has been
 * standing still, quiet() agrees, and the browser has time. Returns the
 * function that calls it off.
 */
export function whenStill(fn, quiet = () => true) {
  let before = scrollNow();
  let rests = 0;
  let idle = 0;
  const timer = window.setInterval(() => {
    const now = scrollNow();
    rests = Math.abs(now - before) < 0.5 && !document.hidden && quiet() ? rests + 1 : 0;
    before = now;
    if (rests < 2) return;
    window.clearInterval(timer);
    idle = window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 400 }) : window.setTimeout(fn, 0);
  }, 140);
  return () => {
    window.clearInterval(timer);
    if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
    else window.clearTimeout(idle);
  };
}

const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

/**
 * An even pace matters more than a high one. When a fast display (120 or 144
 * frames a second) cannot be fed in time while scrolling, frames come at uneven
 * gaps and look like stutter; every second frame, always in time, looks smooth.
 * Learns the display's pace while the page rests, then watches real scrolling
 * and steps down once if needed.
 */
export function guardPace(isScrolling) {
  const resting = [];
  const scrolling = [];
  let last = 0;
  let pace = 0;
  const watch = () => {
    const now = frameTime();
    const gap = now - last;
    last = now;
    if (gap <= 0 || gap > 250 || document.hidden) return;
    if (!pace) {
      if (isScrolling()) return;
      resting.push(gap);
      if (resting.length < 90) return;
      const usual = middle(resting);
      const steady = resting.filter((g) => Math.abs(g - usual) < usual * 0.25).length;
      resting.length = 0;
      // Not a clear picture (the page was still loading): look again
      if (steady < 68) return;
      pace = usual;
      // 60 or 90 frames a second: nothing to step down to
      if (pace > 9) stop();
      return;
    }
    if (!isScrolling()) return;
    scrolling.push(gap);
    if (scrolling.length < 180) return;
    const late = scrolling.filter((g) => g > pace * 1.5).length;
    scrolling.length = 0;
    if (late > 36) {
      halved = true;
      stop();
    }
  };
  const stop = () => gsap.ticker.remove(watch);
  gsap.ticker.add(watch);
  return () => {
    stop();
    halved = false;
  };
}
