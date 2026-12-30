"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import PhoneRenderer from "@/components/phone/gl/PhoneRenderer.js";
import { LAPTOP_STANCE, laptopScreenTransform } from "@/components/phone/devices.js";
import { LOGO_LETTERS } from "@/lib/logo";

// Only browsers without WebGL 2 ever download these
const PhoneBodyCss = dynamic(() => import("@/components/phone/PhoneBodyCss"), { ssr: false });
const DeviceBodyCss = dynamic(() => import("@/components/phone/DeviceBodyCss"), { ssr: false });

const ONLY_PHONE = ["phone"];

// How long the 3D body may take to get ready before the plain one steps in
const PATIENCE_MS = 4500;

/**
 * The device on show: a live HTML screen inside a body drawn with WebGL. The canvas
 * lies over the screen and leaves an opening for it, so the metal, the glass
 * reflections and the shadow are real 3D while every app stays ordinary HTML
 * that can be read, tapped and typed into.
 *
 *   rendererRef  receives the renderer (the stage draws with it every frame)
 *   fallbackRef  receives { update(pose) } when the plain CSS body is used
 *   onBody       told once which body is showing: "gl" or "css"
 *   devices      the ones that may be shown (devices.js); device is the one on
 *                show now. children is the phone's screen; tablet and laptop
 *                are the screens of the other two.
 */
export default function PhoneChassis({
  isDark = false,
  // auto | black | natural (Admin → Theme → Phone)
  finish = "auto",
  devices = ONLY_PHONE,
  device = "phone",
  tablet = null,
  laptop = null,
  hitRef,
  laptopRef,
  chassisRef,
  rendererRef,
  fallbackRef,
  onBody,
  islandContent,
  onSidePress,
  hitHandlers = null,
  canGrab = false,
  grabbing = false,
  children,
}) {
  const canvasRef = useRef(null);
  const [body, setBody] = useState("pending");
  // The first device is drawn as soon as it can be; the others follow
  const [first] = useState(device);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    let renderer = null;
    let alive = true;
    const usePlainBody = () => {
      if (!alive) return;
      if (rendererRef) rendererRef.current = null;
      setBody("css");
    };
    const timer = window.setTimeout(usePlainBody, PATIENCE_MS);
    try {
      renderer = new PhoneRenderer(canvas, {
        letters: LOGO_LETTERS,
        first,
        onReady: (self) => {
          if (!alive) return;
          window.clearTimeout(timer);
          if (rendererRef) rendererRef.current = self;
          setBody("gl");
        },
        onLost: usePlainBody,
        onFail: usePlainBody,
      });
    } catch {
      window.clearTimeout(timer);
      queueMicrotask(usePlainBody);
    }
    return () => {
      alive = false;
      window.clearTimeout(timer);
      if (rendererRef) rendererRef.current = null;
      renderer?.dispose();
    };
  }, [rendererRef, first]);

  useEffect(() => {
    if (body !== "pending") onBody?.(body);
  }, [body, onBody]);

  useEffect(() => {
    if (body !== "gl" || !rendererRef) return undefined;
    const id = window.setTimeout(() => devices.forEach((name) => rendererRef.current?.prepare(name)), 700);
    return () => window.clearTimeout(id);
  }, [body, devices, rendererRef]);

  const natural = finish === "natural" || (finish !== "black" && isDark);

  return (
    <div
      ref={hitRef}
      className={`phone-hit-zone interactive-zone ${canGrab ? "can-grab" : ""} ${grabbing ? "is-grabbing" : ""}`}
      data-body={body}
      data-device={device}
      {...(hitHandlers || {})}
    >
      <div
        ref={chassisRef}
        className={`phone-chassis ${natural ? "is-natural-titanium" : "is-obsidian-titanium"}`}
      >
        {body === "css" && device === "phone" && <PhoneBodyCss controlRef={fallbackRef} />}
        {body === "css" && device !== "phone" && <DeviceBodyCss device={device} />}

        {devices.includes("phone") && (
          <div className="phone-screen">
            {islandContent}
            <div className="phone-os-viewport">{children}</div>
          </div>
        )}
        {tablet && <div className="device-screen device-screen--tablet">{tablet}</div>}
        {laptop && (
          <div
            ref={laptopRef}
            className="device-screen device-screen--laptop"
            style={{ transform: laptopScreenTransform(LAPTOP_STANCE.OPEN) }}
          >
            {laptop}
          </div>
        )}

        {/* The side button works: it opens the next app */}
        {onSidePress && device === "phone" && (
          <button
            type="button"
            className="phone-side-key"
            aria-label="Next app"
            onClick={(e) => {
              e.stopPropagation();
              onSidePress();
            }}
          />
        )}
      </div>
      <canvas ref={canvasRef} className="phone-gl" aria-hidden="true" />
    </div>
  );
}
