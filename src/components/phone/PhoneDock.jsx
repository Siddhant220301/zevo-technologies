"use client";

import AppIcon from "@/components/phone/AppIcon";
import { ENQUIRY_INDEX, PHONE_APPS } from "@/components/phone/phoneData";

/**
 * The row of app icons under the phone: one tap opens an app on its screen.
 *   active  index of the open app (ENQUIRY_INDEX for the enquiry form)
 *   labels  names set in Admin → Theme → Phone (empty = the built-in names)
 */
export default function PhoneDock({ active, labels = [], onApp, onEnquiry }) {
  const items = PHONE_APPS.map((app) => ({
    index: app.face,
    name: labels[app.face] || app.name,
    open: () => onApp?.(app.face),
  }));
  items.push({ index: ENQUIRY_INDEX, name: "Enquiry", open: () => onEnquiry?.() });

  return (
    <div className="phone-dock" role="toolbar" aria-label="Apps on the phone">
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
    </div>
  );
}
