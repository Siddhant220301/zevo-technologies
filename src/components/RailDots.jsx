"use client";

import { useEffect, useRef, useState } from "react";

// Phones: under a sideways swipe rail of cards, dots and a "02 / 04" counter
// show which card is in view, and tapping a dot brings that card in. On wider
// screens the cards sit in a grid and this is hidden (see .rail-dots in CSS).
// `selector` finds the rail; `labels` name the cards, in order.
export default function RailDots({ selector, labels }) {
  const [active, setActive] = useState(0);
  const railRef = useRef(null);

  useEffect(() => {
    const rail = document.querySelector(selector);
    if (!rail) return undefined;
    railRef.current = rail;
    let frame = 0;

    // The card whose left edge is nearest the rail's left edge is the one in view
    const update = () => {
      frame = 0;
      const start = rail.getBoundingClientRect().left;
      let best = 0;
      let bestDistance = Infinity;
      Array.from(rail.children).forEach((card, i) => {
        const distance = Math.abs(card.getBoundingClientRect().left - start);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    rail.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      rail.removeEventListener("scroll", onScroll);
    };
  }, [selector]);

  const show = (i) => {
    const rail = railRef.current;
    const card = rail ? rail.children[i] : null;
    if (!rail || !card) return;
    rail.scrollTo({ left: card.offsetLeft - rail.firstElementChild.offsetLeft, behavior: "smooth" });
  };

  return (
    <div className="rail-dots">
      {labels.map((label, i) => (
        <button
          key={label}
          type="button"
          className={`rail-dot ${i === active ? "is-on" : ""}`}
          aria-label={`Show ${label}`}
          aria-current={i === active ? "true" : undefined}
          onClick={() => show(i)}
        />
      ))}
      <span className="rail-count" aria-hidden="true">
        {String(active + 1).padStart(2, "0")} / {String(labels.length).padStart(2, "0")}
      </span>
    </div>
  );
}
