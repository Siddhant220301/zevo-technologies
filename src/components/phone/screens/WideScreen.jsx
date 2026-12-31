"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import "@/components/phone/phone-apps.css";
import "@/components/phone/screens/wide-screens.css";
import EnquiryApp from "@/components/phone/apps/EnquiryApp";
import { StatusIcons, useClock } from "@/components/phone/PhoneOS";
import { ENQUIRY_INDEX, appPosition, screenAt } from "@/components/phone/phoneData";
import {
  DoorbeenWide,
  FieldWide,
  FilmsWide,
  HospitalWide,
  IpsWide,
  RestaurantWide,
  WhatsAppWide,
} from "@/components/phone/screens/wideApps";
import { useBuiltApps } from "@/components/phone/useBuiltApps";

const APPS = [IpsWide, HospitalWide, WhatsAppWide, FilmsWide, RestaurantWide, FieldWide];

const WideApp = memo(function WideApp({ position, device, active, siteSettings, canSendFromSite, onNotify }) {
  if (position === ENQUIRY_INDEX) {
    return (
      <div className="dx-enquiry">
        <EnquiryApp siteSettings={siteSettings} canSendFromSite={canSendFromSite} onNotify={onNotify} />
      </div>
    );
  }
  const { face, erpPortal } = screenAt(position);
  const App = erpPortal === "doorbeen" ? DoorbeenWide : APPS[face] || IpsWide;
  return <App device={device} active={active} onNotify={onNotify} />;
});

/**
 * The screen of the tablet or the laptop. It shows the same product as the
 * phone (same data, same behaviour, see apps/) in the layout that device gets.
 * The styles build on the phone's: colours and controls are .pa-*, the wide
 * layouts are .dx-* (wide-screens.css).
 *
 * ahead and quiet: the apps to build before they are needed (useBuiltApps.js)
 */
function WideScreen({
  device,
  faceIndex = 0,
  erpPortal = "ips",
  screen = "app",
  isDark = false,
  active = true,
  ahead,
  quiet,
  toast = null,
  siteSettings = null,
  canSendFromSite = false,
  onUserInteract,
  onNotify,
}) {
  const clock = useClock(active && device === "tablet");
  const position = appPosition(screen, faceIndex, erpPortal);
  const { built, fresh } = useBuiltApps(position, ahead, quiet);
  // Apps with a dark top get a white status bar, as on the phone
  const lightStatus = isDark || position === 3;

  return (
    <div
      className={`pa-os dx ${isDark ? "is-dark" : "is-light"} ${lightStatus ? "is-status-light" : ""}`}
      data-device={device}
      onClick={() => onUserInteract?.()}
    >
      {device === "tablet" && (
        <div className="pa-status dx-status">
          <span>{clock}</span>
          <StatusIcons />
        </div>
      )}

      {built.map((app) => (
        <div
          key={app}
          className="dx-app"
          data-on={app === position ? "" : undefined}
          data-fresh={app === fresh ? "" : undefined}
        >
          <WideApp
            position={app}
            device={device}
            active={active && app === position}
            siteSettings={siteSettings}
            canSendFromSite={canSendFromSite}
            onNotify={onNotify}
          />
        </div>
      ))}

      {device === "tablet" && (
        <div className="pa-home" aria-hidden="true">
          <span />
        </div>
      )}

      <div className="dx-toast" data-on={toast ? "" : undefined} aria-live="polite">
        {toast && (
          <>
            <i aria-hidden="true">
              <Check size={10} strokeWidth={3.2} />
            </i>
            {toast}
          </>
        )}
      </div>
    </div>
  );
}

export default memo(WideScreen);
