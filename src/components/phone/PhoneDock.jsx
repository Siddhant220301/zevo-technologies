"use client";

import { Laptop, Smartphone, Tablet } from "lucide-react";
import AppIcon from "@/components/phone/AppIcon";
import { DEVICES } from "@/components/phone/devices.js";
import { ENQUIRY_INDEX, PHONE_APPS } from "@/components/phone/phoneData";

const GLYPHS = { phone: Smartphone, tablet: Tablet, laptop: Laptop };

/**
 * The row of app icons under the phone: one tap opens an app on its screen.
 *   active  index of the open app (ENQUIRY_INDEX for the enquiry form)
 *   onEnquiry  leave out where no device can hold the form
 *   labels  names set in Admin → Theme → Phone (empty = the built-in names)
 *   devices the devices to choose from; with more than one, a small button for
 *           each stands beside the apps (device = the one on show)
 */
export default function PhoneDock({ active, labels = [], onApp, onEnquiry, devices = [], device, onDevice }) {
  const items = PHONE_APPS.map((app) => ({
    index: app.face,
    name: labels[app.face] || app.name,
    open: () => onApp?.(app.face),
  }));
  if (onEnquiry) items.push({ index: ENQUIRY_INDEX, name: "Enquiry", open: onEnquiry });

  return (
    <div className={`phone-dock ${devices.length > 1 ? "has-devices" : ""}`} role="toolbar" aria-label={devices.length > 1 ? "Apps and devices" : "Apps on the phone"}>
      {items.map(({ index, name, open }) => (
        <button
          key={index}
          type="button"
          className="phone-dock-app"
          aria-label={name}
          aria-pressed={active === index}
          onClick={open}
        >
          <AppIcon index={index} />
          <span className="phone-dock-name" aria-hidden="true">
            {name}
          </span>
        </button>
      ))}

      {devices.length > 1 && (
        <span className="phone-dock-devices">
          {DEVICES.filter((d) => devices.includes(d.id)).map(({ id, name }) => {
            const Glyph = GLYPHS[id];
            return (
              <button
                key={id}
                type="button"
                className="phone-dock-device"
                aria-label={`Show on a ${name.toLowerCase()}`}
                aria-pressed={device === id}
                onClick={() => onDevice?.(id)}
              >
                <Glyph size={17} strokeWidth={1.9} />
                <span className="phone-dock-name" aria-hidden="true">
                  {name}
                </span>
              </button>
            );
          })}
        </span>
      )}
    </div>
  );
}
