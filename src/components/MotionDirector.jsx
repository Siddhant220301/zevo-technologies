"use client";

import { useEffect } from "react";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { getMotionMode } from "@/lib/motion";

// Whole blocks rise into place…
const CARD_SELECTOR = [
  ".about-photo",
  ".about-cards-deck",
  ".about-creds-strip",
  ".mission-beliefs",
  ".mission-divider",
  ".mission-step",
  ".capabilities-list-grid",
  ".erp-card",
  ".erp-more-link",
  ".work-window",
  ".work-index",
  ".case-card",
  ".faq-list",
  ".svc-body",
  ".svc-grid",
  ".svc-fit-list",
  ".svc-other-list",
  ".svc-cta-band",
  ".work-shot",
  ".case-stat-grid.work-facts",
  ".contact-meta",
  ".cms-wa-capture-wrap",
  ".contact-form-col",
  ".cms-card",
  ".cms-rich-card",
  ".cms-bento-card",
  ".cms-split-panel",
  ".cms-split-media",
  ".cms-stat-tile",
  ".cms-gallery-card",
  ".cms-video-card",
  ".cms-compare-wrap",
  ".cms-tabs-shell",
  ".hero-photo-frame",
].join(", ");

// …and the rows inside a white group follow, one after another, more softly
const SOFT_SELECTOR =
  ".about-card, .about-creds-strip > li, .cap-card-row, .faq-item, .svc-grid > .svc-card, .svc-other-row";

// Screenshots that drift a little against the scroll, for depth
const DRIFT_SELECTOR = ".work-shot-frame, .case-shot, .cms-split-media-frame, .cms-gallery-frame";

// On phones the figures sit below the first screen, so they enter on scroll.
// On desktop they are part of the page's own arrival (plain CSS).
const COMPACT_HERO_SELECTOR = ".hero-metrics-deck";

// Must match the rv-line animation in globals.css
const LINE_SECONDS = 1;
const LINE_STAGGER = 0.08;

// Scroll-triggered entrances for the whole page (the hero's own arrival is
// plain CSS and needs no script at all).
//
// How this stays safe: an element waiting to enter is hidden by a CSS class,
// never by an inline style, and it enters with a CSS animation that fills
// backwards only. So once the animation is over — or if this component stops
// half-way, or never runs — the element is exactly what its own CSS says it
// is. Nothing can be left invisible. Opacity and transform animations also run
// off the main thread, so they stay smooth while the 3D stage starts up.
export default function MotionDirector() {
  useEffect(() => {
    const calm = getMotionMode() === "calm";
    const compact = window.matchMedia("(max-width: 1024px)").matches;
    const cleanups = [];
    const timers = new Set();
    const splits = new Set();
    let disposed = false;
    let observer = null;

    const later = (fn, ms) => {
      const id = window.setTimeout(() => {
        timers.delete(id);
        if (!disposed) fn();
      }, ms);
      timers.add(id);
    };

    /* ---------------- Header: compact state, scroll-spy ---------------- */
    const rail = document.querySelector(".top-rail");
    const navLinks = Array.from(document.querySelectorAll(".nav-menu a"));

    const ctx = gsap.context(() => {
      if (rail) {
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            rail.classList.toggle("is-compact", self.scroll() > 40);
          },
        });
      }

      navLinks.forEach((link) => {
        // "#about" on the home page, "/#about" on the inner pages (no section there)
        const href = link.getAttribute("href") || "";
        const hash = href.includes("#") ? href.slice(href.indexOf("#") + 1) : "";
        const target = hash ? document.getElementById(hash) : null;
        if (!target) return;
        ScrollTrigger.create({
          trigger: target,
          start: "top 55%",
          end: "bottom 55%",
          onToggle: (self) => link.classList.toggle("is-active", self.isActive),
        });
      });

      /* ---------------- Marquee leans into the scroll ---------------- */
      if (calm) return;
      const track = document.querySelector(".marquee-track");
      const drift = track && track.getAnimations ? track.getAnimations()[0] : null;
      if (drift) {
        let rate = 1;
        const settleRate = () => {
          rate += (1 - rate) * 0.06;
          drift.playbackRate = rate;
        };
        gsap.ticker.add(settleRate);
        cleanups.push(() => gsap.ticker.remove(settleRate));
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            rate = Math.min(1 + Math.abs(self.getVelocity()) / 1400, 3.5);
          },
        });
      }

      /* ---------------- Scroll-linked touches ----------------
         They use the separate `translate` property or a class, never
         `transform`, so they can never fight an entrance animation. */

      // First screen: on the way out the headline leaves a little faster than
      // the text under it
      const hero = document.querySelector(".hero-section");
      const heroLayers = [
        [document.querySelector(".hero-headline"), 42],
        [document.querySelector(".hero-subhead"), 20],
      ].filter(([el]) => el);
      if (hero && heroLayers.length) {
        ScrollTrigger.create({
          trigger: hero,
          start: "top top",
          end: "bottom top",
          onUpdate: (self) => {
            heroLayers.forEach(([el, distance]) => {
              el.style.translate = `0 ${(-self.progress * distance).toFixed(1)}px`;
            });
          },
        });
        cleanups.push(() => heroLayers.forEach(([el]) => el.style.removeProperty("translate")));
      }

      // How we work: a step is lit once it has risen past the reading line
      // (72% down the screen) and goes dark again when scrolled back below it.
      // Worked out from where the steps are, so it also holds after a reload
      // anywhere on the page.
      const steps = Array.from(document.querySelectorAll(".mission-step"));
      if (steps.length) {
        const light = () => {
          const line = window.innerHeight * 0.72;
          steps.forEach((card) => card.classList.toggle("is-lit", card.getBoundingClientRect().top < line));
        };
        ScrollTrigger.create({
          trigger: steps[0].parentElement,
          start: "top bottom",
          end: "bottom top",
          onUpdate: light,
          onRefresh: light,
        });
        light();
      }

      // ERP: the rented-software drawbacks are struck through one by one,
      // then the custom ERP's points check in (once)
      const erpDeck = document.querySelector(".erp-cards-deck");
      if (erpDeck) {
        if (erpDeck.getBoundingClientRect().top < window.innerHeight * 0.68) {
          erpDeck.classList.add("is-told");
        } else {
          ScrollTrigger.create({
            trigger: erpDeck,
            start: "top 68%",
            once: true,
            onEnter: () => erpDeck.classList.add("is-told"),
          });
        }
      }

      // Project screenshots drift a little against the scroll
      document.querySelectorAll(DRIFT_SELECTOR).forEach((frame) => {
        const img = frame.querySelector("img");
        if (!img) return;
        frame.classList.add("has-drift");
        ScrollTrigger.create({
          trigger: frame,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            img.style.translate = `0 ${((0.5 - self.progress) * 7).toFixed(2)}%`;
          },
        });
        cleanups.push(() => {
          frame.classList.remove("has-drift");
          img.style.removeProperty("translate");
        });
      });
    });

    /* ---------------- Entrances ---------------- */
    // Mark an element as waiting to enter
    const prime = (el, variant) => {
      el.classList.add("rv");
      if (variant) el.dataset.rv = variant;
    };

    // Start its entrance
    const enter = (el, delay) => {
      el.style.setProperty("--rv-delay", `${delay.toFixed(2)}s`);
      el.classList.add("rv-in");
    };

    // Hand the element back to its own CSS
    const settle = (el) => {
      el.classList.remove("rv", "rv-in");
      el.style.removeProperty("--rv-delay");
      delete el.dataset.rv;
    };

    // Split a heading into lines and slide each one up through a mask. The
    // split is undone as soon as the lines have landed, so the heading is
    // ordinary text again and re-wraps naturally when the window changes.
    const enterLines = (el, delay) => {
      let split = null;
      try {
        split = SplitText.create(el, { type: "lines", mask: "lines" });
      } catch {
        return false;
      }
      const lines = split.lines || [];
      if (!lines.length) {
        split.revert();
        return false;
      }
      splits.add(split);
      lines.forEach((line, i) => {
        prime(line, "line");
        enter(line, delay + i * LINE_STAGGER);
      });
      const total = delay + (lines.length - 1) * LINE_STAGGER + LINE_SECONDS;
      later(() => {
        splits.delete(split);
        split.revert();
      }, total * 1000 + 150);
      return true;
    };

    // A figure built around one whole number counts up as its card arrives
    // ("75%", "72", "~10 min"); words ("P&L", "Photos") are left as written
    const countUp = (card, delay) => {
      if (calm) return;
      card.querySelectorAll(".stat-count-str").forEach((el) => {
        const text = el.textContent;
        const match = /^(\D*)(\d{1,4})(\D*)$/.exec(text);
        if (!match || Number(match[2]) < 2) return;
        const [, before, digits, after] = match;
        const state = { n: 0 };
        gsap.to(state, {
          n: Number(digits),
          duration: 0.9,
          delay: delay + 0.2,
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
    };

    const reveal = (el, delay) => {
      if (el.dataset.rv === "title" && !calm && enterLines(el, delay)) {
        // The lines carry the animation; the heading itself is simply shown
        settle(el);
        return;
      }
      enter(el, delay);
      countUp(el, delay);
    };

    const failOpen = () => {
      if (observer) observer.disconnect();
      document.querySelectorAll(".rv").forEach(settle);
    };

    const onAnimationEnd = (e) => {
      const el = e.target;
      if (
        typeof e.animationName === "string" &&
        e.animationName.startsWith("rv-") &&
        el instanceof Element &&
        el.classList.contains("rv")
      ) {
        settle(el);
      }
    };

    try {
      if (!("IntersectionObserver" in window)) throw new Error("no observer");

      // Cards in a sideways swipe rail (phones) arrive together, left to right,
      // as soon as the rail itself comes into view; otherwise the cards still
      // off to the side would wait until each one is swiped in
      const railGroups = new Map();

      observer = new IntersectionObserver(
        (entries) => {
          const entering = [];
          const queued = new Set();
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const group = railGroups.get(entry.target) || [entry.target];
              group.forEach((el) => {
                if (queued.has(el) || !el.classList.contains("rv") || el.classList.contains("rv-in")) return;
                queued.add(el);
                observer.unobserve(el);
                entering.push(el === entry.target ? entry : { target: el, boundingClientRect: el.getBoundingClientRect() });
              });
            } else if (entry.boundingClientRect.bottom < 0) {
              // Already scrolled past (a reload half-way down): just show it
              observer.unobserve(entry.target);
              settle(entry.target);
            }
          });
          // Things that arrive together enter one after another, top-left first
          entering
            .sort(
              (a, b) =>
                a.boundingClientRect.top - b.boundingClientRect.top ||
                a.boundingClientRect.left - b.boundingClientRect.left
            )
            .forEach((entry, i) => reveal(entry.target, Math.min(i, 6) * 0.07));
        },
        { rootMargin: "0px 0px -7% 0px", threshold: 0.01 }
      );

      const viewportHeight = window.innerHeight;
      // Only what is still below the screen waits for its entrance. Anything
      // already visible stays visible, so nothing ever blinks out.
      const watch = (el, variant) => {
        const animSection = el.closest("[data-anim]");
        if (animSection?.getAttribute("data-anim") === "none") return;
        if (el.getBoundingClientRect().top < viewportHeight) return;
        prime(el, variant);
        observer.observe(el);
      };

      document.querySelectorAll(".section-wrap").forEach((section) => {
        const tag = section.querySelector(".section-tag");
        const title = section.querySelector(".section-title");
        const sub = section.querySelector(".section-subtext");
        if (tag) watch(tag, "tag");
        // A title that holds a control rises as one block instead of line by line
        if (title) watch(title, title.querySelector("button") ? "block" : "title");
        if (sub) watch(sub, "soft");
      });

      document.querySelectorAll(CARD_SELECTOR).forEach((el) => watch(el));
      document.querySelectorAll(SOFT_SELECTOR).forEach((el) => watch(el, "soft"));
      if (compact) document.querySelectorAll(COMPACT_HERO_SELECTOR).forEach((el) => watch(el));

      document.querySelectorAll(".cases-row-deck").forEach((deck) => {
        if (deck.scrollWidth <= deck.clientWidth + 4) return; // not a sideways rail on this screen
        const cards = Array.from(deck.children).filter((el) => el.classList.contains("rv"));
        cards.forEach((card) => {
          card.dataset.rv = "side";
          railGroups.set(card, cards);
        });
      });

      document.addEventListener("animationend", onAnimationEnd);
      cleanups.push(() => document.removeEventListener("animationend", onAnimationEnd));
    } catch {
      failOpen();
    }

    return () => {
      disposed = true;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      splits.forEach((split) => split.revert());
      splits.clear();
      failOpen();
      cleanups.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  return null;
}
