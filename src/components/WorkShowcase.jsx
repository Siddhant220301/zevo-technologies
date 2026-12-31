"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import ReelFilm from "@/components/ReelFilm";
import SectionHeader from "@/components/SectionHeader";
import { useDieStage } from "@/components/cms/DieStageContext";
import { appPosition } from "@/components/phone/phoneData";
import { everyFrame, scrollNow } from "@/lib/clock";
import { countUp } from "@/lib/countUp";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";
import { tidyLabel } from "@/lib/labels";
import { getMotionMode } from "@/lib/motion";

const pad = (n) => String(n).padStart(2, "0");
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const glide = (f) => {
  const t = clamp01((f - 0.2) / 0.6);
  return t * t * (3 - 2 * t);
};
const PIN_QUERY = "(min-height: 521px)";
const canPin = () => getMotionMode() !== "calm" && window.matchMedia(PIN_QUERY).matches;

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

// The ERP app holds two products; the project says which one it is about
const PORTALS = { "doorbeen-catering-erp": "doorbeen", "ips-erp": "ips" };

export default function WorkShowcase({
  sectionKey = "cases",
  content = {},
  layoutOptions = {},
  projects = [],
  serviceFaceBySlug = {},
  onProject,
}) {
  const { rollToFace } = useDieStage();
  const handleFace = onProject || rollToFace;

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

  const list = useMemo(() => {
    if (content.source === "custom" && Array.isArray(content.customSlugs) && content.customSlugs.length > 0) {
      return projects.filter((p) => content.customSlugs.includes(p.slug));
    }
    return projects;
  }, [projects, content.source, content.customSlugs]);

  const filmsMap = useMemo(
    () =>
      Object.fromEntries(
        list
          .filter((project) => project.reel?.video?.desktop)
          .map((project) => [project.slug, { desktop: project.reel.video.desktop }])
      ),
    [list]
  );

  const faceOf = useCallback(
    (project) => {
      if (!project) return 0;
      const firstSvc = Array.isArray(project.services) ? project.services[0] : null;
      return firstSvc && typeof serviceFaceBySlug[firstSvc] === "number" ? serviceFaceBySlug[firstSvc] : 0;
    },
    [serviceFaceBySlug]
  );

  useEffect(() => {
    const query = window.matchMedia(PIN_QUERY);
    const decide = () => setPinned(canPin());
    decide();
    query.addEventListener("change", decide);
    return () => query.removeEventListener("change", decide);
  }, []);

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

  useEffect(() => {
    const scroller = scrollerRef.current;
    const sticky = stickyRef.current;
    const view = windowRef.current;
    const track = trackRef.current;
    if (!pinned || !scroller || !sticky || !view || !track) return undefined;

    const panels = Array.from(track.children);
    const parts = panels.map((panel) => ({
      panel,
      media: panel.querySelector(".work-media"),
      still: panel.querySelector(".work-still"),
    }));
    const bar = scroller.querySelector(".work-progress span");
    const index = scroller.querySelector(".work-index");
    const last = panels.length - 1;
    let place = { top: 0, height: 1, range: 1, screen: 1, step: 0, fade: 0.62 };
    let lastY = null;
    let near = true;
    let current = -1;

    // Everything is measured here, once per page size, and only moved below:
    // each frame sets the few elements that change and asks for nothing
    const measure = () => {
      const rect = scroller.getBoundingClientRect();
      place = {
        top: rect.top + window.scrollY,
        height: rect.height,
        range: Math.max(1, rect.height - sticky.offsetHeight),
        screen: window.innerHeight,
        step: panels.length > 1 ? panels[1].offsetLeft - panels[0].offsetLeft : 0,
        fade: window.matchMedia("(max-width: 1024px)").matches ? 0.8 : 0.62,
      };
      lastY = null;
    };
    const update = () => {
      const y = scrollNow();
      if (y === lastY) return;
      lastY = y;
      const inReach = y > place.top - place.screen * 1.2 && y < place.top + place.height + place.screen * 0.2;
      if (!inReach && !near) return;
      near = inReach;
      const progress = clamp01((y - place.top) / place.range);
      const raw = progress * last;
      const seg = Math.min(Math.floor(raw), Math.max(last - 1, 0));
      const pos = last > 0 ? seg + glide(raw - seg) : 0;
      track.style.transform = `translate3d(${(-pos * place.step).toFixed(1)}px, 0, 0)`;
      if (bar) bar.style.transform = `scaleX(${progress.toFixed(4)})`;
      // As the section lets go of the screen, the project list fades: the phone
      // grows into its next place there
      const bottom = place.top + place.height - y;
      if (index) index.style.opacity = (1 - clamp01((place.screen - bottom) / 150)).toFixed(3);
      parts.forEach(({ panel, media, still }, n) => {
        const d = n - pos;
        const far = Math.min(1, Math.abs(d));
        panel.style.opacity = (1 - far * place.fade).toFixed(3);
        if (media) media.style.transform = `scale(${(1 - far * 0.05).toFixed(4)})`;
        // The picture drifts against its frame, for depth
        if (still) still.style.translate = `${(Math.max(-1, Math.min(1, d)) * -4.4).toFixed(2)}% 0`;
      });
      const now = Math.round(pos);
      if (now !== current) {
        current = now;
        activeRef.current = now;
        setActive(now);
      }
    };
    const keepStill = () => {
      if (view.scrollLeft !== 0) view.scrollLeft = 0;
    };
    const onFocus = (e) => {
      const panel = e.target instanceof Element ? e.target.closest(".work-panel") : null;
      const n = panel ? panels.indexOf(panel) : -1;
      if (n < 0 || n === current) return;
      scrollPageTo(scrollTopFor(scroller, sticky, n, last), true);
    };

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
    update();
    const stop = everyFrame(update);
    const sizes = new ResizeObserver(measure);
    sizes.observe(document.body);
    window.addEventListener("resize", measure);
    view.addEventListener("scroll", keepStill, { passive: true });
    view.addEventListener("touchstart", onTouchStart, { passive: true });
    view.addEventListener("touchend", onTouchEnd, { passive: true });
    track.addEventListener("focusin", onFocus);
    return () => {
      stop();
      sizes.disconnect();
      window.removeEventListener("resize", measure);
      view.removeEventListener("scroll", keepStill);
      view.removeEventListener("touchstart", onTouchStart);
      view.removeEventListener("touchend", onTouchEnd);
      track.removeEventListener("focusin", onFocus);
      track.style.removeProperty("transform");
      bar?.style.removeProperty("transform");
      index?.style.removeProperty("opacity");
      parts.forEach(({ panel, media, still }) => {
        panel.style.removeProperty("opacity");
        media?.style.removeProperty("transform");
        still?.style.removeProperty("translate");
      });
    };
  }, [pinned, list.length]);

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

  useEffect(() => {
    if (!seen || counted.current.has(active) || getMotionMode() === "calm") return;
    counted.current.add(active);
    const panel = trackRef.current ? trackRef.current.children[active] : null;
    if (!panel) return;
    panel.querySelectorAll(".work-fact strong").forEach((el) => countUp(el, 0.15));
  }, [active, seen]);

  // The phone opens the app of the project in front: when another project
  // comes forward, and when the phone arrives at this section
  useEffect(() => {
    if (!handleFace) return undefined;
    const openOnPhone = () => {
      const project = list[activeRef.current];
      if (!project) return;
      // The phone ignores this unless it stands at this section
      handleFace(faceOf(project), { erpPortal: PORTALS[project.slug], section: sectionKey });
    };
    if (seen) openOnPhone();
    window.addEventListener("zevo:work-sync", openOnPhone);
    return () => window.removeEventListener("zevo:work-sync", openOnPhone);
  }, [active, seen, handleFace, list, faceOf, sectionKey]);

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

  const filmErrors = useMemo(
    () =>
      Object.fromEntries(
        list.map((project) => [project.slug, () => setFailed((current) => ({ ...current, [project.slug]: true }))])
      ),
    [list]
  );

  const { attrs } = sectionLayoutProps(sectionKey, layoutOptions, "right");

  if (list.length === 0) return null;

  return (
    <section
      className="section-wrap content-grid work-section"
      {...attrs}
      // The app of the project in front, so the stage knows what comes next
      data-led-face={faceOf(list[active] || list[0])}
      data-led-apps={list.map((project) => appPosition("app", faceOf(project), PORTALS[project.slug])).join(" ")}
    >
      {/* The heading stands over the projects: the phone keeps the right side */}
      <SectionHeader content={content} className="section-header-left" fallbackTail="." />

      <div className="work-scroller" ref={scrollerRef} style={{ "--panels": list.length }}>
        <div className="work-sticky" ref={stickyRef}>
          <div className="work-window interactive-zone" ref={windowRef}>
            <div className="work-track" ref={trackRef}>
              {list.map((project, i) => {
                const reel = project.reel || null;
                const film = filmsMap[project.slug] && !failed[project.slug] ? filmsMap[project.slug] : null;
                const still = (reel && reel.poster) || (project.shot && project.shot.src);
                return (
                  <article
                    key={project.slug}
                    className={`work-panel ${i === active ? "is-front" : ""}`}
                    data-tone={project.tone}
                    aria-label={`${i + 1} of ${list.length}: ${project.name}`}
                  >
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
                    </div>

                    <div className="work-info">
                      <p className="work-status">{tidyLabel(project.status)}</p>
                      <h3 className="work-title">
                        <a href={`/work/${project.slug}`}>{project.cardTitle}</a>
                      </h3>
                      <p className="work-summary">{project.summary}</p>
                      <ul className="work-facts">
                        {(project.facts || []).map((fact) => (
                          <li key={fact.label} className="work-fact">
                            <strong>{fact.value}</strong>
                            <span>{fact.label}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="case-links">
                        <a href={`/work/${project.slug}`} className="case-link">
                          Read the case study
                        </a>
                        <a href={`/?need=${project.chip}#contact`} className="case-link case-link--out">
                          {project.tone === "product" ? "Ask for a demo" : "Start a similar project"}
                        </a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="stage-slot work-stage" aria-hidden="true" />

          <nav className="work-index interactive-zone" aria-label="Projects">
            <ol>
              {list.map((project, i) => (
                <li key={project.slug}>
                  <button
                    type="button"
                    className={`work-index-item ${i === active ? "is-on" : ""}`}
                    aria-current={i === active ? "true" : undefined}
                    aria-label={`${project.name}, ${project.kind}`}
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
                {pad(active + 1)} / {pad(list.length)}
              </span>
            </div>
          </nav>
        </div>
      </div>
    </section>
  );
}
