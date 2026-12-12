"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Lock, RefreshCw } from "lucide-react";
import PhoneChassis from "@/components/phone/PhoneChassis";
import PhoneOS, { PhoneDynamicIsland } from "@/components/phone/PhoneOS";
import { HOME_SECTION_APPS, PHONE_APPS, WORK_TO_PHONE_CONTEXT } from "@/components/phone/phoneData";
import { getMotionMode } from "@/lib/motion";
import { DEFAULT_PHONE_CONFIG } from "@/lib/cms/defaults";

const LOGICAL_W = 316;
const LOGICAL_H = 652;
const DOCK_H = 54;
const ENVELOPE_W = 336;
const ENVELOPE_H = LOGICAL_H + DOCK_H + 14;

// Resting pose: on the left rail the screen turns to face right (towards the
// page), on the right rail it faces left, leaning back a little
const REST_YAW_DEG = 42;
const REST_PITCH_DEG = 6;
const REST_ROLL_DEG = 2.4;

// Cursor interaction: a gentle lean, a little more while pressed. Kept calm
// so the phone stays easy to read and tap; it holds still while typing.
const HOVER_YAW_DEG = 7;
const HOVER_PITCH_DEG = 5;
const PRESS_BOOST = 0.5;
const DRAG_YAW_PER_PX = 0.5;
const DRAG_PITCH_PER_PX = 0.3;


const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Admin "hover lean": off | gentle (default) | normal
const leanScale = (mode) => (mode === "off" ? 0 : mode === "normal" ? 1.7 : 1);

// The island's label while the enquiry form is open
const ENQUIRY_APP = { code: "07", appName: "New enquiry" };

// After a drag the phone keeps turning with its momentum, then glides back to
// its pose (the nearest whole turn, so a full spin never unwinds backwards)
function settleDrag(it) {
  if (it.dragging) return;
  it.dragYaw += it.velYaw;
  it.velYaw *= 0.9;
  it.dragPitch += it.velPitch;
  it.velPitch *= 0.88;
  if (Math.abs(it.velYaw) < 0.4) {
    const home = Math.round(it.dragYaw / 360) * 360;
    it.dragYaw += (home - it.dragYaw) * 0.09;
    if (Math.abs(home - it.dragYaw) < 0.05) it.dragYaw -= home;
  }
  it.dragPitch += (0 - it.dragPitch) * 0.09;
}

function getPreferredThemeDark() {
  if (typeof document === "undefined") return false;
  return document.body.classList.contains("dark-chapter");
}

function measureOpenRailBox(sectionEl, railSide, viewW, viewH) {
  const safeTop = 94;
  const safeBottom = railSide === "right" ? 82 : 52;
  const availH = Math.max(300, viewH - safeTop - safeBottom);

  const gridEl = sectionEl?.classList?.contains("content-grid")
    ? sectionEl
    : document.querySelector("main .content-grid");
  const gridRect = gridEl
    ? gridEl.getBoundingClientRect()
    : { left: 44, right: viewW - 44, width: viewW - 88 };
  const padSide = 22;

  let pocketLeft =
    railSide === "left" ? Math.max(20, gridRect.left) : gridRect.left + gridRect.width * 0.62;
  let pocketRight =
    railSide === "left" ? gridRect.left + gridRect.width * 0.38 : Math.min(viewW - 20, gridRect.right);

  if (sectionEl) {
    const children = Array.from(sectionEl.children).filter(
      (el) => !el.classList.contains("stage-slot") && el.offsetWidth > 8 && el.offsetHeight > 8
    );
    if (children.length > 0) {
      if (railSide === "left") {
        const minContentLeft = Math.min(...children.map((c) => c.getBoundingClientRect().left));
        if (minContentLeft - gridRect.left > 200) {
          pocketLeft = Math.max(18, gridRect.left);
          pocketRight = minContentLeft - padSide;
        }
      } else {
        const maxContentRight = Math.max(...children.map((c) => c.getBoundingClientRect().right));
        if (gridRect.right - maxContentRight > 200) {
          pocketLeft = maxContentRight + padSide;
          pocketRight = Math.min(viewW - 18, gridRect.right);
        }
      }
    }
  }

  const pocketW = Math.max(220, pocketRight - pocketLeft);
  const cx = (pocketLeft + pocketRight) / 2;
  const cy = safeTop + availH / 2;
  const scale = clamp(Math.min((pocketW - 14) / ENVELOPE_W, (availH - 12) / ENVELOPE_H), 0.52, 0.96);

  return { cx, cy, scale, rail: railSide };
}

/**
 * Interactive 3D Titanium Smartphone Showcase Stage.
 * Single unified DOM 3D architecture — razor-sharp at every zoom/DPI level,
 * continuous solid metallic side walls + camera backplate, facing left/right rails,
 * 360-degree cross-rail spins, organic floating animation, and live scroll app sync.
 */
export default function MobileDeviceStage({
  stageRef,
  onReadoutChange,
  layout = "home",
  face = 0,
  workSlug = null,
  lockInitialContext = false,
  dieFaceSpecs = null,
  siteSettings = null,
  canSendFromSite = false,
  phoneConfig = null,
}) {
  // Admin → Theme → Phone settings, over the built-in defaults
  const phoneCfg = useMemo(() => ({ ...DEFAULT_PHONE_CONFIG, ...(phoneConfig || {}) }), [phoneConfig]);
  const cfgRef = useRef(phoneCfg);
  useEffect(() => {
    cfgRef.current = phoneCfg;
  }, [phoneCfg]);
  const router = useRouter();
  const initialCtx =
    workSlug && WORK_TO_PHONE_CONTEXT[workSlug] ? WORK_TO_PHONE_CONTEXT[workSlug] : null;
  const startFace = initialCtx ? initialCtx.face : clamp(Number(face) || 0, 0, PHONE_APPS.length - 1);

  const [activeFace, setActiveFace] = useState(startFace);
  // "app" shows one of the six apps; "enquiry" shows the site's contact form
  const [screen, setScreen] = useState("app");
  // False while the in-page phone (phones/tablets) is scrolled out of view:
  // the apps' timers pause
  const [screenActive, setScreenActive] = useState(true);
  const screenRef = useRef("app");
  const [erpPortal, setErpPortal] = useState(initialCtx?.erpPortal || "ips");
  const [isDark, setIsDark] = useState(getPreferredThemeDark);
  // Client-only component: pick the layout on the first render, so the desktop
  // scroll path never runs (and never positions the phone) on a phone or tablet
  const [compactMode, setCompactMode] = useState(
    () => typeof window !== "undefined" && window.innerWidth <= 1024
  );
  const [mobileMountNode, setMobileMountNode] = useState(null);
  const [cueDismissed, setCueDismissed] = useState(false);
  const [islandToast, setIslandToast] = useState(null);
  const [manualLocked, setManualLocked] = useState(Boolean(lockInitialContext));
  const [isTraveling, setIsTraveling] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  // Calm only when the visitor chose it (the MOTION switch); the site runs full
  // motion for everyone otherwise, whatever the computer's animation setting
  const [reducedMotion] = useState(() => (typeof window !== "undefined" ? getMotionMode() === "calm" : false));
  const [grabbing, setGrabbing] = useState(false);
  const [inlineScale, setInlineScale] = useState(0.84);

  const activeFaceRef = useRef(startFace);
  const erpPortalRef = useRef(initialCtx?.erpPortal || "ips");
  const manualLockedRef = useRef(Boolean(lockInitialContext));
  const lockedSectionRef = useRef("hero");
  const activeSectionRef = useRef("hero");
  const cueDismissedRef = useRef(false);
  // Pointer on the phone: px/py = where the cursor is over it (-1..1), and the
  // extra turn added by dragging (with its momentum)
  const interactRef = useRef({
    hover: false,
    px: 0,
    py: 0,
    pressed: false,
    dragging: false,
    focus: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    dragYaw: 0,
    dragPitch: 0,
    velYaw: 0,
    velPitch: 0,
    suppressClick: false,
  });
  const toastTimerRef = useRef(0);
  const switchTimerRef = useRef(0);

  const mouseRef = useRef({ x: 0, y: 0 });
  const targetSpinRef = useRef(0);
  const flickImpulseRef = useRef(0);
  const hopZRef = useRef(0);
  const hopScaleRef = useRef(0);
  const animStateRef = useRef({
    arrivalStart: 0,
    spin: 0,
    flick: 0,
    hopZ: 0,
    hopScale: 0,
    mx: 0,
    my: 0,
    lastScrollY: 0,
    scrollInit: false,
    scrollVel: 0,
  });

  const rigRef = useRef(null);
  const chassisRef = useRef(null);
  const ambientShadowRef = useRef(null);
  const contactShadowRef = useRef(null);
  // Lighting for the titanium rim and the glass sheen (set by PhoneChassis)
  const lightRef = useRef(null);
  // Wakes the motion loop (it sleeps once the phone has settled)
  const wakeRef = useRef(null);
  // True while the phone is docked in the contact section (held still)
  const dockedRef = useRef(false);

  const sectorLabelFor = useCallback(
    (idx) => {
      const cmsLabel = Array.isArray(dieFaceSpecs) && dieFaceSpecs[idx]?.readoutLabel;
      return cmsLabel || PHONE_APPS[idx]?.sectorLabel || "01 // CUSTOM ERP";
    },
    [dieFaceSpecs]
  );

  const notifyIsland = useCallback((msg) => {
    window.clearTimeout(toastTimerRef.current);
    setIslandToast(msg);
    toastTimerRef.current = window.setTimeout(() => setIslandToast(null), 1900);
  }, []);

  const dismissCue = useCallback(() => {
    cueDismissedRef.current = true;
    setCueDismissed(true);
  }, []);

  // Hover: the phone leans after the cursor. Press: it leans further. Drag
  // (after a few pixels, so taps on the screen still work): it turns with the
  // cursor, and a drag never counts as a tap on the app underneath.
  const hitHandlers = useMemo(() => {
    const wake = () => wakeRef.current?.();
    const trackCursor = (e) => {
      wake();
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const it = interactRef.current;
      it.px = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      it.py = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
    };
    const endPress = (e) => {
      wake();
      const it = interactRef.current;
      if (it.dragging) {
        it.suppressClick = true;
        window.setTimeout(() => {
          it.suppressClick = false;
        }, 0);
        it.velYaw = clamp(it.velYaw, -14, 14);
        it.velPitch = clamp(it.velPitch, -12, 12);
        try {
          e.currentTarget.releasePointerCapture(it.pointerId);
        } catch {
          // Capture already gone
        }
        setGrabbing(false);
      }
      it.pressed = false;
      it.dragging = false;
      it.pointerId = null;
    };
    return {
      onPointerEnter: (e) => {
        interactRef.current.hover = true;
        trackCursor(e);
      },
      onPointerLeave: () => {
        wake();
        const it = interactRef.current;
        if (it.dragging) return;
        it.hover = false;
        it.px = 0;
        it.py = 0;
      },
      onPointerDown: (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        dismissCue();
        // Calm mode: the phone stays still, taps work as usual
        if (reducedMotion) return;
        // Typing, selecting text or pressing a control never turns the phone,
        // and the docked phone at the contact form never turns at all
        if (dockedRef.current) return;
        if (e.target instanceof Element && e.target.closest("input, textarea, select, button, a, label")) return;
        const it = interactRef.current;
        it.pressed = true;
        it.dragging = false;
        it.pointerId = e.pointerId;
        it.startX = e.clientX;
        it.lastX = e.clientX;
        it.startY = e.clientY;
        it.lastY = e.clientY;
        it.velYaw = 0;
        it.velPitch = 0;
      },
      onPointerMove: (e) => {
        const it = interactRef.current;
        trackCursor(e);
        if (!it.pressed || e.pointerId !== it.pointerId) return;
        const dx = e.clientX - it.lastX;
        const dy = e.clientY - it.lastY;
        it.lastX = e.clientX;
        it.lastY = e.clientY;
        if (!it.dragging) {
          if (Math.hypot(e.clientX - it.startX, e.clientY - it.startY) < 7) return;
          it.dragging = true;
          setGrabbing(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Capture not available: the drag still works while over the phone
          }
        }
        const yawStep = dx * DRAG_YAW_PER_PX;
        const pitchStep = -dy * DRAG_PITCH_PER_PX;
        it.dragYaw += yawStep;
        it.dragPitch = clamp(it.dragPitch + pitchStep, -55, 55);
        it.velYaw = it.velYaw * 0.4 + yawStep * 0.6;
        it.velPitch = it.velPitch * 0.4 + pitchStep * 0.6;
      },
      onPointerUp: endPress,
      onPointerCancel: endPress,
      onLostPointerCapture: endPress,
      // While a field inside the phone has focus the phone holds still
      onFocus: (e) => {
        if (e.target instanceof Element && e.target.matches("input, textarea, select")) interactRef.current.focus = true;
        wake();
      },
      onBlur: (e) => {
        if (e.target instanceof Element && e.target.matches("input, textarea, select")) interactRef.current.focus = false;
        wake();
      },
      onClickCapture: (e) => {
        if (!interactRef.current.suppressClick) return;
        e.preventDefault();
        e.stopPropagation();
        interactRef.current.suppressClick = false;
      },
    };
  }, [dismissCue, reducedMotion]);

  const engageManualLock = useCallback(() => {
    dismissCue();
    manualLockedRef.current = true;
    lockedSectionRef.current = activeSectionRef.current;
    setManualLocked(true);
  }, [dismissCue]);

  const releaseManualLock = useCallback(() => {
    if (lockInitialContext) return;
    manualLockedRef.current = false;
    setManualLocked(false);
    notifyIsland("Scroll Sync Resumed");
  }, [lockInitialContext, notifyIsland]);

  const switchToFace = useCallback(
    (targetIdx, opts = {}) => {
      const next = ((Number(targetIdx) % PHONE_APPS.length) + PHONE_APPS.length) % PHONE_APPS.length;
      const fromUser = Boolean(opts.fromUser);
      if (!fromUser && manualLockedRef.current) return;
      if (fromUser) engageManualLock();

      const portalChanged = Boolean(opts.erpPortal && opts.erpPortal !== erpPortalRef.current);
      if (opts.erpPortal) {
        erpPortalRef.current = opts.erpPortal;
        setErpPortal(opts.erpPortal);
      }

      const prevFace = activeFaceRef.current;
      const faceChanged = next !== prevFace;
      const screenChanged = screenRef.current !== "app";
      if (screenChanged) {
        screenRef.current = "app";
        setScreen("app");
      }
      if (faceChanged || portalChanged || screenChanged || opts.forceNotify) {
        activeFaceRef.current = next;
        setActiveFace(next);

        if (!reducedMotion) {
          if (opts.spinBurst) {
            targetSpinRef.current += 360;
            hopZRef.current = 34;
            hopScaleRef.current = 0.032;
          } else if (faceChanged || portalChanged) {
            const forward = next > prevFace || (prevFace === PHONE_APPS.length - 1 && next === 0);
            flickImpulseRef.current = forward ? 10 : -10;
            hopZRef.current = 18;
            hopScaleRef.current = 0.022;
          }
          wakeRef.current?.();
          window.clearTimeout(switchTimerRef.current);
          setIsSwitching(true);
          switchTimerRef.current = window.setTimeout(() => setIsSwitching(false), 420);
        }

        const app = PHONE_APPS[next];
        if (app && (fromUser || opts.scrollToast || opts.forceNotify)) {
          const suffix =
            next === 0 && erpPortalRef.current === "doorbeen"
              ? "Doorbeen 3-Branch ERP"
              : app.appName;
          notifyIsland(`${app.code} · ${suffix}`);
        }
        onReadoutChange?.(sectorLabelFor(next));
      }
    },
    [engageManualLock, notifyIsland, onReadoutChange, reducedMotion, sectorLabelFor]
  );

  // 07: the site's enquiry form as an app on the phone
  const showEnquiry = useCallback(
    (opts = {}) => {
      const fromUser = Boolean(opts.fromUser);
      if (!fromUser && manualLockedRef.current) return;
      if (fromUser) engageManualLock();
      if (screenRef.current === "enquiry") return;
      screenRef.current = "enquiry";
      setScreen("enquiry");
      if (!reducedMotion) {
        hopZRef.current = 18;
        hopScaleRef.current = 0.02;
        wakeRef.current?.();
      }
      if (fromUser || opts.scrollToast) notifyIsland("07 · New enquiry");
      onReadoutChange?.("07 // ENQUIRY");
    },
    [engageManualLock, notifyIsland, onReadoutChange, reducedMotion]
  );

  const selectRandomOrNext = useCallback(() => {
    const next = (activeFaceRef.current + 1) % PHONE_APPS.length;
    switchToFace(next, { fromUser: true, forceNotify: true, spinBurst: true });
  }, [switchToFace]);

  useImperativeHandle(
    stageRef,
    () => ({
      rollToFace: (idx, opts) => {
        if (lockInitialContext && !opts?.fromUser) return;
        switchToFace(idx, { ...(opts || {}), fromUser: Boolean(opts?.fromUser) });
      },
      rollRandom: selectRandomOrNext,
    }),
    [lockInitialContext, selectRandomOrNext, switchToFace]
  );

  const handleSelectProjectNeed = useCallback(
    (chipId) => {
      dismissCue();
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("zevo:select-service", { detail: { chip: chipId } }));
        const contactEl = document.getElementById("contact");
        if (contactEl) {
          const lenis = window.__zevoLenis;
          if (lenis) lenis.scrollTo(contactEl, { offset: -20, duration: 1.05 });
          else contactEl.scrollIntoView({ behavior: "smooth" });
        } else {
          router.push(`/?need=${encodeURIComponent(chipId)}#contact`);
        }
      }
    },
    [dismissCue, router]
  );

  useEffect(() => {
    const onTheme = (e) => {
      if (typeof e.detail?.isDark === "boolean") setIsDark(e.detail.isDark);
      else setIsDark(getPreferredThemeDark());
    };
    window.addEventListener("zevo:themechange", onTheme);
    onReadoutChange?.(sectorLabelFor(startFace));

    return () => {
      window.removeEventListener("zevo:themechange", onTheme);
      window.clearTimeout(toastTimerRef.current);
    };
  }, [onReadoutChange, sectorLabelFor, startFace]);

  useEffect(() => {
    const computeLayoutMode = () => {
      const w = window.innerWidth;
      const isCompact = w <= 1024;
      setCompactMode(isCompact);
      if (isCompact) {
        const inlineSlot =
          document.querySelector(".hero-section .stage-slot--hero") ||
          document.querySelector(".svc-hero .stage-slot--hero") ||
          document.querySelector("#closing-stage");
        setMobileMountNode(inlineSlot || null);
        // A showcase, not the whole screen: about 74% of the screen height
        setInlineScale(clamp(Math.min((w - 64) / ENVELOPE_W, (window.innerHeight * 0.74) / ENVELOPE_H), 0.6, 0.86));
      } else {
        setMobileMountNode(null);
      }
    };

    computeLayoutMode();
    window.addEventListener("resize", computeLayoutMode);
    return () => window.removeEventListener("resize", computeLayoutMode);
  }, []);

  // Phones and tablets (<= 1024px): the phone sits in the page, turned a
  // little so its titanium side shows. The idle float is a CSS animation;
  // this loop only runs while the phone is touched, hovered, pressed or
  // dragged and sleeps once it settles. Off screen, its animations and the
  // apps' timers pause.
  useEffect(() => {
    if (!compactMode) return undefined;
    let rafId = 0;
    let alive = true;
    let idleFrames = 0;
    let lastT = "";
    let hoverMix = 0;
    let pressMix = 0;
    let tiltX = 0;
    let tiltY = 0;
    let followX = 0;
    let followY = 0;
    const restYaw = -10;
    const restPitch = 4;

    const tickMobile = () => {
      if (!alive) return;
      const el = chassisRef.current;
      const it = interactRef.current;
      // The phone sits in the page here: drop any position left by the desktop path
      const rig = rigRef.current;
      if (rig && (rig.style.transform || rig.style.opacity)) {
        rig.style.transform = "";
        rig.style.opacity = "";
      }
      let busy = it.pressed || it.dragging;
      if (el) {
        let yaw = 0;
        let pitch = 0;
        let roll = 0;
        let z = 0;
        if (!reducedMotion) {
          settleDrag(it);
          hoverMix += ((it.hover || it.pressed ? 1 : 0) - hoverMix) * 0.12;
          pressMix += ((it.pressed ? 1 : 0) - pressMix) * 0.2;
          tiltX += (it.px - tiltX) * 0.14;
          tiltY += (it.py - tiltY) * 0.14;
          const gain = it.focus ? 0 : hoverMix * (1 + PRESS_BOOST * pressMix) * leanScale(cfgRef.current.hoverLean);
          const holdX = it.pressed ? clamp((it.lastX - it.startX) * 0.08, -12, 12) : 0;
          const holdY = it.pressed ? clamp((it.lastY - it.startY) * 0.06, -10, 10) : 0;
          followX += (holdX - followX) * 0.18;
          followY += (holdY - followY) * 0.18;
          const calm = it.focus ? 0 : 1 - hoverMix * 0.6;
          yaw = restYaw * calm + tiltX * HOVER_YAW_DEG * gain + it.dragYaw;
          pitch = restPitch * calm - tiltY * HOVER_PITCH_DEG * gain + it.dragPitch;
          roll = tiltX * 2 * gain;
          z = -10 * pressMix;
        }
        const t = `translate3d(${followX.toFixed(1)}px, ${followY.toFixed(1)}px, ${z.toFixed(1)}px) rotateY(${yaw.toFixed(2)}deg) rotateX(${pitch.toFixed(2)}deg) rotateZ(${roll.toFixed(2)}deg)`;
        if (t !== lastT) {
          el.style.transform = t;
          lastT = t;
          busy = true;
          lightRef.current?.update(yaw, pitch, roll);
        }
      }
      idleFrames = busy ? 0 : idleFrames + 1;
      rafId = idleFrames < 24 ? requestAnimationFrame(tickMobile) : 0;
    };

    const wake = () => {
      if (!alive) return;
      idleFrames = 0;
      if (!rafId) rafId = requestAnimationFrame(tickMobile);
    };
    wakeRef.current = wake;
    rafId = requestAnimationFrame(tickMobile);

    let io = null;
    const rigEl = rigRef.current;
    if (rigEl && "IntersectionObserver" in window) {
      io = new IntersectionObserver(
        ([entry]) => {
          rigEl.classList.toggle("is-offscreen", !entry.isIntersecting);
          setScreenActive(entry.isIntersecting);
        },
        { rootMargin: "120px 0px" }
      );
      io.observe(rigEl);
    }

    return () => {
      alive = false;
      if (wakeRef.current === wake) wakeRef.current = null;
      cancelAnimationFrame(rafId);
      if (io) io.disconnect();
      if (rigEl) rigEl.classList.remove("is-offscreen");
    };
  }, [compactMode, reducedMotion, mobileMountNode]);

  // Desktop Unified 60fps Engine: Tilt + 360 Cross-Rail Spin + Float + Viewport Section Sync
  useEffect(() => {
    if (compactMode) return undefined;

    let rafId = 0;
    let measureRaf = 0;
    let stops = [];
    let sectionRanges = [];
    let currentCx = 280;
    let currentCy = 420;
    let currentScale = 0.78;
    let currentYaw = REST_YAW_DEG;
    let currentPitch = REST_PITCH_DEG;
    let currentRoll = -REST_ROLL_DEG;
    let currentTravelZ = 0;
    let hoverMix = 0;
    let pressMix = 0;
    let tiltX = 0;
    let tiltY = 0;
    let followX = 0;
    let followY = 0;
    let lastSectionId = null;
    let travelingNow = false;
    let idleFrames = 0;
    let lastSy = NaN;
    let lastRigT = "";
    let lastChT = "";
    let buildTimer = 0;
    let contactStop = false;
    // Stops a frame already queued from writing after the layout has changed
    let alive = true;

    const buildStops = () => {
      if (!alive) return;
      const W = window.innerWidth;
      const H = window.innerHeight;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - H);
      const nextStops = [];
      const nextRanges = [];

      let prevYaw = null;

      // Every stop turns the screen towards the page: on the left rail it faces
      // right, on the right rail it faces left. Switching sides swivels the
      // phone the short way (through facing the visitor) while it glides
      // across, so the screen never turns away; no full spins on scroll.
      const pushStop = (entry) => {
        const facing = typeof entry.facing === "number";
        const facingYaw = facing
          ? entry.facing
          : entry.rail === "left"
            ? REST_YAW_DEG
            : entry.rail === "right"
              ? -REST_YAW_DEG
              : 8;
        let yaw = facingYaw;
        if (prevYaw !== null) {
          const shortest = ((((facingYaw - prevYaw) % 360) + 540) % 360) - 180;
          yaw = prevYaw + shortest;
        }
        const restRoll = facing
          ? 0
          : entry.rail === "left"
            ? -REST_ROLL_DEG
            : entry.rail === "right"
              ? REST_ROLL_DEG
              : -1.2;
        const restPitch = facing ? 2 : entry.rail === "center" ? 5.0 : REST_PITCH_DEG;

        nextStops.push({
          ...entry,
          yaw,
          pitch: restPitch,
          roll: restRoll,
        });
        prevYaw = yaw;
      };

      contactStop = false;
      const sectionEls = Array.from(document.querySelectorAll("[data-die-stop]"));
      sectionEls.forEach((el, idx) => {
        const rail = el.dataset.dieRail || "right";
        if (rail === "none") return;
        const rect = el.getBoundingClientRect();
        const topY = rect.top + window.scrollY;
        const id = el.dataset.sectionId || el.id || `sec-${idx}`;
        // Admin can choose the app per home section (Theme → Phone)
        const chosenApp = cfgRef.current.sectionApps?.[id];
        const homeDefault =
          layout === "home"
            ? typeof chosenApp === "number"
              ? { ...(HOME_SECTION_APPS[id] || {}), face: chosenApp }
              : HOME_SECTION_APPS[id]
            : null;
        const dieFaceAttr = el.dataset.dieFace;
        const explicitFace =
          dieFaceAttr !== undefined && dieFaceAttr !== "" && !Number.isNaN(Number(dieFaceAttr))
            ? Number(dieFaceAttr)
            : null;
        const secFace = homeDefault ? homeDefault.face : explicitFace;
        const secPortal = homeDefault?.erpPortal;

        const formCol = id === "contact" && cfgRef.current.contactDock ? el.querySelector(".contact-form-col") : null;
        nextRanges.push({ id, top: topY, face: secFace, erpPortal: secPortal, enquiry: Boolean(formCol) });

        // The phone takes the contact form's place: it sits in the form
        // column, shows the enquiry app, faces the visitor and scrolls with
        // the column to the end of the page
        if (formCol) {
          const fr = formCol.getBoundingClientRect();
          const colCenter = fr.top + window.scrollY + fr.height / 2;
          // A little larger than the form it replaces: sized from the screen
          // height (the section's padding leaves room) and kept clear of the
          // header; it docks here and holds still
          // It also stays inside the contact section, so the footer (drawn
          // above the phone layer) never cuts into the switcher under it
          const secTop = rect.top + window.scrollY;
          const secBottom = rect.bottom + window.scrollY;
          const colScale = clamp(
            Math.min((fr.width - 24) / ENVELOPE_W, (H - 170) / ENVELOPE_H, (secBottom - secTop - 40) / ENVELOPE_H),
            0.55,
            1.06
          );
          const half = (ENVELOPE_H * colScale) / 2;
          const dockCenter = clamp(colCenter, secTop + 24 + half, secBottom - 16 - half);
          const colX = fr.left + fr.width / 2;
          const sArrive = clamp(dockCenter - H * 0.55, 0, maxScroll);
          pushStop({ id: "contact-arrive", stopKey: "contact", s: sArrive, cx: colX, cy: dockCenter - sArrive, scale: colScale, rail: "right", facing: -10, dock: true });
          if (maxScroll > sArrive + 24) {
            pushStop({ id: "contact-end", stopKey: "contact", s: maxScroll, cx: colX, cy: dockCenter - maxScroll, scale: colScale, rail: "right", facing: -10, linear: true, dock: true });
          }
          contactStop = true;
          return;
        }

        const box = measureOpenRailBox(el, rail, W, H);

        if (id === "cases") {
          const leftSlot = document.querySelector("#cases > .stage-slot");
          if (leftSlot) {
            const slotRect = leftSlot.getBoundingClientRect();
            const slotCenterY = slotRect.top + window.scrollY + slotRect.height / 2;
            pushStop(
              {
                id: "cases-intro",
                stopKey: "cases-intro",
                s: clamp(slotCenterY - H * 0.42, 0, maxScroll),
                cx: clamp(slotRect.left + slotRect.width / 2, 180, W * 0.42),
                cy: clamp(
                  H * 0.5,
                  96 + (ENVELOPE_H * box.scale) / 2,
                  H - 76 - (ENVELOPE_H * box.scale) / 2
                ),
                scale: box.scale,
                rail: "left",
              }
            );
          }

          const workStage = document.querySelector("#cases .work-stage");
          const workIndex = document.querySelector("#cases .work-index");
          const scroller = document.querySelector("#cases .work-scroller");
          if (workStage && scroller && workStage.offsetWidth > 40) {
            const wr = workStage.getBoundingClientRect();
            const wiTopOffset = workIndex ? workIndex.getBoundingClientRect().top - wr.top : wr.height;
            const stageOpenH = clamp(wiTopOffset - 18, 280, H - 150);
            const workScale = clamp(
              Math.min((wr.width - 10) / ENVELOPE_W, stageOpenH / ENVELOPE_H),
              0.52,
              0.78
            );
            const scrollerTop = scroller.getBoundingClientRect().top + window.scrollY;
            const sticky = scroller.querySelector(".work-sticky");
            const range = sticky ? Math.max(0, scroller.offsetHeight - sticky.offsetHeight) : 0;
            const stageCenterY = clamp(
              90 + (ENVELOPE_H * workScale) / 2,
              92 + (ENVELOPE_H * workScale) / 2,
              H - 140
            );

            pushStop(
              {
                id: "cases-pin-start",
                stopKey: "cases-pin",
                s: clamp(scrollerTop + 28, 0, maxScroll),
                cx: wr.left + wr.width / 2,
                cy: stageCenterY,
                scale: workScale,
                rail: "right",
              }
            );

            if (range > 60) {
              pushStop(
                {
                  id: "cases-pin-end",
                  stopKey: "cases-pin",
                  s: clamp(scrollerTop + range - 28, 0, maxScroll),
                  cx: wr.left + wr.width / 2,
                  cy: stageCenterY,
                  scale: workScale,
                  rail: "right",
                }
              );
            }
          }
          return;
        }

        const arriveS = idx === 0 ? 0 : clamp(topY - H * 0.34, 0, maxScroll);
        const holdSpan = idx === 0 ? Math.min(240, rect.height * 0.25) : Math.min(rect.height * 0.3, H * 0.24);
        const holdS = clamp(arriveS + Math.max(48, holdSpan), arriveS + 32, maxScroll);

        pushStop(
          {
            id: `${id}-arrive`,
            stopKey: id,
            s: arriveS,
            cx: box.cx,
            cy: box.cy,
            scale: box.scale,
            rail,
          }
        );
        pushStop(
          {
            id: `${id}-hold`,
            stopKey: id,
            s: holdS,
            cx: box.cx,
            cy: box.cy,
            scale: box.scale,
            rail,
          }
        );
      });

      const closing = document.getElementById("closing-stage");
      if (closing && !contactStop) {
        const cr = closing.getBoundingClientRect();
        const closingTop = cr.top + window.scrollY;
        const closingScale = clamp(Math.min((W - 88) / ENVELOPE_W, (H - 180) / ENVELOPE_H), 0.58, 0.88);
        pushStop(
          {
            id: "closing",
            stopKey: "closing",
            s: clamp(closingTop + cr.height / 2 - H * 0.5, 0, maxScroll),
            cx: cr.left + cr.width / 2,
            cy: clamp(H * 0.48, 96 + (ENVELOPE_H * closingScale) / 2, H - 82 - (ENVELOPE_H * closingScale) / 2),
            scale: closingScale,
            rail: "center",
          }
        );
      }

      if (nextStops.length === 0) {
        const fb = measureOpenRailBox(null, "left", W, H);
        pushStop({ id: "fallback", stopKey: "fallback", s: 0, cx: fb.cx, cy: fb.cy, scale: fb.scale, rail: "left" });
      }

      nextStops.sort((a, b) => a.s - b.s);
      for (let i = 1; i < nextStops.length; i++) {
        if (nextStops[i].s <= nextStops[i - 1].s + 24) nextStops[i].s = nextStops[i - 1].s + 24;
      }

      stops = nextStops;
      document.body.classList.toggle("phone-in-contact", contactStop);
      sectionRanges = nextRanges.sort((a, b) => a.top - b.top);

      const first = sampleAt(window.scrollY);
      currentCx = first.cx;
      currentCy = first.cy;
      currentScale = first.scale;
      currentYaw = first.yaw;
      currentPitch = first.pitch;
      currentRoll = first.roll;
      if (rigRef.current) {
        rigRef.current.style.transform = `translate3d(${currentCx.toFixed(1)}px, ${currentCy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;
      }
      if (chassisRef.current) {
        chassisRef.current.style.transform = `translate3d(0px, 0px, ${first.travelZ.toFixed(1)}px) rotateY(${currentYaw.toFixed(2)}deg) rotateX(${currentPitch.toFixed(2)}deg) rotateZ(${currentRoll.toFixed(2)}deg)`;
      }
    };

    const sampleAt = (scrollY) => {
      if (stops.length === 0) {
        return {
          cx: 280,
          cy: 420,
          scale: 0.78,
          yaw: REST_YAW_DEG,
          pitch: REST_PITCH_DEG,
          roll: -REST_ROLL_DEG,
          travelZ: 0,
        };
      }
      if (scrollY <= stops[0].s) return { ...stops[0], travelZ: 0, docked: Boolean(stops[0].dock) };
      const last = stops[stops.length - 1];
      if (scrollY >= last.s) return { ...last, travelZ: 0, docked: Boolean(last.dock) };

      let i = 0;
      while (i < stops.length - 2 && scrollY >= stops[i + 1].s) i++;
      const a = stops[i];
      const b = stops[i + 1];
      const t = clamp((scrollY - a.s) / Math.max(1, b.s - a.s), 0, 1);
      // A linear span keeps the phone locked to content that scrolls with it
      const e = b.linear ? t : t * t * t * (t * (t * 6 - 15) + 10);

      const crossDist = Math.abs(b.cx - a.cx);
      const yawDelta = Math.abs(b.yaw - a.yaw);
      const isMoving = !b.linear && (crossDist > 90 || yawDelta > 150);
      const arc = isMoving ? Math.sin(Math.PI * e) : 0;
      const dir = b.cx >= a.cx ? 1 : -1;

      return {
        cx: a.cx + (b.cx - a.cx) * e,
        cy: a.cy + (b.cy - a.cy) * e - arc * 14,
        scale: (a.scale + (b.scale - a.scale) * e) * (1 - arc * 0.06),
        yaw: a.yaw + (b.yaw - a.yaw) * e,
        pitch: a.pitch + (b.pitch - a.pitch) * e + arc * 4.5,
        roll: a.roll + (b.roll - a.roll) * e + arc * dir * 6,
        travelZ: -arc * 64,
        linear: Boolean(b.linear),
        docked: Boolean(a.dock && b.dock),
      };
    };

    const tick = (now) => {
      if (!alive) return;
      const sy = window.scrollY;
      const H = window.innerHeight;
      const target = sampleAt(sy);
      const docked = Boolean(target.docked);
      if (docked !== dockedRef.current) {
        dockedRef.current = docked;
        rigRef.current?.classList.toggle("is-docked", docked);
      }

      // Sync active section directly to viewport center + release manual lock upon section change
      const viewMid = sy + H * 0.45;
      let matchedSec = sectionRanges[0] || null;
      for (let i = 0; i < sectionRanges.length; i++) {
        if (viewMid >= sectionRanges[i].top) matchedSec = sectionRanges[i];
      }

      if (matchedSec && matchedSec.id !== lastSectionId) {
        lastSectionId = matchedSec.id;
        activeSectionRef.current = matchedSec.id;

        if (
          manualLockedRef.current &&
          !lockInitialContext &&
          matchedSec.id !== lockedSectionRef.current
        ) {
          manualLockedRef.current = false;
          setManualLocked(false);
        }

        if (!manualLockedRef.current && !lockInitialContext && matchedSec.enquiry) {
          showEnquiry({ fromUser: false, scrollToast: true });
        } else if (
          !manualLockedRef.current &&
          !lockInitialContext &&
          typeof matchedSec.face === "number"
        ) {
          switchToFace(matchedSec.face, {
            fromUser: false,
            erpPortal: matchedSec.erpPortal,
            scrollToast: sy > 120 || cueDismissedRef.current,
          });
        }
      }

      const it = interactRef.current;
      hoverMix += ((it.hover || it.pressed ? 1 : 0) - hoverMix) * 0.12;
      pressMix += ((it.pressed ? 1 : 0) - pressMix) * 0.2;

      const st = animStateRef.current;
      if (!st.arrivalStart) st.arrivalStart = now;
      let busy = sy !== lastSy || it.pressed || it.dragging;
      lastSy = sy;

      if (reducedMotion) {
        currentCx = target.cx;
        currentCy = target.cy;
        currentScale = target.scale;
        if (travelingNow) {
          travelingNow = false;
          setIsTraveling(false);
        }
        const rigT = `translate3d(${currentCx.toFixed(1)}px, ${currentCy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;
        if (rigRef.current && rigT !== lastRigT) {
          rigRef.current.style.opacity = "1";
          rigRef.current.style.transform = rigT;
          lastRigT = rigT;
          busy = true;
        }
        if (chassisRef.current && lastChT !== "flat") {
          chassisRef.current.style.transform = "translate3d(0px, 0px, 0px) rotateX(0deg) rotateY(0deg) rotateZ(0deg)";
          lightRef.current?.update(0, 0, 0);
          lastChT = "flat";
        }
      } else {
        // Snappy, responsive position tracking + cinematic launch arrival
        const posEase = target.linear ? 1 : 0.22;
        currentCx += (target.cx - currentCx) * posEase;
        currentCy += (target.cy - currentCy) * posEase;
        currentScale += (target.scale - currentScale) * posEase;

        const arrT = clamp((now - st.arrivalStart) / 1050, 0, 1);
        const arrEase = 1 - Math.pow(1 - arrT, 3);
        const arrivalScale = 0.82 + 0.18 * arrEase;
        const arrivalOffsetY = (1 - arrEase) * 42;
        const arrivalYaw = (1 - arrEase) * 36;
        const arrivalRoll = (1 - arrEase) * -4.2;

        // Track scroll momentum for natural inertia lean
        if (!st.scrollInit) {
          st.scrollInit = true;
          st.lastScrollY = sy;
        }
        const scrollDelta = clamp(sy - st.lastScrollY, -90, 90);
        st.lastScrollY = sy;
        st.scrollVel += (scrollDelta - st.scrollVel) * 0.2;
        st.scrollVel *= 0.9;

        // Tactile spin / wrist-flick / Z-hop spring impulses on app switch
        st.spin += (targetSpinRef.current - st.spin) * 0.12;
        st.flick += (flickImpulseRef.current - st.flick) * 0.22;
        flickImpulseRef.current *= 0.85;
        st.hopZ += (hopZRef.current - st.hopZ) * 0.24;
        hopZRef.current *= 0.84;
        st.hopScale += (hopScaleRef.current - st.hopScale) * 0.24;
        hopScaleRef.current *= 0.84;

        const dist = Math.hypot(target.cx - currentCx, target.cy - currentCy);
        const nowTraveling = dist > 48 || Math.abs(target.travelZ || 0) > 12;
        if (nowTraveling !== travelingNow) {
          travelingNow = nowTraveling;
          setIsTraveling(nowTraveling);
        }
        currentTravelZ += ((target.travelZ || 0) + (nowTraveling ? -24 : 0) - currentTravelZ) * 0.16;

        // Hover turns the screen towards the visitor and the phone leans after
        // the cursor; pressing leans it further; dragging turns it by hand.
        // Scrolling hands control back to the scroll path (unless held).
        const scrolling = nowTraveling || Math.abs(st.scrollVel) > 1.2;
        // Docked at the contact form: no cursor lean, parallax, scroll lean,
        // press or drag; the phone holds perfectly still to be used
        const effectiveHover = docked || (scrolling && !it.pressed) ? 0 : hoverMix;
        const typing = it.focus;
        const aliveScale = typing || docked ? 0 : 1 - 0.85 * effectiveHover;

        settleDrag(it);
        tiltX += (it.px - tiltX) * 0.14;
        tiltY += (it.py - tiltY) * 0.14;
        const lean = leanScale(cfgRef.current.hoverLean);
        const tiltGain = typing || docked ? 0 : effectiveHover * (1 + PRESS_BOOST * pressMix) * lean;
        const cursorYaw = tiltX * HOVER_YAW_DEG * tiltGain;
        const cursorPitch = -tiltY * HOVER_PITCH_DEG * tiltGain;
        const cursorRoll = tiltX * 2 * tiltGain;
        const holdX = it.pressed && !docked ? clamp((it.lastX - it.startX) * 0.08, -14, 14) : 0;
        const holdY = it.pressed && !docked ? clamp((it.lastY - it.startY) * 0.08, -14, 14) : 0;
        followX += (holdX - followX) * 0.18;
        followY += (holdY - followY) * 0.18;

        st.mx += (mouseRef.current.x - st.mx) * 0.08;
        st.my += (mouseRef.current.y - st.my) * 0.08;
        const mouseYaw = st.mx * 3 * aliveScale * lean;
        const mousePitch = -st.my * 1.5 * aliveScale * lean;
        const mouseRoll = st.mx * 0.4 * aliveScale * lean;

        const velPitch = clamp(-st.scrollVel * 0.11, -6.5, 6.5) * aliveScale;
        const velZ = -Math.min(20, Math.abs(st.scrollVel) * 0.25) * aliveScale;

        const baseCycle = Math.round(target.yaw / 360) * 360;
        const hoverYawTarget = baseCycle + (target.yaw - baseCycle) * (typing ? 0.5 : 0.7);
        const desiredYaw = target.yaw + (hoverYawTarget - target.yaw) * effectiveHover;
        const desiredPitch = target.pitch * (1 - 0.4 * effectiveHover);
        const desiredRoll = target.roll * (1 - 0.5 * effectiveHover);

        currentYaw += (desiredYaw - currentYaw) * 0.15;
        currentPitch += (desiredPitch - currentPitch) * 0.15;
        currentRoll += (desiredRoll - currentRoll) * 0.15;

        // The idle float is a CSS animation on .phone-float (compositor only)
        const finalYaw = currentYaw + mouseYaw + arrivalYaw + st.spin + st.flick * aliveScale + cursorYaw + it.dragYaw;
        const finalPitch = currentPitch + mousePitch + velPitch + cursorPitch + it.dragPitch;
        const finalRoll = currentRoll + mouseRoll + arrivalRoll + cursorRoll;
        const totalZ = currentTravelZ + velZ + st.hopZ - (docked ? 0 : 10) * pressMix;
        const rigScale = currentScale * arrivalScale + st.hopScale;

        const rigT = `translate3d(${currentCx.toFixed(1)}px, ${(currentCy + arrivalOffsetY).toFixed(1)}px, 0) translate(-50%, -50%) scale(${rigScale.toFixed(3)})`;
        const chT = `translate3d(${followX.toFixed(1)}px, ${followY.toFixed(1)}px, ${totalZ.toFixed(1)}px) rotateY(${finalYaw.toFixed(2)}deg) rotateX(${finalPitch.toFixed(2)}deg) rotateZ(${finalRoll.toFixed(2)}deg)`;
        if (rigRef.current) {
          if (arrT < 1) rigRef.current.style.opacity = (0.22 + 0.78 * arrEase).toFixed(3);
          else if (rigRef.current.style.opacity !== "1") rigRef.current.style.opacity = "1";
          if (rigT !== lastRigT) {
            rigRef.current.style.transform = rigT;
            lastRigT = rigT;
            busy = true;
          }
        }
        if (chassisRef.current && chT !== lastChT) {
          chassisRef.current.style.transform = chT;
          lastChT = chT;
          busy = true;
          lightRef.current?.update(finalYaw, finalPitch, finalRoll);

          const normYaw = ((((finalYaw + 180) % 360) + 360) % 360) - 180;
          const shadowX = -normYaw * 1.45;
          const shadowY = 18 + Math.abs(finalPitch) * 1.15;
          if (ambientShadowRef.current) {
            ambientShadowRef.current.style.transform = `translate3d(${(shadowX * 1.2).toFixed(1)}px, ${(shadowY + 12).toFixed(1)}px, -44px)`;
          }
          if (contactShadowRef.current) {
            contactShadowRef.current.style.transform = `translate3d(${shadowX.toFixed(1)}px, ${shadowY.toFixed(1)}px, -28px) scale(${(0.96 + effectiveHover * 0.04).toFixed(3)})`;
          }
        }
        if (arrT < 1) busy = true;
      }

      idleFrames = busy ? 0 : idleFrames + 1;
      // Settled: sleep until scroll, the cursor, a resize or an app switch wakes it
      rafId = idleFrames < 24 ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (!alive) return;
      idleFrames = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    };
    wakeRef.current = wake;

    // Layout changes (images, accordions, resizes) re-measure once things
    // settle, not on every frame
    const scheduleBuild = () => {
      window.clearTimeout(buildTimer);
      buildTimer = window.setTimeout(() => {
        cancelAnimationFrame(measureRaf);
        measureRaf = requestAnimationFrame(() => {
          buildStops();
          lastRigT = "";
          lastChT = "";
          wake();
        });
      }, 120);
    };

    buildStops();
    rafId = requestAnimationFrame(tick);

    const resizeObs = new ResizeObserver(scheduleBuild);
    resizeObs.observe(document.body);
    window.addEventListener("resize", scheduleBuild);
    window.addEventListener("scroll", wake, { passive: true });

    return () => {
      alive = false;
      if (wakeRef.current === wake) wakeRef.current = null;
      document.body.classList.remove("phone-in-contact");
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(measureRaf);
      window.clearTimeout(buildTimer);
      resizeObs.disconnect();
      window.removeEventListener("resize", scheduleBuild);
      window.removeEventListener("scroll", wake);
    };
  }, [compactMode, layout, lockInitialContext, reducedMotion, showEnquiry, switchToFace]);

  // ?debug in the address exposes the phone's pointer state for testing,
  // like window.__zevoStage did for the old stage
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("debug")) return undefined;
    window.__zevoPhone = { interact: interactRef.current, face: () => activeFaceRef.current };
    return () => {
      delete window.__zevoPhone;
    };
  }, []);

  // Passive global cursor tracker + switch timer cleanup
  useEffect(() => {
    if (typeof window === "undefined" || reducedMotion) return;
    const onPointerMove = (e) => {
      mouseRef.current.x = clamp((e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2, -1, 1);
      mouseRef.current.y = clamp((e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2, -1, 1);
      wakeRef.current?.();
    };
    const onPointerLeave = () => {
      mouseRef.current.x = 0;
      mouseRef.current.y = 0;
      wakeRef.current?.();
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("mouseleave", onPointerLeave);
      window.clearTimeout(switchTimerRef.current);
      window.clearTimeout(toastTimerRef.current);
    };
  }, [reducedMotion]);

  const phoneTree = (
    <div
      ref={rigRef}
      className={`phone-stage-rig ${compactMode ? "is-inline" : "is-fixed"} ${isDark ? "is-dark" : "is-light"} ${
        phoneCfg.float ? "" : "no-float"
      }`}
      style={
        compactMode
          ? { "--phone-scale": inlineScale.toFixed(3) }
          : { transform: "translate3d(280px, 420px, 0) translate(-50%, -50%) scale(0.78)" }
      }
      aria-label="Interactive Zevo Software Smartphone Demo"
    >
      <PhoneChassis
        isDark={isDark}
        finish={phoneCfg.finish}
        isTraveling={isTraveling}
        isSwitching={isSwitching}
        reducedMotion={reducedMotion}
        chassisRef={chassisRef}
        ambientShadowRef={ambientShadowRef}
        contactShadowRef={contactShadowRef}
        lightRef={lightRef}
        onFirstInteract={dismissCue}
        hitHandlers={hitHandlers}
        grabbing={grabbing}
        onPowerPress={selectRandomOrNext}
        islandContent={
          <PhoneDynamicIsland
            cueDismissed={cueDismissed}
            cueText={phoneCfg.cueText}
            islandToast={islandToast}
            activeApp={screen === "enquiry" ? ENQUIRY_APP : PHONE_APPS[activeFace] || PHONE_APPS[0]}
          />
        }
      >
        <PhoneOS
          faceIndex={activeFace}
          erpPortal={erpPortal}
          isDark={isDark}
          onUserInteract={engageManualLock}
          onNotify={notifyIsland}
          onSelectProjectNeed={handleSelectProjectNeed}
          screen={screen}
          active={compactMode ? screenActive : true}
          siteSettings={siteSettings}
          canSendFromSite={canSendFromSite}
        />
      </PhoneChassis>

      {/* Compact External Dock Narrower Than Chassis */}
      {phoneCfg.showSwitcher && (
      <div className="zevo-phone-dock" role="toolbar" aria-label="Switch live product app">
        <div className="zevo-phone-dock-apps">
          {PHONE_APPS.map((item) => {
            const on = screen === "app" && activeFace === item.face;
            return (
              <button
                key={item.code}
                type="button"
                className={`zevo-dock-btn ${on ? "is-active" : ""}`}
                aria-pressed={on}
                title={`${item.code} · ${item.appName}`}
                onClick={() => switchToFace(item.face, { fromUser: true, forceNotify: true })}
              >
                <span className="zevo-dock-num">{item.code}</span>
                <span className="zevo-dock-lbl">{phoneCfg.appLabels?.[item.face] || item.shortLabel}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`zevo-dock-btn ${screen === "enquiry" ? "is-active" : ""}`}
            aria-pressed={screen === "enquiry"}
            title="07 · New enquiry"
            onClick={() => showEnquiry({ fromUser: true })}
          >
            <span className="zevo-dock-num">07</span>
            <span className="zevo-dock-lbl">ENQUIRE</span>
          </button>
        </div>

        {!lockInitialContext && (
          <button
            type="button"
            className={`zevo-dock-sync ${manualLocked ? "is-locked" : ""}`}
            title={
              manualLocked
                ? "Paused while exploring — scroll to next section or click to sync"
                : "Auto-syncing with page scroll"
            }
            onClick={manualLocked ? releaseManualLock : engageManualLock}
          >
            {manualLocked ? <Lock size={10} /> : <RefreshCw size={10} />}
            <span>{manualLocked ? "SYNC" : "AUTO"}</span>
          </button>
        )}
      </div>
      )}
    </div>
  );

  const renderedPhone = compactMode ? (
    <div className="phone-inline-sizer" style={{ "--phone-scale": inlineScale.toFixed(3) }}>
      {phoneTree}
    </div>
  ) : (
    <div id="mobile-stage-layer" className="phone-stage-overlay">
      {phoneTree}
    </div>
  );

  return (
    <>
      <div className="structural-lines" aria-hidden="true">
        <div /><div /><div /><div /><div /><div />
      </div>

      {compactMode ? (mobileMountNode ? createPortal(renderedPhone, mobileMountNode) : null) : renderedPhone}
    </>
  );
}
