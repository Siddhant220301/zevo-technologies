"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDieStage } from "@/components/cms/DieStageContext";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

export default function CapabilitiesSection({
  sectionKey = "capabilities",
  content = {},
  layoutOptions = {},
  onSelectFace,
}) {
  const { rollToFace } = useDieStage();
  const [activeFace, setActiveFace] = useState(0);
  const activeRef = useRef(0);
  const listRef = useRef(null);

  const items = Array.isArray(content.items) ? content.items : [];
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "right");

  const handleSnap = useCallback(
    (faceIdx, fromUser = false) => {
      activeRef.current = faceIdx;
      setActiveFace(faceIdx);
      if (onSelectFace) {
        onSelectFace(faceIdx);
      } else if (rollToFace) {
        rollToFace(faceIdx, { fromUser, forceNotify: fromUser });
      }
    },
    [onSelectFace, rollToFace]
  );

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
    <section
      className="section-wrap content-grid"
      {...attrs}
    >
      <div className={headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead}{" "}
          {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || "."}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="capabilities-list-grid interactive-zone" ref={listRef}>
        {items.map((cap, i) => (
          <div
            key={`${cap.slug}-${i}`}
            className={`cap-card-row tilt-card ${activeFace === cap.face ? "active-face" : ""}`}
            data-face={cap.face}
            data-cursor={cap.cursor && !String(cap.cursor).startsWith("FACE") ? cap.cursor : `APP 0${(cap.face ?? i) + 1}`}
            onMouseEnter={() => handleSnap(cap.face ?? 0, false)}
            onClick={() => handleSnap(cap.face ?? 0, true)}
          >
            <span className="cap-face-code">{cap.code}</span>
            <div className="cap-main-title">{cap.title}</div>
            <div className="cap-subtext">{cap.desc}</div>
            <a
              href={cap.slug.startsWith("/") ? cap.slug : `/services/${cap.slug}`}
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
