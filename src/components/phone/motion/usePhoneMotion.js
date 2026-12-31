"use client";

import { useEffect, useRef } from "react";
import { everyFrame, scrollNow } from "@/lib/clock";
import { LAPTOP_STANCE, laptopScreenTransform, sizesInPage } from "../devices.js";
import { Spring, clamp, ease, mix } from "./springs.js";
import { PHONE_H, buildStagePath, samplePath } from "./stagePath.js";

// How the device moves. The scroll position says where it should be; springs
// carry it there, close behind, so it has weight without feeling late: it leans
// into a move, settles at the end, gives a little when pressed and keeps its
// swing when flicked. Every number below is in seconds, pixels and degrees,
// never "per frame".
//
// Nothing in here asks the browser to measure the page while it moves; sizes
// are read once in build().

// The room the canvas covers around the phone, for its shadow (phone px)
export const VIEW_W = 820;
export const VIEW_H = 1000;

// Hovering: the phone leans towards the cursor, a little more while pressed.
// Kept small so the screen stays easy to read and tap.
const HOVER_YAW = 6.5;
const HOVER_PITCH = 4.5;
const leanScale = (mode) => (mode === "off" ? 0 : mode === "normal" ? 1.6 : 1);

// Arrival: starts side-on and lower, turns in to its place as it rises
const ARRIVE = { yaw: 46, pitch: 12, roll: 6, y: 120, scale: 0.09 };

// Another device takes over: the one on show turns edge-on, into a thin bar,
// and the next one comes out of that bar on the far side of the turn. A laptop
// lies flat, so on the way the bar also tips over; then the lid opens.
//
// Between two sections the scroll itself drives this: the change happens in the
// middle of the crossing and runs backwards when the visitor scrolls back. On
// its own (the first screen, a pick by the visitor) it takes SWAP_SECONDS.
const SWAP_SECONDS = 1.15;
const lies = (id) => id === "laptop";
// 0 standing, 1 edge-on, for a change that is p of the way (0 to 1)
const turnAt = (p) => Math.pow(1 - Math.abs(2 * p - 1), 1.7);
// And back: how far along a change is that has turned this much
const wayAt = (turn, before) => (before ? 0.5 * Math.pow(turn, 1 / 1.7) : 1 - 0.5 * Math.pow(turn, 1 / 1.7));
// How far a device dips back while it crosses, so it covers less of the text
const DIP = 330;
// How each one stands compared with the phone in the same place: a laptop is
// turned less and seen from a little above
const STANCE = {
  phone: { yaw: 1, pitch: 0, roll: 1 },
  tablet: { yaw: 0.94, pitch: 0, roll: 1 },
  laptop: { yaw: 0.6, pitch: -18, roll: 0.35 },
};

// Slow drifting while nothing happens: waves that never line up, so it does
// not repeat visibly and never stops at a turning point
function drift(t) {
  return {
    x: Math.sin(t * 0.41 + 0.7) * 2.4,
    y: Math.sin(t * 0.9) * 4.4 + Math.sin(t * 0.53 + 1.3) * 2.8,
    yaw: Math.sin(t * 0.47) * 1.9 + Math.sin(t * 0.83 + 2) * 0.7,
    pitch: Math.sin(t * 0.61 + 0.4) * 1.1,
    roll: Math.sin(t * 0.37 + 1.1) * 0.5,
  };
}

const flag = (el, name, on) => {
  if (!el) return;
  if (on) {
    if (!(name in el.dataset)) el.dataset[name] = "";
  } else if (name in el.dataset) {
    delete el.dataset[name];
  }
};

/**
 * Drives the phone. Everything it needs each frame is read from refs, so
 * nothing re-renders while the phone moves.
 */
export function usePhoneMotion({
  compact,
  calm,
  ready,
  isDark,
  inlineScale,
  rigRef,
  chassisRef,
  glowRef,
  hitRef,
  laptopRef,
  rendererRef,
  fallbackRef,
  // The devices that take turns
  devices,
  // Which one is asked for, and which one is on show (refs), told by onDevice
  wantedRef,
  shownRef,
  onDevice,
  // The device a section will show, and getting its screen ready in time
  deviceAt,
  onPrepare,
  interactRef,
  configRef,
  controlsRef,
  appFor,
  // The sections it will pass, after every new layout of the page
  onPath,
  onSection,
  onVisible,
}) {
  const darkRef = useRef(isDark);
  const scaleRef = useRef(inlineScale);
  const arrivedRef = useRef(false);

  useEffect(() => {
    darkRef.current = isDark;
    controlsRef.current?.wake();
  }, [isDark, controlsRef]);

  useEffect(() => {
    scaleRef.current = inlineScale;
    controlsRef.current?.rebuild();
  }, [inlineScale, controlsRef]);

  useEffect(() => {
    const rig = rigRef.current;
    const chassis = chassisRef.current;
    if (!ready || !rig || !chassis) return undefined;

    let alive = true;
    let stopClock = null;
    let buildTimer = 0;
    let last = 0;
    let time = 0;
    let quiet = 0;
    let visible = true;
    let path = null;
    let pageCentre = 0;
    let started = false;
    let screenH = window.innerHeight;
    let screenW = document.documentElement.clientWidth;
    let lastScroll = scrollNow();
    let lastSpeedX = 0;
    let section = null;
    // A long jump in progress: where it is heading and the pose it left from
    let jump = null;
    let lastTarget = null;
    // A change of device on its own: { to, t (0 to 1), swapped, dir, tips }
    let shown = shownRef.current;
    let change = null;
    // A crossing between two sections: { key, a, b: the device on each side,
    // dir, tips, p: how far it is }
    let pass = null;
    let turn = 0;
    let lastYaw = 0;
    let joined = false;
    let density = 0;
    // The largest scale any place on this page asks for
    let largest = 0;
    let canvasW = 0;
    let quality = 1;
    let slowFrames = 0;
    let frameAverage = 16;
    let pace = 17;
    let restFor = 0;
    let lidText = "";
    let docked = false;
    const mouse = { x: 0, y: 0 };

    const x = new Spring(0, 17, 1);
    const y = new Spring(0, 18, 1);
    const scale = new Spring(1, 13, 1);
    const yaw = new Spring(0, 10.5, 0.82);
    const pitch = new Spring(0, 11, 0.86);
    const roll = new Spring(0, 11, 0.82);
    const lean = new Spring(0, 10, 0.86);
    const speed = new Spring(0, 15, 1);
    const drag = new Spring(0, 11, 0.78);
    const way = new Spring(0, 17, 1);
    const dip = new Spring(0, 14, 1);
    // Takes up the difference when one crossing runs straight into the next
    const seam = new Spring(0, 12, 1);
    const hop = new Spring(0, 10, 0.62);
    const hover = new Spring(0, 9, 1);
    const press = new Spring(0, 20, 0.7);
    const tiltX = new Spring(0, 9, 0.85);
    const tiltY = new Spring(0, 9, 0.85);
    const lookX = new Spring(0, 4, 1);
    const lookY = new Spring(0, 4, 1);
    const leap = new Spring(0, 5.8, 1);
    const calmness = new Spring(0, 5, 1);
    const spinYaw = new Spring(0, 3.1, 0.76);
    const spinPitch = new Spring(0, 5, 0.8);
    const arrive = new Spring(arrivedRef.current || calm ? 0 : 1, 3.1, 1);
    const screen = new Spring(arrivedRef.current || calm ? 1 : 0, 8, 1);
    const night = new Spring(darkRef.current ? 1 : 0, 3.4, 1);
    const finish = new Spring(0, 3.4, 1);
    const fit = new Spring(1, 9, 1);
    const awake = new Spring(1, 12, 1);
    const lid = new Spring(arrivedRef.current || calm ? LAPTOP_STANCE.OPEN : 6, 8.5, 0.7);
    const glowX = new Spring(0, 4.2, 1);
    const glowY = new Spring(0, 4.2, 1);

    // The largest any of the devices is drawn, compared with the phone
    const most = (fits) => Math.max(...devices.map((id) => fits?.[id] ?? 1));
    const inPage = () => sizesInPage(scaleRef.current, screenW, PHONE_H * scaleRef.current * 1.1);

    const finishTarget = () => {
      const choice = configRef.current.finish;
      if (choice === "black") return 0;
      if (choice === "natural") return 1;
      // A laptop is silver aluminium in every light
      return darkRef.current || lies(shown) ? 1 : 0;
    };
    finish.set(finishTarget());

    /* ------------------------------ Layout ------------------------------ */
    const build = () => {
      if (!alive) return;
      screenH = window.innerHeight;
      screenW = document.documentElement.clientWidth;
      if (compact) {
        const r = rig.getBoundingClientRect();
        pageCentre = r.top + window.scrollY + (PHONE_H * scaleRef.current) / 2;
        largest = scaleRef.current * most(inPage());
      } else {
        path = buildStagePath({ appFor, contactDock: configRef.current.contactDock });
        document.body.classList.toggle("phone-in-contact", path.docks);
        onPath?.(path.sections);
        largest = Math.max(...path.rests.map((r) => r.scale * most(r.fits)));
        if (!started) {
          const p = samplePath(path, window.scrollY);
          x.set(p.cx);
          y.set(p.cy);
          scale.set(p.scale);
          yaw.set(p.yaw);
          pitch.set(p.pitch);
          roll.set(p.roll);
          glowX.set(p.cx);
          glowY.set(p.cy);
        }
      }
      started = true;
      wake();
    };
    const rebuild = () => {
      window.clearTimeout(buildTimer);
      buildTimer = window.setTimeout(build, 120);
    };

    // Real pixels for the canvas: a little finer than the screen, so thin metal
    // edges stay clean. Steps down on a machine that cannot keep up.
    const setDensity = (restScale, viewW) => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      const dpr = window.devicePixelRatio || 1;
      const fine = compact ? 1 : dpr < 1.2 ? 1.4 : dpr < 1.6 ? 1.12 : 1;
      const cap = Math.sqrt((compact ? 1.7e6 : 2.6e6) / (viewW * VIEW_H));
      const real = (s) => Math.min(cap, Math.min(dpr, 2.5) * fine * s) * quality;
      const wanted = real(restScale);
      if (Math.abs(wanted - density) / wanted > 0.04 || viewW !== canvasW) {
        density = wanted;
        canvasW = viewW;
        renderer.resize(viewW, VIEW_H, density, Math.max(wanted, real(largest)));
      }
    };

    const showDevice = (id) => {
      shown = id;
      shownRef.current = id;
      if (hitRef.current) hitRef.current.dataset.device = id;
      onDevice?.(id);
      awake.set(0);
      finish.set(finishTarget());
      if (lies(id)) lid.set(0);
    };
    const canShow = (id) => {
      const renderer = rendererRef.current;
      // (asks for its body if nobody has yet)
      if (renderer && !renderer.has(id)) renderer.prepare(id);
      return !renderer || renderer.has(id);
    };

    /* ------------------------------ A frame ------------------------------ */
    const frame = (now) => {
      if (!alive) return;
      const passed = last ? (now - last) / 1000 : 1 / 60;
      last = now;
      const dt = clamp(passed, 0.001, 0.05);
      time += dt;

      const H = screenH;
      const it = interactRef.current;
      const cfg = configRef.current;
      const scroll = scrollNow();
      const moved = scroll - lastScroll;
      lastScroll = scroll;
      speed.step(dt, clamp(moved / dt, -3600, 3600));

      /* Where the phone should be */
      let target;
      if (compact) {
        // In the page on phones and tablets: it turns as it rises through the
        // screen, side towards the visitor at first, then the display
        const rise = clamp((pageCentre - scroll) / H - 0.5, -0.9, 0.9);
        target = {
          yaw: -7 - rise * 34,
          pitch: 4 + rise * 9,
          roll: rise * 2.2,
          away: 0,
          gone: 0,
          docked: false,
          follow: 0,
          scale: scaleRef.current,
        };
      } else {
        // On a long jump (a menu link) the phone goes straight to where the
        // page is heading instead of zig-zagging past every section
        const lenis = window.__zevoLenis;
        const goal = typeof lenis?.heading === "function" ? lenis.heading() : scroll;
        const gap = Math.abs(goal - scroll);
        const redirected = jump && Math.abs(goal - jump.goal) > 4;
        if (gap > H * 1.5 && (!jump || redirected)) {
          const from = lastTarget || samplePath(path, scroll);
          jump = { goal, from, id: from.id };
          leap.set(0);
        } else if (jump && (gap < 3 || redirected)) {
          jump = null;
        }
        const at = jump ? goal : scroll;
        target = samplePath(path, at);
        if (jump) {
          const t = leap.step(dt, 1);
          const { from } = jump;
          const there = target;
          target = {
            ...there,
            follow: 0,
            docked: there.docked && t > 0.99,
            small: t > 0.5 ? there.small : from.small,
            away: Math.sin(Math.PI * clamp(t, 0, 1)) * Math.min(1, Math.abs(there.cx - from.cx) / 420),
            cross: t < 0.985 ? { a: jump.id, b: there.id, t, side: from.yaw < 0 ? -1 : 1 } : null,
          };
          ["cx", "cy", "scale", "yaw", "pitch", "roll", "gone"].forEach((key) => {
            target[key] = mix(from[key] || 0, there[key] || 0, t);
          });
        }
        lastTarget = target;
        if (target.follow > 0) y.value -= moved * target.follow;

        /* A crossing: which device leaves, and which one comes out of it */
        const { cross } = target;
        if (cross && !calm) {
          const key = `${cross.a}>${cross.b}`;
          if (pass?.key !== key) {
            const ahead = cross.t < 0.5;
            const next = deviceAt?.(path.sections.find((s) => s.id === (ahead ? cross.b : cross.a))) || shown;
            if (next !== shown) onPrepare?.(next);
            const a = ahead ? shown : next;
            const b = ahead ? next : shown;
            pass = { key, a, b, dir: cross.side, tips: lies(a) !== lies(b), p: ahead ? 0 : 1 };
            // Picks up a turn that is still going on, so nothing jumps
            joined = turn > 0.02;
            way.set(joined && a !== b ? wayAt(turn, ahead) : pass.p);
          }
          pass.p = cross.t;
        } else if (pass) {
          pass.p = pass.p < 0.5 ? 0 : 1;
        }

        const here = cross ? (cross.t < 0.5 ? cross.a : cross.b) : target.id;
        if (here !== section) {
          const match = path.sections.find((s) => s.id === here);
          section = here;
          if (match) onSection?.(match, { device: pass && pass.a !== pass.b ? (pass.p < 0.5 ? pass.a : pass.b) : null });
        }
      }

      /* Which device is on show, and how far it is turned away */
      turn = 0;
      // 1 on the way out, -1 on the way in; the side of the turn it is on
      let phase = 1;
      let dir = 1;
      let tips = false;
      if (pass) {
        const p = clamp(way.step(dt, pass.p), 0, 1);
        if (pass.a !== pass.b && !change) {
          const side = p < 0.5 ? pass.a : pass.b;
          if (side !== shown && canShow(side)) {
            showDevice(side);
            wantedRef.current = side;
          }
          turn = turnAt(p);
          phase = p < 0.5 ? 1 : -1;
          dir = pass.dir;
          tips = pass.tips;
        }
        if (!target.cross && Math.abs(p - pass.p) < 0.004 && Math.abs(way.velocity) < 0.02) pass = null;
      }
      const wanted = wantedRef.current;
      if (
        !change &&
        (!pass || pass.a === pass.b) &&
        wanted !== shown &&
        !it.dragging &&
        !it.focus &&
        arrive.value < 0.12 &&
        canShow(wanted)
      ) {
        if (calm) showDevice(wanted);
        else change = { to: wanted, t: 0, swapped: false, dir: yaw.value < 0 ? -1 : 1, tips: lies(wanted) !== lies(shown) };
      }
      if (change) {
        change.t += dt / SWAP_SECONDS;
        if (!change.swapped && change.t >= 0.5) {
          change.swapped = true;
          showDevice(change.to);
          // Changed while already on the way somewhere else
          if (pass) pass[way.value < 0.5 ? "a" : "b"] = change.to;
        }
        if (change.t >= 1) change = null;
        else {
          // Speeds up into the bar, settles out of it
          turn = change.swapped ? Math.pow(2 - change.t * 2, 2.3) : Math.pow(change.t * 2, 2);
          phase = change.swapped ? -1 : 1;
          dir = change.dir;
          tips = change.tips;
        }
      }

      const typing = Boolean(it.focus);
      const held = calm || target.docked || typing;
      calmness.step(dt, held ? 1 : 0);
      const free = 1 - calmness.value;

      if (!compact) {
        x.step(dt, target.cx);
        y.step(dt, target.cy);
        scale.step(dt, target.scale);
        if (calm) {
          x.set(target.cx);
          y.set(target.cy);
          scale.set(target.scale);
        }
      }
      yaw.step(dt, target.yaw);
      pitch.step(dt, target.pitch);
      roll.step(dt, target.roll);

      // Leans into a move as it speeds up, and back as it brakes
      const pull = compact ? 0 : (x.velocity - lastSpeedX) / dt;
      lastSpeedX = x.velocity;
      lean.step(dt, Math.tanh(pull / 13000) * free);
      const away = dip.step(dt, Math.max(target.away || 0, turn * 0.42));

      /* The visitor's hand */
      const travelling = Math.abs(x.velocity) > 90 || Math.abs(speed.value) > 900;
      const reach = leanScale(cfg.hoverLean) * free;
      hover.step(dt, (it.hover || it.pressed) && !travelling ? 1 : 0);
      press.step(dt, it.pressed ? 1 : 0);
      tiltX.step(dt, it.hover || it.pressed ? it.px : 0);
      tiltY.step(dt, it.hover || it.pressed ? it.py : 0);
      lookX.step(dt, mouse.x);
      lookY.step(dt, mouse.y);
      if (it.dragging) {
        spinYaw.value = it.dragYaw;
        spinPitch.value = it.dragPitch;
        spinYaw.velocity = clamp(it.velYaw, -900, 900);
        spinPitch.velocity = clamp(it.velPitch, -500, 500);
      } else {
        // Keeps turning with its own momentum, then comes home the near way
        const home = Math.round((spinYaw.value + spinYaw.velocity * 0.16) / 360) * 360;
        spinYaw.step(dt, home);
        spinPitch.step(dt, 0);
        if (home !== 0 && Math.abs(spinYaw.value - home) < 0.02 && Math.abs(spinYaw.velocity) < 0.05) spinYaw.value -= home;
        it.dragYaw = spinYaw.value;
        it.dragPitch = spinPitch.value;
      }
      hop.step(dt, 0);
      drag.step(dt, clamp(-speed.value * 0.007, -15, 15) * free);

      arrive.step(dt, 0);
      if (arrive.value < 0.0005) arrivedRef.current = true;
      screen.step(dt, arrive.value < 0.5 ? 1 : 0);
      night.step(dt, darkRef.current ? 1 : 0);
      finish.step(dt, finishTarget());

      /* Put it together */
      const a = arrive.value;
      const side = target.yaw >= 0 ? 1 : -1;
      const idle = drift(time);
      const floating = cfg.float === false ? 0 : free * (1 - 0.8 * hover.value) * (1 - 0.6 * a);
      const look = free * (1 - 0.85 * hover.value) * Math.min(1, reach * 2);
      const h = hover.value * reach;
      const facing = 1 - 0.34 * h;
      const stance = STANCE[shown];
      const sizes = compact ? inPage() : target.fits;
      const sizeOf = (id) => sizes?.[id] ?? 1;
      // Halfway both are the same thin bar, so the size passes over smoothly too
      const size =
        pass && pass.a !== pass.b && !change
          ? mix(sizeOf(pass.a), sizeOf(pass.b), ease(way.value))
          : sizeOf(change ? change.to : shown);
      if (calm || !arrivedRef.current) fit.set(size);
      else fit.step(dt, size);
      // The display sleeps while the device is turned away
      awake.step(dt, turn < 0.5 ? 1 : 0);

      const pose = {
        x: idle.x * floating,
        y: idle.y * floating + (compact ? 0 : drag.value),
        z: hop.value - 12 * press.value * free - DIP * away - Math.min(26, Math.abs(speed.value) * 0.008) * free,
        yaw:
          yaw.value * stance.yaw * facing +
          idle.yaw * floating +
          lookX.value * 3 * look +
          tiltX.value * (HOVER_YAW + 3 * press.value) * h +
          lean.value * 7 +
          spinYaw.value +
          side * ARRIVE.yaw * a,
        pitch:
          pitch.value * (1 - 0.4 * h) +
          stance.pitch +
          idle.pitch * floating -
          lookY.value * 1.6 * look -
          tiltY.value * (HOVER_PITCH + 2 * press.value) * h -
          clamp(speed.value * 0.0016, -4, 4) * free +
          spinPitch.value +
          ARRIVE.pitch * a,
        roll: roll.value * stance.roll * (1 - 0.4 * h) + idle.roll * floating + lean.value * 7.5 + tiltX.value * 1.2 * h - side * ARRIVE.roll * a,
      };

      if (!compact) pose.y -= 20 * away;
      if (turn > 0) {
        // (turned away, everything about how it stood fades out)
        pose.yaw = mix(pose.yaw, lies(shown) ? 0 : 90 * phase * dir, turn);
        pose.pitch = mix(pose.pitch, 0, turn);
        pose.roll = mix(pose.roll, 0, turn);
        pose.tumble = dir * turn * (tips ? (lies(shown) ? -45 : 45) : 10);
      }
      if (joined) {
        joined = false;
        seam.set(clamp(lastYaw - pose.yaw, -180, 180));
      }
      pose.yaw += seam.step(dt, 0);
      lastYaw = pose.yaw;
      if (lies(shown)) {
        // Folded, it hangs in the middle like any other bar; open, it stands
        // lower. The lid shuts as it turns away and springs open again; it also
        // gives a little while the laptop travels, as a real one would.
        pose.rise = LAPTOP_STANCE.DECK_Y * turn;
        const open = a > 0.6 ? 4 : (LAPTOP_STANCE.OPEN - 26 * (turn > 0 ? 0 : away) + idle.pitch * 0.5 * floating) * (1 - ease(turn * 1.35));
        if (calm) lid.set(LAPTOP_STANCE.OPEN);
        else if (turn > 0 && open < lid.value) lid.set(open);
        else lid.step(dt, open);
        pose.lid = lid.value;
        const laid = laptopScreenTransform(lid.value);
        if (laptopRef.current && laid !== lidText) {
          lidText = laid;
          laptopRef.current.style.transform = laid;
        }
      }

      if (!compact) {
        const s = scale.value * (1 - ARRIVE.scale * a);
        rig.style.transform = `translate3d(${x.value.toFixed(2)}px, ${(y.value + ARRIVE.y * a).toFixed(2)}px, 0) translate(-50%, -50%) scale(${s.toFixed(4)})`;
        glowX.step(dt, target.cx);
        glowY.step(dt, target.cy);
        if (glowRef.current) {
          glowRef.current.style.transform = `translate3d(${glowX.value.toFixed(1)}px, ${glowY.value.toFixed(1)}px, 0) scale(${scale.value.toFixed(3)})`;
        }
        flag(rig, "docked", target.docked);
        if (docked !== target.docked) {
          docked = target.docked;
          document.body.classList.toggle("phone-docked", docked);
        }
        flag(rig, "small", target.small);
        flag(rig, "moving", travelling || away > 0.05 || (target.gone || 0) > 0.02);
      } else {
        pose.y += ARRIVE.y * 0.6 * a;
      }
      rig.style.opacity = (clamp((1 - a) * 6, 0, 1) * (1 - (target.gone || 0))).toFixed(3);
      flag(rig, "arrived", a < 0.12);

      chassis.style.transform = `translate3d(${pose.x.toFixed(2)}px, ${pose.y.toFixed(2)}px, ${pose.z.toFixed(2)}px) ${pose.tumble ? `rotateZ(${pose.tumble.toFixed(3)}deg) ` : ""}rotateY(${pose.yaw.toFixed(3)}deg) rotateX(${pose.pitch.toFixed(3)}deg) rotateZ(${pose.roll.toFixed(3)}deg)${pose.rise ? ` translateY(${(-pose.rise).toFixed(2)}px)` : ""}`;
      if (hitRef.current) hitRef.current.style.scale = Math.abs(fit.value - 1) < 0.001 ? "" : fit.value.toFixed(4);

      const renderer = rendererRef.current;
      if (renderer?.ready) {
        // In the page the canvas may not be wider than the screen, or the page
        // could be dragged sideways
        const viewW = compact
          ? Math.min(VIEW_W, Math.floor(screenW / (scaleRef.current * size)))
          : VIEW_W;
        if (!density || Math.abs(scale.velocity) < 0.02) setDensity(target.scale * size, viewW);
        renderer.draw({
          ...pose,
          device: shown,
          finish: clamp(finish.value, 0, 1),
          night: clamp(night.value, 0, 1),
          screenOn: clamp(screen.value * awake.value, 0, 1),
          glass: mix(0.13, 0.05, Math.max(calmness.value, h)),
          swayX: (lookX.value * 0.13 + tiltX.value * 0.08 * h) * free,
          swayY: (lookY.value * -0.08) * free,
          lift: 1 + clamp(-pose.y / 90, -0.15, 0.4) + a * 0.5,
          shadow: (1 - a * 0.5) * (1 - turn * 0.5),
        });
      } else {
        fallbackRef.current?.update(pose);
      }

      /* Keep the pace: fewer pixels while everything moves, if frames run long;
         standing still it is always at its sharpest */
      if (passed < 0.12 && !document.hidden) {
        const gap = passed * 1000;
        frameAverage += (gap - frameAverage) * 0.06;
        // What this display can do: the shortest gap it keeps coming back to
        pace = gap > 3 ? Math.min(pace * 1.0004, Math.max(gap, pace * 0.97)) : pace;
        const moving = moved !== 0 || turn > 0 || it.dragging;
        slowFrames = moving && frameAverage > Math.max(pace * 1.6, 9) ? slowFrames + 1 : 0;
        restFor = moving ? 0 : restFor + dt;
        if (slowFrames > 30 && quality > 0.72) {
          quality = Math.max(0.72, quality * 0.88);
          slowFrames = 0;
        } else if (restFor > 0.35) quality = 1;
      }

      const stirring =
        moved !== 0 ||
        change !== null ||
        pass !== null ||
        wantedRef.current !== shown ||
        it.pressed ||
        it.dragging ||
        a > 0.001 ||
        Math.abs(x.velocity) + Math.abs(y.velocity) > 0.4 ||
        Math.abs(yaw.velocity) + Math.abs(spinYaw.velocity) > 0.05 ||
        Math.abs(night.value - (darkRef.current ? 1 : 0)) > 0.002;
      quiet = stirring ? 0 : quiet + dt;
      // With drifting on it never sleeps while in view; held still (typing,
      // docked, calm motion) it stops after a moment
      if (!visible || (floating <= 0.01 && quiet >= 0.8)) sleep();
    };

    const sleep = () => {
      stopClock?.();
      stopClock = null;
      last = 0;
    };
    const wake = () => {
      if (!alive || !visible) return;
      quiet = 0;
      if (!stopClock) stopClock = everyFrame(frame);
    };

    controlsRef.current = {
      wake,
      rebuild,
      // The screen changed: the phone recoils the way a hand would feel a swipe
      recoil: (direction) => {
        // On the way to another section the move itself is enough
        if (calm || (pass && way.value > 0.02 && way.value < 0.98)) return;
        yaw.kick(direction * 46);
        roll.kick(direction * 7);
        if (!compact) x.kick(direction * 34);
        hop.kick(120);
        wake();
      },
      state: () => ({ rests: path?.rests, x: x.value, y: y.value, scale: scale.value, yaw: yaw.value, section, quality, density, frame: frameAverage, arrive: arrive.value, device: shown, changing: change ? change.t : pass && pass.a !== pass.b ? way.value : null, turn, pace, lid: lid.value, fit: fit.value }),
    };

    build();

    /* ------------------------------ Events ------------------------------ */
    const onMove = (e) => {
      if (e.pointerType === "touch") return;
      mouse.x = clamp((e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2, -1, 1);
      mouse.y = clamp((e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2, -1, 1);
      wake();
    };
    const onLeave = () => {
      mouse.x = 0;
      mouse.y = 0;
    };
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", rebuild);
    if (!calm) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("mouseleave", onLeave);
    }
    const sizes = new ResizeObserver(rebuild);
    sizes.observe(document.body);

    let inView = null;
    if (compact && "IntersectionObserver" in window) {
      visible = false;
      inView = new IntersectionObserver(
        ([entry]) => {
          visible = entry.isIntersecting;
          last = 0;
          onVisible?.(visible);
          if (visible) build();
          else sleep();
        },
        { rootMargin: "80px 0px" }
      );
      inView.observe(rig);
    }

    return () => {
      alive = false;
      sleep();
      window.clearTimeout(buildTimer);
      controlsRef.current = null;
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", rebuild);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      sizes.disconnect();
      inView?.disconnect();
      document.body.classList.remove("phone-in-contact", "phone-docked");
    };
  }, [
    ready,
    compact,
    calm,
    rigRef,
    chassisRef,
    glowRef,
    hitRef,
    laptopRef,
    rendererRef,
    fallbackRef,
    devices,
    wantedRef,
    shownRef,
    onDevice,
    deviceAt,
    onPrepare,
    interactRef,
    configRef,
    controlsRef,
    appFor,
    onPath,
    onSection,
    onVisible,
  ]);
}
