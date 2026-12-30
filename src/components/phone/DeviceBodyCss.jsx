"use client";

import { LAPTOP_STANCE } from "@/components/phone/devices.js";
import "@/components/phone/phone-body-css.css";

// Tablet and laptop in plain CSS 3D, for browsers without WebGL 2 (everyone
// else sees gl/deviceKits.js). Simple slabs in the same places and sizes.
export default function DeviceBodyCss({ device }) {
  if (device === "tablet") return <div className="device-css device-css--tablet" aria-hidden="true" />;
  const { DECK_Y, HINGE_Y, HINGE_Z, OPEN } = LAPTOP_STANCE;
  return (
    <>
      <div
        className="device-css device-css--base"
        style={{ transform: `translate3d(0, ${DECK_Y}px, 0) rotateX(-90deg) scaleY(-1)` }}
        aria-hidden="true"
      />
      <div
        className="device-css device-css--lid"
        style={{
          transform: `translate3d(0, ${HINGE_Y}px, ${HINGE_Z}px) rotateX(${OPEN - 90}deg) translate3d(0, -192px, -0.6px)`,
        }}
        aria-hidden="true"
      />
    </>
  );
}
