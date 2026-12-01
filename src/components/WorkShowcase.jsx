"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import ReelFilm from "@/components/ReelFilm";
import { gsap } from "@/lib/gsap";
import { getMotionMode } from "@/lib/motion";
import { REEL } from "@/lib/reel";
import { SERVICES } from "@/lib/services";
import { WORK } from "@/lib/work";

// "Our work": the real projects (lib/work.js), each with its product film or,
// until the film exists, a still of the product (lib/reel.js).
//
// With full motion on a screen tall enough, the section holds still while the
// page scrolls and the projects glide past sideways, one at a time, with a
// short rest on each (the layout itself is plain CSS, see globals.css section
// 28; this component only moves the row). A list of the projects (a row of
// numbers on phones) shows which one is in front and jumps to any of them, and
// on a phone a sideways swipe moves one project along. With lighter motion, on
// a short screen, or before the script runs, the same projects sit in an
// ordinary sideways swipe row.
//
// As each project comes to the front, the 3D die turns to the face of the
// service behind it (`onProject` receives the face number).

const filmOf = (slug) => REEL.find((item) => item.work === slug) || null;
// Each project's film, made once so its player keeps the same props from one
// render to the next (a new object would restart the player). The cards are
// landscape on every screen, so they play the desktop file.
const FILMS = Object.fromEntries(
  REEL.filter((item) => item.video && item.video.desktop).map((item) => [item.work, { desktop: item.video.desktop }])
);
// The die face of the main service behind a project (lib/services.js)
const faceOf = (project) => {
  const service = SERVICES.find((item) => item.slug === project.services[0]);
  return service ? service.face : 0;
};
const pad = (n) => String(n).padStart(2, "0");
const clamp01 = (v) => Math.min(1, Math.max(0, v));
// Each project rests for a moment before the next one glides in
const glide = (f) => {
  const t = clamp01((f - 0.2) / 0.6);
  return t * t * (3 - 2 * t);
};
// Must match the media query of the pinned layout in globals.css
const PIN_QUERY = "(min-height: 521px)";
const canPin = () => getMotionMode() !== "calm" && window.matchMedia(PIN_QUERY).matches;

// Page position at which project `n` is in front
const scrollTopFor = (scroller, sticky, n, last) => {
  const rect = scroller.getBoundingClientRect();
  const range = Math.max(1, rect.height - sticky.offsetHeight);
  return Math.round(rect.top + window.scrollY + (last > 0 ? (n / last) * range : 0));
};

const scrollPageTo = (top, immediate) => {
  const lenis = window.__zevoLenis;
  if (lenis) lenis.scrollTo(top, immediate ? { immediate: true } : { duration: 1.1 });
  else window.scrollTo({ top, behavior: immediate ? "instant" : "smooth" });
};

export default function WorkShowcase({ onProject }) {
  const scrollerRef = useRef(null);
  const stickyRef = useRef(null);
  const windowRef = useRef(null);
  const trackRef = useRef(null);
  const activeRef = useRef(0);
  const counted = useRef(new Set());
  const [pinned, setPinned] = useState(false);
  const [active, setActive] = useState(0);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [failed, setFailed] = useState({});

  // Pinned or swipe row: decided by the motion mode and the screen height
  useEffect(() => {
    const query = window.matchMedia(PIN_QUERY);
    const decide = () => setPinned(canPin());
    decide();
    query.addEventListener("change", decide);
    return () => query.removeEventListener("change", decide);
  }, []);

  // The screenshots start loading about a screen before the section arrives,
  // so a project never slides in empty; "seen" is when the projects are on screen
  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return undefined;
    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setNear(true);
        nearObserver.disconnect();
      },
      { rootMargin: "120% 0px" }
    );
    const seenObserver = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setSeen(true);
        seenObserver.disconnect();
      },
      { rootMargin: "0px 0px -40% 0px" }
    );
    nearObserver.observe(scroller);
    seenObserver.observe(scroller);
    return () => {
      nearObserver.disconnect();
      seenObserver.disconnect();
    };
  }, []);

  // Sideways travel, driven by the page scroll
  useEffect(() => {
    const scroller = scrollerRef.current;
    const sticky = stickyRef.current;
    const view = windowRef.current;
    const track = trackRef.current;
    if (!pinned || !scroller || !sticky || !view || !track) return undefined;

    const panels = Array.from(track.children);
    const last = panels.length - 1;
    let frame = 0;
    let step = 0;
    let current = -1;

    const measure = () => {
      step = panels.length > 1 ? panels[1].offsetLeft - panels[0].offsetLeft : 0;
    };
    const update = () => {
      frame = 0;
      const rect = scroller.getBoundingClientRect();
      const range = Math.max(1, rect.height - sticky.offsetHeight);
      const progress = clamp01(-rect.top / range);
      const raw = progress * last;
      const seg = Math.min(Math.floor(raw), Math.max(last - 1, 0));
      const pos = last > 0 ? seg + glide(raw - seg) : 0;
      track.style.transform = `translate3d(${(-pos * step).toFixed(1)}px, 0, 0)`;
      scroller.style.setProperty("--work-progress", progress.toFixed(4));
      panels.forEach((panel, n) => {
        const d = n - pos;
        panel.style.setProperty("--shift", Math.max(-1, Math.min(1, d)).toFixed(3));
        panel.style.setProperty("--dist", Math.min(1, Math.abs(d)).toFixed(3));
      });
      const now = Math.round(pos);
      if (now !== current) {
        current = now;
        activeRef.current = now;
        setActive(now);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      schedule();
    };

    // The row is moved by the page scroll only: a focused link must not
    // scroll the clipped row by itself
    const keepStill = () => {
      if (view.scrollLeft !== 0) view.scrollLeft = 0;
    };

    // Tabbing to a link in a project further along brings that project in
    const onFocus = (e) => {
      const panel = e.target instanceof Element ? e.target.closest(".work-panel") : null;
      const n = panel ? panels.indexOf(panel) : -1;
      if (n < 0 || n === current) return;
      scrollPageTo(scrollTopFor(scroller, sticky, n, last), true);
    };

    // Phones: a sideways swipe moves one project along
    let startX = 0;
    let startY = 0;
    let tracking = false;
    const onTouchStart = (e) => {
      tracking = e.touches.length === 1;
      if (!tracking) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    };
    const onTouchEnd = (e) => {
      if (!tracking) return;
      tracking = false;
      const touch = e.changedTouches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      const n = Math.max(0, Math.min(last, activeRef.current + (dx < 0 ? 1 : -1)));
      if (n !== activeRef.current) scrollPageTo(scrollTopFor(scroller, sticky, n, last), false);
    };

    measure();
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", onResize);
    view.addEventListener("scroll", keepStill, { passive: true });
    view.addEventListener("touchstart", onTouchStart, { passive: true });
    view.addEventListener("touchend", onTouchEnd, { passive: true });
    track.addEventListener("focusin", onFocus);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      view.removeEventListener("scroll", keepStill);
      view.removeEventListener("touchstart", onTouchStart);
      view.removeEventListener("touchend", onTouchEnd);
      track.removeEventListener("focusin", onFocus);
      track.style.removeProperty("transform");
      scroller.style.removeProperty("--work-progress");
      panels.forEach((panel) => {
        panel.style.removeProperty("--shift");
        panel.style.removeProperty("--dist");
      });
    };
  }, [pinned]);

  // Swipe row: the project nearest the left edge is in front
  useEffect(() => {
    const scroller = scrollerRef.current;
    const view = windowRef.current;
    const track = trackRef.current;
    if (pinned || !scroller || !view || !track) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const start = view.getBoundingClientRect().left + parseFloat(getComputedStyle(view).paddingLeft || "0");
      let best = 0;
      let bestDistance = Infinity;
      Array.from(track.children).forEach((panel, i) => {
        const distance = Math.abs(panel.getBoundingClientRect().left - start);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      const room = view.scrollWidth - view.clientWidth;
      scroller.style.setProperty("--work-progress", room > 0 ? clamp01(view.scrollLeft / room).toFixed(4) : "0");
      activeRef.current = best;
      setActive(best);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    view.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      view.removeEventListener("scroll", onScroll);
      scroller.style.removeProperty("--work-progress");
    };
  }, [pinned]);

  // A project's figures count up the first time it comes to the front
  useEffect(() => {
    if (!seen || counted.current.has(active) || getMotionMode() === "calm") return;
    counted.current.add(active);
    const panel = trackRef.current ? trackRef.current.children[active] : null;
    if (!panel) return;
    panel.querySelectorAll(".work-fact strong").forEach((el) => {
      const text = el.textContent;
      const match = /^(\D*)(\d{1,4})(\D*)$/.exec(text);
      if (!match || Number(match[2]) < 2) return;
      const [, before, digits, after] = match;
      const state = { n: 0 };
      gsap.to(state, {
        n: Number(digits),
        duration: 0.9,
        delay: 0.15,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = `${before}${Math.round(state.n)}${after}`;
        },
        onComplete: () => {
          el.textContent = text;
        },
        onInterrupt: () => {
          el.textContent = text;
        },
      });
    });
  }, [active, seen]);

  // The die turns to the face of the service behind the project in front
  useEffect(() => {
    if (seen && onProject) onProject(faceOf(WORK[active]));
  }, [active, seen, onProject]);

  // Jump to a project from the list
  const go = useCallback(
    (n) => {
      const scroller = scrollerRef.current;
      const sticky = stickyRef.current;
      const view = windowRef.current;
      const track = trackRef.current;
      if (!scroller || !sticky || !view || !track) return;
      if (pinned) {
        scrollPageTo(scrollTopFor(scroller, sticky, n, track.children.length - 1), false);
        return;
      }
      const panel = track.children[n];
      if (panel) view.scrollTo({ left: panel.offsetLeft - track.children[0].offsetLeft, behavior: "smooth" });
    },
    [pinned]
  );

  // One steady handler per project: a film that will not play gives its card
  // back to the still
  const filmErrors = useMemo(
    () =>
      Object.fromEntries(
        WORK.map((project) => [project.slug, () => setFailed((current) => ({ ...current, [project.slug]: true }))])
      ),
    []
  );

  return (
    <section className="section-wrap content-grid work-section" id="cases">
      <div className="section-header-right">
        <span className="section-tag">{"// 05 — OUR WORK"}</span>
        <h2 className="section-title">
          Real products, <em>in motion</em>.
        </h2>
        <p className="section-subtext">
          Four products we have built, from a university ERP in daily use to a hospital website.
          Keep scrolling to move through them. Each one opens into its own case study.
        </p>
      </div>

      {/* Reserved space where the 3D die sits beside the heading (desktop) */}
      <div className="stage-slot" aria-hidden="true" />

      <div className="work-scroller" ref={scrollerRef} style={{ "--panels": WORK.length }}>
        <div className="work-sticky" ref={stickyRef}>
          <div className="work-window interactive-zone" ref={windowRef}>
            <div className="work-track" ref={trackRef}>
              {WORK.map((project, i) => {
                const reel = filmOf(project.slug);
                const film = FILMS[project.slug] && !failed[project.slug] ? FILMS[project.slug] : null;
                const still = (reel && reel.poster) || (project.shot && project.shot.src);
                return (
                  <article
                    key={project.slug}
                    className={`work-panel ${i === active ? "is-front" : ""}`}
                    data-tone={project.tone}
                    aria-label={`${i + 1} of ${WORK.length}: ${project.name}`}
                  >
                    {/* The still always sits underneath (resized, and only
                        fetched as the section nears); a film plays over it
                        without a poster of its own, so no full-size picture
                        is downloaded when the page opens */}
                    <div className="work-media">
                      {still && (
                        <Image
                          className="work-still"
                          src={still}
                          alt={project.shot ? project.shot.alt : `Screenshot of ${project.name}`}
                          fill
                          loading={near ? "eager" : "lazy"}
                          sizes="(max-width: 1024px) 86vw, (max-width: 1500px) 48vw, 820px"
                        />
                      )}
                      {film && (
                        <ReelFilm
                          film={film}
                          label={`${project.name}: product film`}
                          loop
                          onError={filmErrors[project.slug]}
                        />
                      )}
                      <span className="work-media-label">
                        {film ? <i className="recording-dot" /> : <i className="work-media-dot" />}
                        {reel ? reel.kicker : `${pad(i + 1)} // ${project.industry.toUpperCase()}`}
                      </span>
                    </div>

                    <div className="work-info">
                      <span className="case-num">{project.status}</span>
                      <h3 className="work-title">
                        <a href={`/work/${project.slug}`}>{project.cardTitle}</a>
                      </h3>
                      <p className="work-summary">{project.summary}</p>
                      <ul className="work-facts">
                        {project.facts.map((fact) => (
                          <li key={fact.label} className="work-fact">
                            <strong>{fact.value}</strong>
                            <span>{fact.label}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="case-links">
                        <a href={`/work/${project.slug}`} className="case-link" data-cursor="READ">
                          Read the case study →
                        </a>
                        <a href={`/?need=${project.chip}#contact`} className="case-link case-link--out" data-cursor="START">
                          {project.tone === "product" ? "Ask for a demo →" : "Start a similar project →"}
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          {/* Desktop: where the die rests while the projects go by */}
          <div className="stage-slot work-stage" aria-hidden="true" />

          <nav className="work-index interactive-zone" aria-label="Projects">
            <ol>
              {WORK.map((project, i) => (
                <li key={project.slug}>
                  <button
                    type="button"
                    className={`work-index-item ${i === active ? "is-on" : ""}`}
                    aria-current={i === active ? "true" : undefined}
                    aria-label={`${project.name}, ${project.kind}`}
                    data-cursor="SHOW"
                    onClick={() => go(i)}
                  >
                    <span className="work-index-num" aria-hidden="true">
                      {pad(i + 1)}
                    </span>
                    <span className="work-index-name" aria-hidden="true">
                      {project.name}
                    </span>
                    <span className="work-index-kind" aria-hidden="true">
                      {project.kind}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <div className="work-index-foot" aria-hidden="true">
              <span className="work-progress">
                <span />
              </span>
              <span className="work-count">
                {pad(active + 1)} / {pad(WORK.length)}
              </span>
            </div>
          </nav>
        </div>
      </div>
    </section>
  );
}
