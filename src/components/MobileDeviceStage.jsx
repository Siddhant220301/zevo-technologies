"use client";

import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PhoneChassis from "@/components/phone/PhoneChassis";
import PhoneDock from "@/components/phone/PhoneDock";
import PhoneOS, { PhoneDynamicIsland } from "@/components/phone/PhoneOS";
import {
  ENQUIRY_INDEX,
  HOME_SECTION_APPS,
  PHONE_APPS,
  WORK_TO_PHONE_CONTEXT,
  appPosition,
} from "@/components/phone/phoneData";
import { clamp } from "@/components/phone/motion/springs.js";
import { DOCK_H, PHONE_H } from "@/components/phone/motion/stagePath.js";
import { usePhoneMotion } from "@/components/phone/motion/usePhoneMotion.js";
import { getMotionMode } from "@/lib/motion";
import { DEFAULT_PHONE_CONFIG } from "@/lib/cms/defaults";

const COMPACT_MAX = 1024;
// Turning the phone by hand: degrees per dragged pixel
const DRAG_YAW = 0.5;
const DRAG_PITCH = 0.3;
// On phones and tablets the apps take turns until the visitor touches one
const TOUR_MS = 5600;

const isCompact = () => typeof window !== "undefined" && window.innerWidth <= COMPACT_MAX;
const isDarkNow = () => typeof document !== "undefined" && document.body.classList.contains("dark-chapter");
const isField = (target) => target instanceof Element && target.matches("input, textarea, select");

/**
 * The 3D phone that travels down the page with live product apps on its
 * screen. Desktop: it stands beside each section and shows that section's app.
 * Phones and tablets: it sits in the page under the introduction.
 *
 * This component decides WHAT the phone shows; motion/usePhoneMotion.js
 * decides how it moves, and gl/PhoneRenderer.js draws its body.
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
  const configRef = useRef(phoneCfg);
  useEffect(() => {
    configRef.current = phoneCfg;
  }, [phoneCfg]);

  const context = (workSlug && WORK_TO_PHONE_CONTEXT[workSlug]) || null;
  const startFace = context ? context.face : clamp(Number(face) || 0, 0, PHONE_APPS.length - 1);

  const [activeFace, setActiveFace] = useState(startFace);
  // "app" shows one of the six apps; "enquiry" shows the site's contact form
  const [screen, setScreen] = useState("app");
  const [erpPortal, setErpPortal] = useState(context?.erpPortal || "ips");
  const [isDark, setIsDark] = useState(isDarkNow);
  // This component only runs in the browser, so the first render already knows
  // which layout it is in
  const [compact, setCompact] = useState(isCompact);
  const [mount, setMount] = useState(null);
  const [inlineScale, setInlineScale] = useState(0.84);
  const [inView, setInView] = useState(true);
  const [bodyReady, setBodyReady] = useState(false);
  const [cueDismissed, setCueDismissed] = useState(false);
  const [toast, setToast] = useState(null);
  const [touched, setTouched] = useState(false);
  const [grabbing, setGrabbing] = useState(false);
  // Calm only when the visitor chose it (the motion switch in the footer)
  const [calm] = useState(() => getMotionMode() === "calm");

  // What is showing now, readable from handlers without re-creating them
  const nowRef = useRef({ face: startFace, erpPortal: context?.erpPortal || "ips", screen: "app" });
  // Once the visitor opens an app themself, scrolling leaves it alone until
  // they move on to another section
  const holdRef = useRef({ on: Boolean(lockInitialContext), section: "hero" });
  const sectionRef = useRef("hero");
  const toastTimer = useRef(0);

  const rigRef = useRef(null);
  const chassisRef = useRef(null);
  const glowRef = useRef(null);
  const rendererRef = useRef(null);
  const fallbackRef = useRef(null);
  const controlsRef = useRef(null);
  // Pointer on the phone: where it is (-1..1) and the turn added by dragging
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
    lastTime: 0,
    dragYaw: 0,
    dragPitch: 0,
    velYaw: 0,
    velPitch: 0,
    swallowClick: false,
  });

  /* ------------------------------ What it shows ------------------------------ */
  const readoutFor = useCallback(
    (index) =>
      (Array.isArray(dieFaceSpecs) && dieFaceSpecs[index]?.readoutLabel) ||
      PHONE_APPS[index]?.sectorLabel ||
      PHONE_APPS[0].sectorLabel,
    [dieFaceSpecs]
  );

  const notify = useCallback((message) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(null), 2100);
  }, []);

  const dismissCue = useCallback(() => setCueDismissed(true), []);

  const takeOver = useCallback(() => {
    setCueDismissed(true);
    setTouched(true);
    holdRef.current = { on: true, section: sectionRef.current };
  }, []);

  const show = useCallback(
    (next, { fromUser = false } = {}) => {
      if (fromUser) takeOver();
      else if (holdRef.current.on) return;
      const now = nowRef.current;
      const target = { ...now, ...next };
      const from = appPosition(now.screen, now.face, now.erpPortal);
      const to = appPosition(target.screen, target.face, target.erpPortal);
      if (from === to) return;
      nowRef.current = target;
      setActiveFace(target.face);
      setErpPortal(target.erpPortal);
      setScreen(target.screen);
      controlsRef.current?.recoil(to > from ? -1 : 1);
      onReadoutChange?.(target.screen === "enquiry" ? "07 // ENQUIRY" : readoutFor(target.face));
    },
    [onReadoutChange, readoutFor, takeOver]
  );

  const openApp = useCallback(
    (index, opts = {}) => {
      const total = PHONE_APPS.length;
      const next = ((Number(index) % total) + total) % total;
      show({ screen: "app", face: next, erpPortal: opts.erpPortal || nowRef.current.erpPortal }, opts);
    },
    [show]
  );

  const openEnquiry = useCallback((opts = {}) => show({ screen: "enquiry" }, opts), [show]);

  const openNext = useCallback(() => openApp(nowRef.current.face + 1, { fromUser: true }), [openApp]);

  useImperativeHandle(
    stageRef,
    () => ({
      rollToFace: (index, opts) => {
        if (lockInitialContext && !opts?.fromUser) return;
        // A section may only change the app while the phone stands beside it
        if (opts?.section && opts.section !== sectionRef.current) return;
        openApp(index, opts);
      },
      rollRandom: openNext,
    }),
    [lockInitialContext, openApp, openNext]
  );

  // The app each section shows: set in the admin, built in, or on the section
  const appFor = useCallback(
    (id, el) => {
      const chosen = configRef.current.sectionApps?.[id];
      const home = layout === "home" ? HOME_SECTION_APPS[id] : null;
      if (layout === "home" && typeof chosen === "number") return { ...(home || {}), face: chosen };
      if (home) return { ...home, led: Boolean(el.querySelector(".work-scroller")) };
      const own = el.dataset.dieFace;
      return { face: own !== undefined && own !== "" && !Number.isNaN(Number(own)) ? Number(own) : null };
    },
    [layout]
  );

  const onSection = useCallback(
    (section) => {
      // Reading on: the "tap to try" note has done its job
      if (section.id !== sectionRef.current) dismissCue();
      sectionRef.current = section.id;
      if (lockInitialContext) return;
      if (holdRef.current.on && section.id !== holdRef.current.section) holdRef.current = { on: false, section: null };
      if (section.enquiry) openEnquiry();
      // "Our work" picks the app itself, one per project
      else if (section.led) window.dispatchEvent(new CustomEvent("zevo:work-sync"));
      else if (typeof section.face === "number") openApp(section.face, { erpPortal: section.erpPortal });
    },
    [dismissCue, lockInitialContext, openApp, openEnquiry]
  );

  useEffect(() => {
    const onTheme = (e) => setIsDark(typeof e.detail?.isDark === "boolean" ? e.detail.isDark : isDarkNow());
    window.addEventListener("zevo:themechange", onTheme);
    onReadoutChange?.(readoutFor(startFace));
    return () => {
      window.removeEventListener("zevo:themechange", onTheme);
      window.clearTimeout(toastTimer.current);
    };
  }, [onReadoutChange, readoutFor, startFace]);

  // Phones and tablets: the apps take turns while the phone is in view
  useEffect(() => {
    if (!compact || !inView || touched || calm || lockInitialContext) return undefined;
    const id = window.setInterval(() => openApp(nowRef.current.face + 1), TOUR_MS);
    return () => window.clearInterval(id);
  }, [compact, inView, touched, calm, lockInitialContext, openApp]);

  /* ------------------------------ Where it stands ------------------------------ */
  useEffect(() => {
    let placedAt = 0;
    const place = () => {
      const w = document.documentElement.clientWidth;
      const small = window.innerWidth <= COMPACT_MAX;
      setCompact(small);
      if (!small) {
        placedAt = 0;
        setMount(null);
        return;
      }
      // A phone's address bar slides away while scrolling and makes the window
      // taller: only a new width (turning the device) resizes the phone
      if (placedAt === w) return;
      placedAt = w;
      setMount(
        document.querySelector(".hero-section .stage-slot--hero") ||
          document.querySelector(".svc-hero .stage-slot--hero") ||
          document.querySelector("#closing-stage")
      );
      // The same sum keeps its room in sections.css (.stage-slot--hero)
      setInlineScale(clamp(Math.min((w - 56) / 330, (window.innerHeight * 0.86) / (PHONE_H + DOCK_H)), 0.58, 0.94));
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, []);

  const onBody = useCallback(() => setBodyReady(true), []);

  usePhoneMotion({
    compact,
    calm,
    ready: bodyReady && (!compact || Boolean(mount)),
    isDark,
    inlineScale,
    rigRef,
    chassisRef,
    glowRef,
    rendererRef,
    fallbackRef,
    interactRef,
    configRef,
    controlsRef,
    appFor,
    onSection,
    onVisible: setInView,
  });

  /* ------------------------------ The visitor's hand ------------------------------ */
  // Hover: it leans after the cursor. Press: a little further. Drag (after a
  // few pixels, so taps on the screen still work): it turns with the hand, and
  // a drag never counts as a tap on the app underneath.
  const hitHandlers = useMemo(() => {
    const it = interactRef.current;
    const wake = () => controlsRef.current?.wake();
    const track = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      it.px = clamp(((e.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
      it.py = clamp(((e.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
      wake();
    };
    const release = (e) => {
      if (it.dragging) {
        it.swallowClick = true;
        window.setTimeout(() => {
          it.swallowClick = false;
        }, 0);
        // Held still before letting go: no throw
        if (e.timeStamp - it.lastTime > 90) {
          it.velYaw = 0;
          it.velPitch = 0;
        }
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
      if (e.pointerType === "touch") it.hover = false;
      wake();
    };
    return {
      onPointerEnter: (e) => {
        it.hover = true;
        track(e);
      },
      onPointerLeave: () => {
        if (!it.dragging) it.hover = false;
        wake();
      },
      onPointerDown: (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        dismissCue();
        if (calm || rigRef.current?.dataset.docked !== undefined) return;
        // Typing, selecting text or pressing a control never turns the phone
        if (e.target instanceof Element && e.target.closest("input, textarea, select, button, a, label")) return;
        Object.assign(it, {
          pressed: true,
          dragging: false,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          lastTime: e.timeStamp,
          velYaw: 0,
          velPitch: 0,
        });
        track(e);
      },
      onPointerMove: (e) => {
        track(e);
        if (!it.pressed || e.pointerId !== it.pointerId) return;
        if (!it.dragging) {
          if (Math.hypot(e.clientX - it.startX, e.clientY - it.startY) < 7) return;
          it.dragging = true;
          setGrabbing(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Without capture the drag still works while over the phone
          }
        }
        const seconds = Math.max(0.004, (e.timeStamp - it.lastTime) / 1000);
        const yaw = (e.clientX - it.lastX) * DRAG_YAW;
        const pitch = -(e.clientY - it.lastY) * DRAG_PITCH;
        it.lastX = e.clientX;
        it.lastY = e.clientY;
        it.lastTime = e.timeStamp;
        it.dragYaw += yaw;
        it.dragPitch = clamp(it.dragPitch + pitch, -50, 50);
        it.velYaw += (yaw / seconds - it.velYaw) * 0.35;
        it.velPitch += (pitch / seconds - it.velPitch) * 0.35;
      },
      onPointerUp: release,
      onPointerCancel: release,
      onLostPointerCapture: release,
      // While a field on the screen has focus the phone holds still
      onFocus: (e) => {
        if (isField(e.target)) it.focus = true;
        wake();
      },
      onBlur: (e) => {
        if (isField(e.target)) it.focus = false;
        wake();
      },
      onClickCapture: (e) => {
        if (!it.swallowClick) return;
        e.preventDefault();
        e.stopPropagation();
        it.swallowClick = false;
      },
    };
  }, [calm, dismissCue]);

  // ?debug in the address exposes the phone's state for testing
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("debug")) return undefined;
    window.__zevoPhone = {
      interact: interactRef.current,
      face: () => nowRef.current.face,
      now: () => ({ ...nowRef.current }),
      motion: () => controlsRef.current?.state(),
      renderer: () => rendererRef.current,
    };
    return () => {
      delete window.__zevoPhone;
    };
  }, []);

  const phone = (
    <div
      ref={rigRef}
      className={`phone-stage-rig ${compact ? "is-inline" : "is-fixed"} ${isDark ? "is-dark" : "is-light"}`}
      style={compact ? { "--phone-scale": inlineScale.toFixed(3) } : undefined}
      role="group"
      aria-label="Phone with live demos of our products"
    >
      <PhoneChassis
        isDark={isDark}
        finish={phoneCfg.finish}
        chassisRef={chassisRef}
        rendererRef={rendererRef}
        fallbackRef={fallbackRef}
        onBody={onBody}
        hitHandlers={hitHandlers}
        grabbing={grabbing}
        canGrab={!calm}
        onSidePress={openNext}
        islandContent={
          <PhoneDynamicIsland cueDismissed={cueDismissed} cueText={phoneCfg.cueText} islandToast={toast} />
        }
      >
        <PhoneOS
          faceIndex={activeFace}
          erpPortal={erpPortal}
          screen={screen}
          isDark={isDark}
          active={!compact || inView}
          siteSettings={siteSettings}
          canSendFromSite={canSendFromSite}
          onUserInteract={takeOver}
          onNotify={notify}
        />
      </PhoneChassis>

      {phoneCfg.showSwitcher && (
        <PhoneDock
          active={screen === "enquiry" ? ENQUIRY_INDEX : activeFace}
          labels={phoneCfg.appLabels}
          onApp={(index) => openApp(index, { fromUser: true })}
          onEnquiry={() => openEnquiry({ fromUser: true })}
        />
      )}
    </div>
  );

  if (compact) {
    return mount
      ? createPortal(
          <div className="phone-inline-sizer" style={{ "--phone-scale": inlineScale.toFixed(3) }}>
            {phone}
          </div>,
          mount
        )
      : null;
  }

  return (
    <>
      <div ref={glowRef} className="phone-glow" aria-hidden="true" />
      <div id="mobile-stage-layer" className="phone-stage-overlay">
        {phone}
      </div>
    </>
  );
}
