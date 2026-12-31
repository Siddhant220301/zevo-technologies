"use client";

import { useEffect, useState } from "react";
import { everyFrame, scrollNow } from "@/lib/clock";

// Thumb-zone call-to-action for phones and tablets. It appears once the hero
// buttons have scrolled away and steps aside when the element with id
// `untilId` arrives (the enquiry form on the home page). `href` is an in-page
// anchor on the home page and a link back to the form on the inner pages
// (a plain link, see SectionLink.jsx).
export default function MobileActionBar({ href = "#contact", untilId = "contact" }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.querySelector(".hero-cta-cluster");
    const end = document.getElementById(untilId);
    if (!hero || !end) return undefined;

    // Compared with the scroll position rather than observed: a jump from the
    // menu skips straight past the hero, which an intersection observer never
    // reports. The two places are measured only when the page changes size.
    let from = 0;
    let to = 0;
    let last = null;
    const measure = () => {
      from = hero.getBoundingClientRect().bottom + window.scrollY;
      to = end.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.9;
      last = null;
    };
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    measure();
    const stop = everyFrame(() => {
      const y = scrollNow();
      if (y === last) return;
      last = y;
      setVisible(y > from && y < to);
    });
    return () => {
      stop();
      sizes.disconnect();
    };
  }, [untilId]);

  return (
    <div className={`mobile-action-bar ${visible ? "is-visible" : ""}`} aria-hidden={!visible}>
      <a href={href} className="btn-action-primary" tabIndex={visible ? 0 : -1}>
        Start a project
      </a>
    </div>
  );
}
