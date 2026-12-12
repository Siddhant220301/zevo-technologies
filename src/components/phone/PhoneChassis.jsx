"use client";

import { useEffect, useImperativeHandle, useRef, useState } from "react";
import PhoneBackLogo from "@/components/phone/PhoneBackLogo";

// Body geometry in CSS px: a 316 x 652 slab, 46 corner radius, 32 thick
// (Pro Max proportions). The front glass and the back sit at z = +16 / -16.
const W = 316;
const H = 652;
const R = 46;
const CORNER_SEGMENTS = 8;
// Camera: the glass island stands 4.5px off the back, the lens barrels a
// further 8px; each rim is drawn as stacked slices so it has real depth
const BUMP_SLICES = [1.1, 2.2, 3.3];
const LENS_SLICES = [1.6, 3.2, 4.8, 6.4];

const normalize = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
// Studio key light from the top left, in front of the phone (CSS axes:
// x right, y down, z towards the viewer) and the half vector for the glint
const LIGHT = normalize([-0.45, -0.6, 0.66]);
const HALF = normalize([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

// The side of the phone as flat strips standing round the outline: one per
// straight edge and eight per rounded corner. phi is the outward direction,
// measured from +x towards +y. Built once.
function buildRim() {
  const rim = [];
  rim.push({ id: "right", kind: "right", cx: W, cy: H / 2, len: H - 2 * R, phi: 0 });
  rim.push({ id: "bottom", kind: "bottom", cx: W / 2, cy: H, len: W - 2 * R, phi: 90 });
  rim.push({ id: "left", kind: "left", cx: 0, cy: H / 2, len: H - 2 * R, phi: 180 });
  rim.push({ id: "top", kind: "top", cx: W / 2, cy: 0, len: W - 2 * R, phi: 270 });
  const step = 90 / CORNER_SEGMENTS;
  const half = (step * Math.PI) / 360;
  const chord = 2 * R * Math.sin(half);
  const inset = R * Math.cos(half);
  const corners = [
    { cx: W - R, cy: H - R, from: 0 },
    { cx: R, cy: H - R, from: 90 },
    { cx: R, cy: R, from: 180 },
    { cx: W - R, cy: R, from: 270 },
  ];
  corners.forEach((c, ci) => {
    for (let k = 0; k < CORNER_SEGMENTS; k++) {
      const phi = c.from + step * (k + 0.5);
      const rad = (phi * Math.PI) / 180;
      rim.push({
        id: `c${ci}-${k}`,
        kind: "corner",
        cx: Number((c.cx + inset * Math.cos(rad)).toFixed(2)),
        cy: Number((c.cy + inset * Math.sin(rad)).toFixed(2)),
        len: Number((chord + 0.9).toFixed(2)),
        phi,
      });
    }
  });
  return rim;
}

const RIM = buildRim();
const DEG = Math.PI / 180;

function rimTransform(phi) {
  return `translate(-50%, -50%) rotateZ(${phi - 90}deg) rotateX(-90deg)`;
}

/**
 * Realistic CSS-3D phone body: front glass with a polished titanium rim, a
 * continuous rounded titanium side lit live from the phone's pose, real
 * side keys, a matte glass back with a deep Pro Max style camera and the
 * Zevo wordmark. Everything is DOM, so the screen stays sharp and usable.
 */
export default function PhoneChassis({
  isDark = false,
  // auto | black | natural (Admin → Theme → Phone)
  finish = "auto",
  isTraveling = false,
  isSwitching = false,
  reducedMotion = false,
  chassisRef,
  ambientShadowRef,
  contactShadowRef,
  lightRef,
  islandContent,
  onFirstInteract,
  onPowerPress,
  hitHandlers = null,
  grabbing = false,
  children,
}) {
  const hitRef = useRef(null);
  const rimRootRef = useRef(null);
  const rimNodesRef = useRef([]);
  const sheenRef = useRef(null);
  const glareRef = useRef(null);
  const lastPoseRef = useRef({ y: NaN, p: NaN, r: NaN });
  const [hovered, setHovered] = useState(false);
  const [wakePulse, setWakePulse] = useState(false);

  useEffect(() => {
    const root = rimRootRef.current;
    rimNodesRef.current = root
      ? Array.from(root.querySelectorAll(".phone-rim-strip")).map((el) => ({ el, s: "", g: "" }))
      : [];
  }, []);

  // Called every frame by the stage with the phone's pose: shades each rim
  // strip (diffuse + a tight glint) and slides the glass sheen
  useImperativeHandle(
    lightRef,
    () => ({
      update(yaw, pitch, roll) {
        // Skip changes too small to see
        const last = lastPoseRef.current;
        if (Math.abs(yaw - last.y) + Math.abs(pitch - last.p) + Math.abs(roll - last.r) < 0.15) return;
        last.y = yaw;
        last.p = pitch;
        last.r = roll;
        const nodes = rimNodesRef.current;
        const cyw = Math.cos(yaw * DEG);
        const syw = Math.sin(yaw * DEG);
        const cxp = Math.cos(pitch * DEG);
        const sxp = Math.sin(pitch * DEG);
        const czr = Math.cos(roll * DEG);
        const szr = Math.sin(roll * DEG);
        for (let i = 0; i < nodes.length; i++) {
          const p = RIM[i].phi * DEG;
          const nx = Math.cos(p);
          const ny = Math.sin(p);
          // Same order as the CSS transform: rotateY(yaw) rotateX(pitch) rotateZ(roll)
          const x1 = nx * czr - ny * szr;
          const y1 = nx * szr + ny * czr;
          const y2 = y1 * cxp;
          const z2 = y1 * sxp;
          const x3 = x1 * cyw + z2 * syw;
          const z3 = -x1 * syw + z2 * cyw;
          if (z3 < -0.05) continue;
          const diffuse = Math.max(0, x3 * LIGHT[0] + y2 * LIGHT[1] + z3 * LIGHT[2]);
          const spec = Math.pow(Math.max(0, x3 * HALF[0] + y2 * HALF[1] + z3 * HALF[2]), 34);
          const shade = (0.66 - diffuse * 0.66).toFixed(2);
          const glint = Math.min(1, spec * 1.5).toFixed(2);
          const node = nodes[i];
          if (node.s !== shade) {
            node.el.style.setProperty("--shade", shade);
            node.s = shade;
          }
          if (node.g !== glint) {
            node.el.style.setProperty("--glint", glint);
            node.g = glint;
          }
        }
        const sheen = sheenRef.current;
        if (sheen) {
          const ny = ((((yaw + 180) % 360) + 360) % 360) - 180;
          const tx = Math.max(-170, Math.min(170, -ny * 2.6));
          const ty = Math.max(-80, Math.min(80, pitch * 2.2));
          sheen.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
        }
      },
    }),
    []
  );

  // Glass glare follows the cursor by moving one layer (compositor only; no
  // style changes on the phone's tree)
  const moveGlare = (e) => {
    const el = hitRef.current;
    const glare = glareRef.current;
    if (reducedMotion || !el || !glare) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * W - 280;
    const y = ((e.clientY - rect.top) / rect.height) * H - 280;
    glare.style.transform = `translate3d(${x.toFixed(0)}px, ${y.toFixed(0)}px, 0)`;
  };
  const resetGlare = () => {
    if (glareRef.current) glareRef.current.style.transform = "";
  };

  const handlePowerClick = (e) => {
    e.stopPropagation();
    onFirstInteract?.();
    setWakePulse(true);
    window.setTimeout(() => setWakePulse(false), 520);
    onPowerPress?.();
  };

  return (
    <div
      ref={hitRef}
      className={`phone-hit-zone interactive-zone ${hovered ? "is-hovered" : ""} ${isTraveling ? "is-traveling" : ""} ${
        grabbing ? "is-grabbing" : ""
      }`}
      data-cursor={reducedMotion ? "DEMO" : "DRAG"}
      onPointerEnter={(e) => {
        setHovered(true);
        hitHandlers?.onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        setHovered(false);
        resetGlare();
        hitHandlers?.onPointerLeave?.(e);
      }}
      onPointerMove={(e) => {
        moveGlare(e);
        hitHandlers?.onPointerMove?.(e);
      }}
      onPointerDown={(e) => {
        onFirstInteract?.();
        hitHandlers?.onPointerDown?.(e);
      }}
      onPointerUp={hitHandlers?.onPointerUp}
      onPointerCancel={hitHandlers?.onPointerCancel}
      onLostPointerCapture={hitHandlers?.onLostPointerCapture}
      onClickCapture={hitHandlers?.onClickCapture}
      onFocus={hitHandlers?.onFocus}
      onBlur={hitHandlers?.onBlur}
    >
      {/* Floor shadows that follow the phone's tilt and float height */}
      <div ref={ambientShadowRef} className="phone-shadow-ambient" aria-hidden="true" />
      <div ref={contactShadowRef} className="phone-shadow-contact" aria-hidden="true" />

      {/* Idle float: a CSS animation (runs on the compositor, pauses on hover) */}
      <div className="phone-float">
      <div
        ref={chassisRef}
        className={`phone-chassis ${
          finish === "black"
            ? "is-obsidian-titanium"
            : finish === "natural"
              ? "is-natural-titanium"
              : isDark
                ? "is-natural-titanium"
                : "is-obsidian-titanium"
        } ${
          reducedMotion ? "is-reduced" : ""
        } ${isTraveling ? "is-traveling" : ""} ${isSwitching ? "is-switching" : ""} ${wakePulse ? "is-waking" : ""}`}
      >
        {/* Titanium side: continuous rounded strips, lit from the phone's pose.
            Keys stand out of it: Action and volume on the left, the side
            button on the right; USB-C, speakers and screws at the bottom. */}
        <div ref={rimRootRef} className="phone-rim">
          {RIM.map((seg) => (
            <div
              key={seg.id}
              className={`phone-rim-strip is-${seg.kind}`}
              style={{ left: seg.cx, top: seg.cy, width: seg.len, transform: rimTransform(seg.phi) }}
            >
              {seg.kind === "left" && (
                <>
                  <span className="phone-key phone-key--action" aria-hidden="true" />
                  <span className="phone-key phone-key--vol-up" aria-hidden="true" />
                  <span className="phone-key phone-key--vol-down" aria-hidden="true" />
                </>
              )}
              {seg.kind === "right" && (
                <button
                  type="button"
                  className="phone-key phone-key--side"
                  aria-label="Switch app screen"
                  title="Wake / Switch screen"
                  onClick={handlePowerClick}
                />
              )}
              {seg.kind === "bottom" && (
                <span className="phone-port-row" aria-hidden="true">
                  <span className="phone-speaker-grille" />
                  <span className="phone-screw" />
                  <span className="phone-usbc-port" />
                  <span className="phone-screw" />
                  <span className="phone-speaker-grille" />
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Back: matte glass in the titanium frame, a deep glass camera island
            (three lens barrels, flash, LiDAR, mic) and the Zevo wordmark */}
        <div className="phone-backplate" aria-hidden="true">
          <div className="phone-camera-bump">
            {BUMP_SLICES.map((z) => (
              <span key={z} className="phone-bump-slice" style={{ transform: `translateZ(${z}px)` }} />
            ))}
            <div className="phone-camera-plateau">
              {[1, 2, 3].map((n) => (
                <span key={n} className={`phone-cam-lens phone-cam-lens--${n}`}>
                  {LENS_SLICES.map((z) => (
                    <i key={z} className="phone-lens-wall" style={{ transform: `translateZ(${z}px)` }} />
                  ))}
                  <i className="phone-lens-top" />
                </span>
              ))}
              <span className="phone-cam-flash" />
              <span className="phone-cam-lidar" />
              <span className="phone-cam-mic" />
            </div>
          </div>
          <PhoneBackLogo className="phone-back-logo" />
        </div>

        {/* Front: polished rim, black glass, the live screen */}
        <div className="phone-bezel-front">
          <div className="phone-screen-well">
            <div className="phone-speaker-slit" aria-hidden="true" />
            {islandContent}
            <div className="phone-os-viewport">{children}</div>
            {!reducedMotion && <div ref={sheenRef} className="phone-glass-sheen" aria-hidden="true" />}
            {!reducedMotion && <div ref={glareRef} className="phone-glass-glare" aria-hidden="true" />}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
