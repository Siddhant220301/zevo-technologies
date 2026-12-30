"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronRight } from "lucide-react";
import SectionHeader from "@/components/SectionHeader";
import AppIcon from "@/components/phone/AppIcon";
import { useDieStage } from "@/components/cms/DieStageContext";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

// Resting the cursor on a row opens its app on the phone; passing over it
// on the way somewhere else does not
const HOVER_MS = 110;

export default function CapabilitiesSection({ sectionKey = "capabilities", content = {}, layoutOptions = {}, onSelectFace }) {
  const { rollToFace } = useDieStage();
  const [activeFace, setActiveFace] = useState(null);
  const activeRef = useRef(null);
  const hoverTimer = useRef(0);
  const listRef = useRef(null);

  const items = Array.isArray(content.items) ? content.items : [];
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "right");

  const openOnPhone = useCallback(
    (face, fromUser = false) => {
      activeRef.current = face;
      setActiveFace(face);
      if (onSelectFace) onSelectFace(face);
      else rollToFace?.(face, { fromUser });
    },
    [onSelectFace, rollToFace]
  );

  const onEnter = (face) => {
    window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => openOnPhone(face, true), HOVER_MS);
  };
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);

  // Large touch screens: no cursor to point with, so the row in the middle of
  // the screen opens its app on the phone beside the list
  useEffect(() => {
    const list = listRef.current;
    const besidePhone = "(min-width: 1025px) and (hover: none), (min-width: 1025px) and (pointer: coarse)";
    if (!list || !window.matchMedia(besidePhone).matches) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const face = Number(entry.target.dataset.face);
          if (Number.isInteger(face) && face !== activeRef.current) openOnPhone(face);
        });
      },
      { rootMargin: "-46% 0px -46% 0px" }
    );
    list.querySelectorAll(".cap-card-row").forEach((row) => observer.observe(row));
    return () => observer.disconnect();
  }, [openOnPhone]);

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <SectionHeader content={content} className={headerClass} fallbackTail="." />

      <div className="capabilities-list-grid panel interactive-zone" ref={listRef}>
        {items.map((cap, i) => {
          const face = cap.face ?? i;
          return (
            <a
              key={`${cap.slug}-${i}`}
              href={cap.slug.startsWith("/") ? cap.slug : `/services/${cap.slug}`}
              className={`cap-card-row ${activeFace === face ? "active-face" : ""}`}
              data-face={face}
              onPointerEnter={(e) => e.pointerType === "mouse" && onEnter(face)}
              onPointerLeave={() => window.clearTimeout(hoverTimer.current)}
              onFocus={() => openOnPhone(face)}
            >
              <AppIcon index={face} size={22} className="cap-icon" />
              <span className="cap-main-title">{cap.title}</span>
              <span className="cap-subtext">{cap.desc}</span>
              <ChevronRight className="cap-chevron" size={20} strokeWidth={2.2} aria-hidden="true" />
            </a>
          );
        })}
      </div>
    </section>
  );
}
