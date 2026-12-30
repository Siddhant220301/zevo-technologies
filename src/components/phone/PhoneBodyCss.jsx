"use client";

import { useEffect, useImperativeHandle, useRef } from "react";
import PhoneBackLogo from "@/components/phone/PhoneBackLogo";
import "@/components/phone/phone-body-css.css";

// The phone's body in plain CSS 3D. Browsers without WebGL 2 get this one
// (see gl/PhoneRenderer.js for the body everyone else sees). Loaded only when
// it is needed.
const W = 316;
const H = 652;
const R = 46;
const CORNER_SEGMENTS = 8;
// Each rim is drawn as stacked slices so the camera has real depth
const BUMP_SLICES = [1.1, 2.2, 3.3];
const LENS_SLICES = [1.6, 3.2, 4.8, 6.4];
const DEG = Math.PI / 180;

const normalize = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
// Studio key light from the top left, and the half vector for its glint
const LIGHT = normalize([-0.45, -0.6, 0.66]);
const HALF = normalize([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

// The side of the phone as flat strips standing round the outline. phi is the
// outward direction, measured from +x towards +y.
function buildRim() {
  const rim = [
    { id: "right", kind: "right", cx: W, cy: H / 2, len: H - 2 * R, phi: 0 },
    { id: "bottom", kind: "bottom", cx: W / 2, cy: H, len: W - 2 * R, phi: 90 },
    { id: "left", kind: "left", cx: 0, cy: H / 2, len: H - 2 * R, phi: 180 },
    { id: "top", kind: "top", cx: W / 2, cy: 0, len: W - 2 * R, phi: 270 },
  ];
  const step = 90 / CORNER_SEGMENTS;
  const half = (step * Math.PI) / 360;
  const chord = 2 * R * Math.sin(half);
  const inset = R * Math.cos(half);
  [
    { cx: W - R, cy: H - R, from: 0 },
    { cx: R, cy: H - R, from: 90 },
    { cx: R, cy: R, from: 180 },
    { cx: W - R, cy: R, from: 270 },
  ].forEach((c, ci) => {
    for (let k = 0; k < CORNER_SEGMENTS; k++) {
      const phi = c.from + step * (k + 0.5);
      rim.push({
        id: `c${ci}-${k}`,
        kind: "corner",
        cx: Number((c.cx + inset * Math.cos(phi * DEG)).toFixed(2)),
        cy: Number((c.cy + inset * Math.sin(phi * DEG)).toFixed(2)),
        len: Number((chord + 0.9).toFixed(2)),
        phi,
      });
    }
  });
  return rim;
}

const RIM = buildRim();

export default function PhoneBodyCss({ controlRef }) {
  const rimRef = useRef(null);
  const nodesRef = useRef([]);
  const shadowRef = useRef(null);

  useEffect(() => {
    nodesRef.current = Array.from(rimRef.current?.querySelectorAll(".phone-rim-strip") || []);
  }, []);

  // Called every frame with the phone's pose: shades each strip
  useImperativeHandle(
    controlRef,
    () => ({
      update({ yaw, pitch, roll }) {
        const [cy, sy] = [Math.cos(yaw * DEG), Math.sin(yaw * DEG)];
        const [cx, sx] = [Math.cos(pitch * DEG), Math.sin(pitch * DEG)];
        const [cz, sz] = [Math.cos(roll * DEG), Math.sin(roll * DEG)];
        nodesRef.current.forEach((el, i) => {
          const nx = Math.cos(RIM[i].phi * DEG);
          const ny = Math.sin(RIM[i].phi * DEG);
          const x1 = nx * cz - ny * sz;
          const y1 = nx * sz + ny * cz;
          const y2 = y1 * cx;
          const z2 = y1 * sx;
          const x3 = x1 * cy + z2 * sy;
          const z3 = -x1 * sy + z2 * cy;
          if (z3 < -0.05) return;
          const diffuse = Math.max(0, x3 * LIGHT[0] + y2 * LIGHT[1] + z3 * LIGHT[2]);
          const glint = Math.pow(Math.max(0, x3 * HALF[0] + y2 * HALF[1] + z3 * HALF[2]), 34);
          el.style.setProperty("--shade", (0.66 - diffuse * 0.66).toFixed(2));
          el.style.setProperty("--glint", Math.min(1, glint * 1.5).toFixed(2));
        });
        if (shadowRef.current) {
          const turned = ((((yaw + 180) % 360) + 360) % 360) - 180;
          shadowRef.current.style.transform = `translate3d(${(-turned * 0.5).toFixed(1)}px, 34px, -60px) scaleX(${Math.max(0.3, Math.abs(cy)).toFixed(3)})`;
        }
      },
    }),
    []
  );

  return (
    <>
      <div ref={shadowRef} className="phone-css-shadow" aria-hidden="true" />
      <div ref={rimRef} className="phone-rim" aria-hidden="true">
        {RIM.map((seg) => (
          <div
            key={seg.id}
            className={`phone-rim-strip is-${seg.kind}`}
            style={{
              left: seg.cx,
              top: seg.cy,
              width: seg.len,
              transform: `translate(-50%, -50%) rotateZ(${seg.phi - 90}deg) rotateX(-90deg)`,
            }}
          >
            {seg.kind === "left" && (
              <>
                <span className="phone-key phone-key--action" />
                <span className="phone-key phone-key--vol-up" />
                <span className="phone-key phone-key--vol-down" />
              </>
            )}
            {seg.kind === "right" && <span className="phone-key phone-key--side" />}
            {seg.kind === "bottom" && (
              <span className="phone-port-row">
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

      <div className="phone-bezel-front" aria-hidden="true" />
    </>
  );
}
