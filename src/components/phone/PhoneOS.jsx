"use client";

import { memo, useEffect, useState } from "react";
import { Check } from "lucide-react";
import "@/components/phone/phone-apps.css";
import ErpApp from "@/components/phone/apps/ErpApp";
import WebsiteApp from "@/components/phone/apps/WebsiteApp";
import WhatsAppBotApp from "@/components/phone/apps/WhatsAppBotApp";
import FilmReelApp from "@/components/phone/apps/FilmReelApp";
import RestaurantPosApp from "@/components/phone/apps/RestaurantPosApp";
import MobilePwaApp from "@/components/phone/apps/MobilePwaApp";
import EnquiryApp from "@/components/phone/apps/EnquiryApp";
import { appPosition, screenAt } from "@/components/phone/phoneData";
import { useBuiltApps } from "@/components/phone/useBuiltApps";
import { tidyLabel } from "@/lib/labels";

// Apps with a dark top area get a white status bar, as iOS does
const LIGHT_STATUS_FACES = new Set([3]);

// Must be at least as long as the swipe in phone-apps.css (paSwipe…)
const SWIPE_MS = 680;

function readIstTime() {
  try {
    return new Date().toLocaleTimeString("en-GB", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    return "9:41";
  }
}

// The time in India, as every device on the stage shows it
export function useClock(active) {
  const [clock, setClock] = useState("9:41");
  useEffect(() => {
    if (!active) return undefined;
    const sync = () => setClock(readIstTime());
    const first = window.setTimeout(sync, 0);
    const timer = window.setInterval(sync, 15000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [active]);
  return clock;
}

// Status bar glyphs: signal bars, Wi-Fi arcs, battery
export function StatusIcons() {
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
 * Dynamic Island. At rest a plain black pill; it widens for the one-time "tap
 * to try" cue and opens for a moment when something the visitor did worked.
 */
export function PhoneDynamicIsland({ cueDismissed, islandToast, cueText }) {
  const state = islandToast ? "toast" : cueDismissed ? "idle" : "cue";
  return (
    <div className="phone-island" data-state={state} aria-live="polite">
      {state === "cue" && (
        <span className="phone-island-text">
          <i className="phone-island-dot" aria-hidden="true" />
          {tidyLabel(cueText || "Live demo, tap to try")}
        </span>
      )}
      {state === "toast" && (
        <span className="phone-island-text" key={islandToast}>
          <i className="phone-island-check" aria-hidden="true">
            <Check size={11} strokeWidth={3.2} />
          </i>
          {islandToast}
        </span>
      )}
      <span className="phone-island-lens" aria-hidden="true" />
    </div>
  );
}

const AppScreen = memo(function AppScreen({ position, active, siteSettings, canSendFromSite, onNotify }) {
  const app = screenAt(position);
  if (app.screen === "enquiry") {
    return <EnquiryApp siteSettings={siteSettings} canSendFromSite={canSendFromSite} onNotify={onNotify} />;
  }
  switch (app.face) {
    case 1:
      return <WebsiteApp onNotify={onNotify} />;
    case 2:
      return <WhatsAppBotApp onNotify={onNotify} active={active} />;
    case 3:
      return <FilmReelApp onNotify={onNotify} active={active} />;
    case 4:
      return <RestaurantPosApp onNotify={onNotify} active={active} />;
    case 5:
      return <MobilePwaApp onNotify={onNotify} />;
    default:
      return <ErpApp initialPortal={app.erpPortal} onNotify={onNotify} />;
  }
});

/**
 * The phone's screen: a status bar over whichever app is open. Changing app
 * looks like the swipe along the home bar on a real phone: both apps shrink
 * into cards, slide past together and the new one grows to fill the screen.
 *
 * ahead and quiet: the apps to build before they are needed (useBuiltApps.js)
 */
function PhoneOS({
  faceIndex = 0,
  erpPortal = "ips",
  isDark = false,
  screen = "app",
  siteSettings = null,
  canSendFromSite = false,
  active = true,
  ahead,
  quiet,
  onUserInteract,
  onNotify,
}) {
  const clock = useClock(active);
  const position = appPosition(screen, faceIndex, erpPortal);
  const [shown, setShown] = useState({
    app: position,
    leaving: null,
    direction: "next",
  });

  // Another app was opened: keep the old one on screen while the two swap
  if (shown.app !== position) {
    setShown({
      app: position,
      leaving: shown.app,
      direction: position > shown.app ? "next" : "prev",
    });
  }

  useEffect(() => {
    if (shown.leaving === null) return undefined;
    const id = window.setTimeout(() => setShown((s) => ({ ...s, leaving: null })), SWIPE_MS);
    return () => window.clearTimeout(id);
  }, [shown.leaving]);

  const { app, leaving, direction } = shown;
  const { built, fresh } = useBuiltApps(app, ahead, quiet);
  const swapping = leaving !== null;
  const roleOf = (layer) => {
    if (layer === app) return swapping ? "enter" : "open";
    return layer === leaving ? "leave" : "ready";
  };
  const statusLight = isDark || LIGHT_STATUS_FACES.has(app);

  return (
    <div
      className={`pa-os ${isDark ? "is-dark" : "is-light"} ${statusLight ? "is-status-light" : ""}`}
      data-swap={swapping ? direction : undefined}
      onClick={() => onUserInteract?.()}
    >
      <div className="pa-status">
        <span>{clock}</span>
        <StatusIcons />
      </div>

      {built.map((layer) => (
        <div
          key={layer}
          className="pa-stage"
          data-role={roleOf(layer)}
          data-fresh={layer === fresh ? "" : undefined}
          aria-hidden={layer === app ? undefined : true}
        >
          <AppScreen
            position={layer}
            active={active && layer === app}
            siteSettings={siteSettings}
            canSendFromSite={canSendFromSite}
            onNotify={onNotify}
          />
        </div>
      ))}

      <div className="pa-home" aria-hidden="true">
        <span />
      </div>
    </div>
  );
}

// Re-renders only when its own props change, not on every stage update
export default memo(PhoneOS);
