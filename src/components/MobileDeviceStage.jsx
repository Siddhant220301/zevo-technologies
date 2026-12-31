"use client";

import { startTransition, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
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
import { deviceFor, nextDevice, pickDevices } from "@/components/phone/devices.js";
import { clamp } from "@/components/phone/motion/springs.js";
import { DOCK_H, PHONE_H } from "@/components/phone/motion/stagePath.js";
import { usePhoneMotion } from "@/components/phone/motion/usePhoneMotion.js";
import { whenStill } from "@/lib/clock";
import { getMotionMode } from "@/lib/motion";
import { DEFAULT_PHONE_CONFIG } from "@/lib/cms/defaults";

// The tablet's and the laptop's screens: only fetched when one is switched on
const loadWideScreen = () => import("@/components/phone/screens/WideScreen");
const WideScreen = dynamic(loadWideScreen, { ssr: false });

const COMPACT_MAX = 1024;
// Turning the phone by hand: degrees per dragged pixel
const DRAG_YAW = 0.5;
const DRAG_PITCH = 0.3;
// On phones and tablets the apps take turns until the visitor touches one
const TOUR_MS = 5600;

const isCompact = () => typeof window !== "undefined" && window.innerWidth <= COMPACT_MAX;
const isDarkNow = () => typeof document !== "undefined" && document.body.classList.contains("dark-chapter");
// Which of these apps go on which device: { device: [positions] }
const spread = (positions, devices) => {
  const plan = {};
  positions.forEach((position) => {
    const id = deviceFor(Math.floor(position), devices);
    if (id && !plan[id]?.includes(position)) plan[id] = [...(plan[id] || []), position];
  });
  return plan;
};
const isField = (target) => target instanceof Element && target.matches("input, textarea, select");

/**
 * The 3D phone that travels down the page with live product apps on its
 * screen. Desktop: it stands beside each section and shows that section's app.
 * Phones and tablets: it sits in the page under the introduction. With more
 * devices switched on in the admin, a tablet and a laptop take turns with it.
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
  const devices = useMemo(() => {
    // ?debug&devices=tablet,laptop tries a choice without saving it
    const query = typeof window === "undefined" ? null : new URLSearchParams(window.location.search);
    const trial = query?.has("debug") ? query.get("devices") : null;
    return pickDevices(trial ? trial.split(",") : phoneCfg.devices);
  }, [phoneCfg]);
  const many = devices.length > 1;
  // The enquiry form needs an upright screen: with a laptop alone the page
  // keeps its own form
  const stageCfg = useMemo(
    () => ({ ...phoneCfg, contactDock: phoneCfg.contactDock && deviceFor(ENQUIRY_INDEX, devices) !== null }),
    [phoneCfg, devices]
  );
  const configRef = useRef(stageCfg);
  useEffect(() => {
    configRef.current = stageCfg;
  }, [stageCfg]);

  const context = (workSlug && WORK_TO_PHONE_CONTEXT[workSlug]) || null;
  const startFace = context ? context.face : clamp(Number(face) || 0, 0, PHONE_APPS.length - 1);

  // What is open: { face, erpPortal, screen }. screen "app" shows one of the six
  // apps, "enquiry" the site's contact form.
  const [now, setNow] = useState(() => ({ face: startFace, erpPortal: context?.erpPortal || "ips", screen: "app" }));
  // And on each device: one that turns away, or is out of sight, keeps the app
  // it had
  const [views, setViews] = useState(() => Object.fromEntries(devices.map((id) => [id, now])));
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
  // The device on show, and the ones whose screens are ready behind it
  const [device, setDevice] = useState(() =>
    layout === "home" && devices.includes("phone") ? "phone" : deviceFor(startFace, devices)
  );
  const [opened, setOpened] = useState(() => [device]);
  const wantedRef = useRef(device);
  const shownRef = useRef(device);
  // The visitor picked a device: it stays until they read on
  const keepDevice = useRef(false);
  // Calm only when the visitor chose it (the motion switch in the footer)
  const [calm] = useState(() => getMotionMode() === "calm");

  // What is showing now, readable from handlers without re-creating them
  const nowRef = useRef(now);
  // Once the visitor opens an app themself, scrolling leaves it alone until
  // they move on to another section
  const holdRef = useRef({ on: Boolean(lockInitialContext), section: "hero" });
  const sectionRef = useRef("hero");
  const toastTimer = useRef(0);

  const rigRef = useRef(null);
  const chassisRef = useRef(null);
  const glowRef = useRef(null);
  const hitRef = useRef(null);
  const laptopRef = useRef(null);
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

  // Gets a device ready before it turns in: its 3D body and its screen
  const onPrepare = useCallback((id) => {
    rendererRef.current?.prepare(id);
    setOpened((list) => (list.includes(id) ? list : [...list, id]));
  }, []);
  const openOn = useCallback(
    (id) => setViews((all) => (all[id] === nowRef.current ? all : { ...all, [id]: nowRef.current })),
    []
  );
  const onDevice = useCallback(
    (id) => {
      setDevice(id);
      openOn(id);
    },
    [openOn]
  );

  const askDevice = useCallback(
    (id) => {
      if (!id || wantedRef.current === id) return;
      wantedRef.current = id;
      onPrepare(id);
      openOn(id);
      controlsRef.current?.wake();
    },
    [onPrepare, openOn]
  );

  // An app opens on the device it is used on, unless the visitor chose one
  const fitDevice = useCallback(
    (app) => {
      if (devices.length < 2) return false;
      const best = deviceFor(app, devices);
      if (!keepDevice.current || (app === ENQUIRY_INDEX && wantedRef.current === "laptop")) askDevice(best);
      return wantedRef.current !== shownRef.current;
    },
    [devices, askDevice]
  );

  const show = useCallback(
    (next, { fromUser = false } = {}) => {
      if (fromUser) takeOver();
      else if (holdRef.current.on) return;
      const before = nowRef.current;
      const target = { ...before, ...next };
      const from = appPosition(before.screen, before.face, before.erpPortal);
      const to = appPosition(target.screen, target.face, target.erpPortal);
      if (from === to) return;
      nowRef.current = target;
      setNow(target);
      const changes = fitDevice(target.screen === "enquiry" ? ENQUIRY_INDEX : target.face);
      openOn(wantedRef.current);
      if (!changes) controlsRef.current?.recoil(to > from ? -1 : 1);
      onReadoutChange?.(target.screen === "enquiry" ? "07 // ENQUIRY" : readoutFor(target.face));
    },
    [onReadoutChange, readoutFor, takeOver, fitDevice, openOn]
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

  // The device the stage turns into on the way to a section
  const deviceAt = useCallback(
    (section) => {
      if (devices.length < 2 || !section) return null;
      if (lockInitialContext) return nextDevice(shownRef.current, devices);
      if (section.enquiry) return deviceFor(ENQUIRY_INDEX, devices);
      const app = section.led ? Number(section.el?.dataset.ledFace) : section.face;
      return Number.isInteger(app) ? deviceFor(app, devices) : null;
    },
    [devices, lockInitialContext]
  );

  // The apps this page will show, each on the device it will show on. They are
  // built while the page rests, so nothing has to be built during a move.
  const [route, setRoute] = useState("");
  const onPath = useCallback((sections) => {
    const apps = sections.flatMap((section) => {
      if (section.enquiry) return [ENQUIRY_INDEX];
      if (section.led) return (section.el?.dataset.ledApps || "").split(" ").filter(Boolean).map(Number);
      return typeof section.face === "number" ? [appPosition("app", section.face, section.erpPortal)] : [];
    });
    setRoute([...new Set(apps)].join(" "));
  }, []);
  // In the page (phones and tablets) only the next app of the round is ready
  const upNext = compact && !lockInitialContext && !touched ? String((now.face + 1) % PHONE_APPS.length) : "";
  const coming = compact ? upNext : route;
  const ahead = useMemo(() => spread(coming.split(" ").filter(Boolean).map(Number), devices), [coming, devices]);
  const quiet = useCallback(() => {
    const it = interactRef.current;
    const state = controlsRef.current?.state();
    return Boolean(state) && state.arrive < 0.03 && state.changing === null && !it.pressed && !it.focus;
  }, []);

  const onSection = useCallback(
    (section, { device: arriving } = {}) => {
      // Reading on: the "tap to try" note has done its job
      const moved = section.id !== sectionRef.current;
      if (moved) {
        dismissCue();
        keepDevice.current = false;
      }
      sectionRef.current = section.id;
      // Pages about one product show it on each device in turn
      if (lockInitialContext) {
        if (moved) askDevice(arriving || nextDevice(wantedRef.current, devices));
        return;
      }
      if (holdRef.current.on && section.id !== holdRef.current.section) holdRef.current = { on: false, section: null };
      if (section.enquiry) openEnquiry();
      // "Our work" picks the app itself, one per project
      else if (section.led) window.dispatchEvent(new CustomEvent("zevo:work-sync"));
      else if (typeof section.face === "number") openApp(section.face, { erpPortal: section.erpPortal });
    },
    [dismissCue, lockInitialContext, openApp, openEnquiry, askDevice, devices]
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

  // Several devices: on the first screen they take turns with the same app,
  // until the visitor touches one
  const turns = many && !calm && !touched && phoneCfg.deviceSeconds > 0 && (!compact || lockInitialContext);
  useEffect(() => {
    if (!turns || !inView) return undefined;
    const id = window.setInterval(() => {
      const it = interactRef.current;
      if (document.hidden || it.hover || it.pressed || it.focus || keepDevice.current) return;
      if (!compact && sectionRef.current !== "hero") return;
      askDevice(nextDevice(wantedRef.current, devices));
    }, phoneCfg.deviceSeconds * 1000);
    return () => window.clearInterval(id);
  }, [turns, inView, compact, devices, askDevice, phoneCfg.deviceSeconds]);

  useEffect(() => {
    if (devices.some((id) => id !== "phone")) loadWideScreen().catch(() => {});
  }, [devices]);

  // The other devices, too, before their turn comes: one at a time, while the
  // page rests
  const unopened = devices.find((id) => !opened.includes(id));
  useEffect(() => {
    if (!unopened || !bodyReady) return undefined;
    return whenStill(() => startTransition(() => onPrepare(unopened)), quiet);
  }, [unopened, bodyReady, onPrepare, quiet]);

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

  const viewOn = (id) => views[id] || now;
  const onPhone = viewOn("phone");
  // The screen of the tablet or the laptop, once it has been asked for
  const wide = (id) =>
    devices.includes(id) && opened.includes(id) ? (
      <WideScreen
        device={id}
        faceIndex={viewOn(id).face}
        erpPortal={viewOn(id).erpPortal}
        screen={viewOn(id).screen}
        isDark={isDark}
        active={device === id && (!compact || inView)}
        ahead={ahead[id]}
        quiet={quiet}
        toast={device === id ? toast : null}
        siteSettings={siteSettings}
        canSendFromSite={canSendFromSite}
        onUserInteract={takeOver}
        onNotify={notify}
      />
    ) : null;

  const phone = (
    <div
      ref={rigRef}
      className={`phone-stage-rig ${compact ? "is-inline" : "is-fixed"} ${isDark ? "is-dark" : "is-light"}`}
      style={compact ? { "--phone-scale": inlineScale.toFixed(3) } : undefined}
      role="group"
      aria-label={many ? "Devices with live demos of our products" : "Phone with live demos of our products"}
    >
      <PhoneChassis
        isDark={isDark}
        finish={phoneCfg.finish}
        devices={devices}
        device={device}
        tablet={wide("tablet")}
        laptop={wide("laptop")}
        hitRef={hitRef}
        laptopRef={laptopRef}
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
          faceIndex={onPhone.face}
          erpPortal={onPhone.erpPortal}
          screen={onPhone.screen}
          isDark={isDark}
          active={device === "phone" && (!compact || inView)}
          ahead={ahead.phone}
          quiet={quiet}
          siteSettings={siteSettings}
          canSendFromSite={canSendFromSite}
          onUserInteract={takeOver}
          onNotify={notify}
        />
      </PhoneChassis>

      {phoneCfg.showSwitcher && (
        <PhoneDock
          active={now.screen === "enquiry" ? ENQUIRY_INDEX : now.face}
          labels={phoneCfg.appLabels}
          onApp={(index) => openApp(index, { fromUser: true })}
          onEnquiry={deviceFor(ENQUIRY_INDEX, devices) ? () => openEnquiry({ fromUser: true }) : undefined}
          devices={devices}
          device={device}
          onDevice={(id) => {
            setTouched(true);
            keepDevice.current = true;
            askDevice(id);
          }}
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
