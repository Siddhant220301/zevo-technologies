"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// One row per service page (lib/services.js), in the order of the die's faces
const capabilities = [
  {
    face: 0,
    slug: "custom-erp-software",
    code: "[01 // ERP]",
    title: "Custom ERP software",
    desc: "Stock, billing, GST invoices, staff and reports in one system made for your business.",
    cursor: "FACE 01",
  },
  {
    face: 1,
    slug: "interactive-web-experiences",
    code: "[02 // WEBSITES]",
    title: "Websites & 3D experiences",
    desc: "Fast business websites in English and Hindi, and product showcases customers can turn and explore.",
    cursor: "FACE 02",
  },
  {
    face: 2,
    slug: "whatsapp-workflow-automation",
    code: "[03 // WHATSAPP]",
    title: "WhatsApp & workflow automation",
    desc: "Order updates, reminders and daily reports that go out on WhatsApp without anyone typing them.",
    cursor: "FACE 03",
  },
  {
    face: 3,
    slug: "motion-design",
    code: "[04 // FILMS]",
    title: "Product films & motion design",
    desc: "Short films and animations that show what your product does in seconds, for your website, ads or a launch.",
    cursor: "FACE 04",
  },
  {
    face: 4,
    slug: "web-application-development",
    code: "[05 // WEB APPS]",
    title: "Web apps & SaaS",
    desc: "Portals, dashboards and complete online products, like our restaurant ordering and billing system.",
    cursor: "FACE 05",
  },
  {
    face: 5,
    slug: "mobile-app-development",
    code: "[06 // MOBILE]",
    title: "Mobile apps",
    desc: "Apps for Android and iPhone, or installable web apps that run on any phone.",
    cursor: "FACE 06",
  },
];

export default function CapabilitiesSection({ onSelectFace }) {
  const [activeFace, setActiveFace] = useState(0);
  const activeRef = useRef(0);
  const listRef = useRef(null);

  // Hover on desktop, tap on touch: the row lights up and the die turns to its face
  const handleSnap = useCallback(
    (faceIdx) => {
      activeRef.current = faceIdx;
      setActiveFace(faceIdx);
      if (onSelectFace) {
        onSelectFace(faceIdx);
      }
    },
    [onSelectFace]
  );

  // Touch screens have no hover: there the row crossing the middle of the
  // screen lights up by itself as the page scrolls, and the die follows
  useEffect(() => {
    const list = listRef.current;
    if (!list || !window.matchMedia("(hover: none), (pointer: coarse)").matches) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const face = Number(entry.target.dataset.face);
          if (Number.isInteger(face) && face !== activeRef.current) handleSnap(face);
        });
      },
      { rootMargin: "-46% 0px -46% 0px" }
    );
    list.querySelectorAll(".cap-card-row").forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [handleSnap]);

  return (
    <section className="section-wrap content-grid" id="capabilities">
      <div className="section-header-right">
        <span className="section-tag">{"// 03 — SERVICES"}</span>
        <h2 className="section-title">
          Six things we <em>build</em>.
        </h2>
        <p className="section-subtext">
          Hover or tap a service to turn the die to its face. The arrow opens the full page, with
          examples of our work.
        </p>
      </div>

      <div className="capabilities-list-grid interactive-zone" ref={listRef}>
        {capabilities.map((cap) => (
          <div
            key={cap.face}
            className={`cap-card-row tilt-card ${activeFace === cap.face ? "active-face" : ""}`}
            data-face={cap.face}
            data-cursor={cap.cursor}
            onMouseEnter={() => handleSnap(cap.face)}
            onClick={() => handleSnap(cap.face)}
          >
            <span className="cap-face-code">{cap.code}</span>
            <div className="cap-main-title">{cap.title}</div>
            <div className="cap-subtext">{cap.desc}</div>
            <a
              href={`/services/${cap.slug}`}
              className="cap-arrow-icon"
              data-cursor="DETAILS"
              onClick={(e) => e.stopPropagation()}
            >
              <span aria-hidden="true">↗</span>
              <span className="sr-only">More about {cap.title}</span>
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}
