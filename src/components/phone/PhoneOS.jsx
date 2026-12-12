"use client";

import { memo, useEffect, useRef, useState } from "react";
import "@/components/phone/phone-apps.css";
import ErpApp from "@/components/phone/apps/ErpApp";
import WebsiteApp from "@/components/phone/apps/WebsiteApp";
import WhatsAppBotApp from "@/components/phone/apps/WhatsAppBotApp";
import FilmReelApp from "@/components/phone/apps/FilmReelApp";
import RestaurantPosApp from "@/components/phone/apps/RestaurantPosApp";
import MobilePwaApp from "@/components/phone/apps/MobilePwaApp";
import EnquiryApp from "@/components/phone/apps/EnquiryApp";

// Apps with a dark top area get a white status bar, as iOS does
const LIGHT_STATUS_FACES = new Set([3]);

function readIstTime() {
  try {
    return new Date().toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
      hour12: false,
    });
  } catch {
    return "9:41";
  }
}

// Status bar glyphs drawn like iOS: signal bars, Wi-Fi arcs, battery
function StatusIcons() {
  return (
    <span className="pa-status-icons" aria-hidden="true">
      <svg width="15" height="10" viewBox="0 0 15 10" fill="currentColor">
        <rect x="0" y="6.5" width="2.6" height="3.5" rx="0.8" />
        <rect x="4" y="4.5" width="2.6" height="5.5" rx="0.8" />
        <rect x="8" y="2.3" width="2.6" height="7.7" rx="0.8" />
        <rect x="12" y="0" width="2.6" height="10" rx="0.8" />
      </svg>
      <svg width="14" height="10" viewBox="0 0 14 10" fill="currentColor">
        <path d="M7 2.2c2 0 3.8.8 5.1 2l1-1.1C11.5 1.6 9.4.7 7 .7S2.5 1.6.9 3.1l1 1.1c1.3-1.2 3.1-2 5.1-2Z" />
        <path d="M7 5c1.2 0 2.3.5 3.1 1.2l1-1.1A6 6 0 0 0 7 3.5a6 6 0 0 0-4.1 1.6l1 1.1C4.7 5.5 5.8 5 7 5Z" />
        <path d="M7 7.8c.5 0 .9.2 1.2.5L7 9.6 5.8 8.3c.3-.3.7-.5 1.2-.5Z" />
      </svg>
      <svg width="24" height="11" viewBox="0 0 24 11" fill="none">
        <rect x="0.5" y="0.5" width="20" height="10" rx="3" stroke="currentColor" strokeOpacity="0.4" />
        <rect x="2" y="2" width="15.5" height="7" rx="1.6" fill="currentColor" />
        <path d="M22 3.6v3.8c.8-.3 1.3-1 1.3-1.9s-.5-1.6-1.3-1.9Z" fill="currentColor" fillOpacity="0.45" />
      </svg>
    </span>
  );
}

/**
 * Dynamic Island: a pure black pill. Shows the one-time "tap to try" cue,
 * then short notices from the apps, then just the app number.
 */
export function PhoneDynamicIsland({ cueDismissed, islandToast, activeApp, cueText = "LIVE DEMO · TAP TO TRY" }) {
  const isExpanded = !cueDismissed || Boolean(islandToast);

  return (
    <div className={`phone-dynamic-island ${isExpanded ? "is-expanded" : ""}`} aria-live="polite">
      <span className="phone-camera-lens" aria-hidden="true" />
      {islandToast ? (
        <span className="phone-island-text is-toast">
          <i className="phone-island-dot" />
          <span>{islandToast}</span>
          <span className="phone-island-eq" aria-hidden="true">
            <i /><i /><i />
          </span>
        </span>
      ) : !cueDismissed ? (
        <span className="phone-island-text is-cue">
          <i className="phone-island-dot" />
          <span>{cueText || "LIVE DEMO · TAP TO TRY"}</span>
        </span>
      ) : (
        <span className="phone-island-idle">{activeApp.code}</span>
      )}
    </div>
  );
}

/**
 * The phone's screen: an iOS-style status bar over whichever app is open.
 * A tap inside an app pauses scroll-driven app switching (a drag that turns
 * the phone does not count, because the stage swallows that click).
 */
function PhoneOS({
  faceIndex = 0,
  erpPortal = "ips",
  isDark = false,
  screen = "app",
  siteSettings = null,
  canSendFromSite = false,
  active = true,
  onUserInteract,
  onNotify,
}) {
  const [istClock, setIstClock] = useState("9:41");
  const prevFaceRef = useRef(faceIndex);
  const [slideDir, setSlideDir] = useState("next");

  useEffect(() => {
    if (!active) return undefined;
    const sync = () => setIstClock(readIstTime());
    const first = window.setTimeout(sync, 0);
    const timer = window.setInterval(sync, 15000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [active]);

  useEffect(() => {
    if (faceIndex === prevFaceRef.current) return;
    const diff = faceIndex - prevFaceRef.current;
    // Wrap-around counts as one step (06 -> 01 is "next", 01 -> 06 is "prev")
    const wrappedNext = (diff > 0 && diff <= 3) || diff < -3;
    prevFaceRef.current = faceIndex;
    queueMicrotask(() => setSlideDir(wrappedNext ? "next" : "prev"));
  }, [faceIndex]);

  const isEnquiry = screen === "enquiry";
  const statusLight = !isEnquiry && LIGHT_STATUS_FACES.has(faceIndex);

  return (
    <div
      className={`pa-os ${isDark ? "is-dark" : "is-light"} ${statusLight || isDark ? "is-status-light" : ""}`}
      onClick={() => onUserInteract?.()}
    >
      <div className="pa-status">
        <span>{istClock}</span>
        <StatusIcons />
      </div>

      <div key={isEnquiry ? "enquiry" : `${faceIndex}-${erpPortal}`} className={`pa-stage is-slide-${slideDir}`}>
        {isEnquiry && <EnquiryApp siteSettings={siteSettings} canSendFromSite={canSendFromSite} onNotify={onNotify} />}
        {!isEnquiry && faceIndex === 0 && <ErpApp initialPortal={erpPortal} onNotify={onNotify} />}
        {!isEnquiry && faceIndex === 1 && <WebsiteApp onNotify={onNotify} />}
        {!isEnquiry && faceIndex === 2 && <WhatsAppBotApp onNotify={onNotify} active={active} />}
        {!isEnquiry && faceIndex === 3 && <FilmReelApp onNotify={onNotify} active={active} />}
        {!isEnquiry && faceIndex === 4 && <RestaurantPosApp onNotify={onNotify} active={active} />}
        {!isEnquiry && faceIndex === 5 && <MobilePwaApp onNotify={onNotify} />}
      </div>

      <div className="pa-home" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}

// Re-renders only when its own props change, not on every stage update
export default memo(PhoneOS);
