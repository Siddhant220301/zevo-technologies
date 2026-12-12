"use client";

import { useEffect, useRef } from "react";

const CTA_SELECTOR =
  ".btn-action-primary, .btn-action-secondary, .whatsapp-quick-btn, .work-index, .zevo-lead-pill, .zevo-phone-dock";

const overlaps = (a, b) =>
  a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

export default function SectorReadout({ activeSector, defaultSector = "01 // CUSTOM ERP" }) {
  const badgeRef = useRef(null);

  useEffect(() => {
    let frame = 0;

    const check = () => {
      frame = 0;
      const badge = badgeRef.current;
      if (!badge) return;
      const rect = badge.getBoundingClientRect();
      if (rect.width === 0) return;
      const footer = document.querySelector("footer");
      const covers =
        (footer && overlaps(rect, footer.getBoundingClientRect())) ||
        Array.from(document.querySelectorAll(CTA_SELECTOR))
          .map((el) => el.getBoundingClientRect())
          .some((r) => r.bottom > 0 && r.top < window.innerHeight && overlaps(rect, r));
      badge.classList.toggle("is-tucked", covers);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className="dice-telemetry-badge" id="diceReadout" ref={badgeRef}>
      LIVE SCREEN: <strong>[{activeSector || defaultSector}]</strong> — TAP PHONE APPS
    </div>
  );
}
