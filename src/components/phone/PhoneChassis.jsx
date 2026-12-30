"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import PhoneRenderer from "@/components/phone/gl/PhoneRenderer.js";
import { LOGO_LETTERS } from "@/lib/logo";

// Only browsers without WebGL 2 ever download this one
const PhoneBodyCss = dynamic(() => import("@/components/phone/PhoneBodyCss"), { ssr: false });

// How long the 3D body may take to get ready before the plain one steps in
const PATIENCE_MS = 4500;

/**
 * The phone: a live HTML screen inside a body drawn with WebGL. The canvas
 * lies over the screen and leaves an opening for it, so the metal, the glass
 * reflections and the shadow are real 3D while every app stays ordinary HTML
 * that can be read, tapped and typed into.
 *
 *   rendererRef  receives the renderer (the stage draws with it every frame)
 *   fallbackRef  receives { update(pose) } when the plain CSS body is used
 *   onBody       told once which body is showing: "gl" or "css"
 */
export default function PhoneChassis({
  isDark = false,
  // auto | black | natural (Admin → Theme → Phone)
  finish = "auto",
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
        onReady: () => {
          if (!alive) return;
          window.clearTimeout(timer);
          if (rendererRef) rendererRef.current = renderer;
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
  }, [rendererRef]);

  useEffect(() => {
    if (body !== "pending") onBody?.(body);
  }, [body, onBody]);

  const natural = finish === "natural" || (finish !== "black" && isDark);

  return (
    <div
      className={`phone-hit-zone interactive-zone ${canGrab ? "can-grab" : ""} ${grabbing ? "is-grabbing" : ""}`}
      data-body={body}
      {...(hitHandlers || {})}
    >
      <div
        ref={chassisRef}
        className={`phone-chassis ${natural ? "is-natural-titanium" : "is-obsidian-titanium"}`}
      >
        {body === "css" && <PhoneBodyCss controlRef={fallbackRef} />}

        <div className="phone-screen">
          {islandContent}
          <div className="phone-os-viewport">{children}</div>
        </div>

        {/* The side button works: it opens the next app */}
        {onSidePress && (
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
