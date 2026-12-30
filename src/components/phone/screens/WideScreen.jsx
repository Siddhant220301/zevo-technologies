"use client";

import { memo } from "react";
import { Check } from "lucide-react";
import "@/components/phone/phone-apps.css";
import "@/components/phone/screens/wide-screens.css";
import EnquiryApp from "@/components/phone/apps/EnquiryApp";
import { StatusIcons, useClock } from "@/components/phone/PhoneOS";
import { appPosition } from "@/components/phone/phoneData";
import {
  DoorbeenWide,
  FieldWide,
  FilmsWide,
  HospitalWide,
  IpsWide,
  RestaurantWide,
  WhatsAppWide,
} from "@/components/phone/screens/wideApps";

const APPS = [IpsWide, HospitalWide, WhatsAppWide, FilmsWide, RestaurantWide, FieldWide];

/**
 * The screen of the tablet or the laptop. It shows the same product as the
 * phone (same data, same behaviour, see apps/) in the layout that device gets.
 * The styles build on the phone's: colours and controls are .pa-*, the wide
 * layouts are .dx-* (wide-screens.css).
 */
function WideScreen({
  device,
  faceIndex = 0,
  erpPortal = "ips",
  screen = "app",
  isDark = false,
  active = true,
  toast = null,
  siteSettings = null,
  canSendFromSite = false,
  onUserInteract,
  onNotify,
}) {
  const clock = useClock(active && device === "tablet");
  const position = appPosition(screen, faceIndex, erpPortal);
  const enquiry = screen === "enquiry";
  const App = faceIndex === 0 && erpPortal === "doorbeen" ? DoorbeenWide : APPS[faceIndex] || IpsWide;
  // Apps with a dark top get a white status bar, as on the phone
  const lightStatus = isDark || (!enquiry && faceIndex === 3);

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

      <div className="dx-app" key={position}>
        {enquiry ? (
          <div className="dx-enquiry">
            <EnquiryApp siteSettings={siteSettings} canSendFromSite={canSendFromSite} onNotify={onNotify} />
          </div>
        ) : (
          <App device={device} active={active} onNotify={onNotify} />
        )}
      </div>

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
