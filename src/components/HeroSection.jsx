"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
export default function HeroSection() {
  const m1Ref = useRef(null);
  const m3Ref = useRef(null);
  const deckRef = useRef(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const trigger = ScrollTrigger.create({
      trigger: deckRef.current,
      start: "top 92%",
      once: true,
      onEnter: () => {
        if (m1Ref.current) {
          gsap.fromTo(
            m1Ref.current,
            { innerText: 1 },
            { innerText: 2, duration: 0.8, snap: { innerText: 1 }, ease: "power2.out" }
          );
        }
        if (m3Ref.current) {
          gsap.fromTo(
            m3Ref.current,
            { innerText: 0 },
            { innerText: 100, duration: 1.4, snap: { innerText: 1 }, ease: "power2.out" }
          );
        }
      },
    });

    return () => {
      trigger.kill();
    };
  }, []);

  return (
    <section className="hero-section content-grid" id="hero">
      <div className="hero-status-pill interactive-zone">
        <span className="live-dot" />
        <span>CUSTOM SOFTWARE STUDIO // NOW TAKING NEW PROJECTS</span>
      </div>

      {/* Phones only: reserved space where the 3D die sits above the headline */}
      <div className="stage-slot stage-slot--hero" aria-hidden="true" />

      {/* Each line is its own block so it can rise in on its own with plain CSS */}
      <h1 className="hero-headline">
        <span className="hl-line">Custom software</span>{" "}
        <span className="hl-line">
          <span className="serif-em">that fits</span>
        </span>{" "}
        <span className="hl-line">the way you work.</span>
      </h1>

      <p className="hero-subhead">
        We design and build ERP systems, web apps and websites for growing businesses, like the
        university ERP that IPS Business School uses every day.
      </p>

      <div className="hero-lower-deck">
        <div className="hero-manifesto-card interactive-zone tilt-card">
          <p style={{ fontSize: "0.95rem", color: "var(--ink-secondary)", lineHeight: "1.65" }}>
            Tell us what slows your business down. We will show you what to build first, what it
            costs and when it goes live.
          </p>
          <div className="hero-cta-cluster">
            <a href="#contact" className="btn-action-primary" data-cursor="START">
              <span>START A PROJECT</span>
              <span>→</span>
            </a>
            <a href="#cases" className="btn-action-secondary" data-cursor="WORK">
              <span>SEE OUR WORK</span>
            </a>
          </div>
        </div>

        <div className="hero-metrics-deck interactive-zone" ref={deckRef}>
          <div className="metric-item tilt-card">
            <div className="val">
              <span id="mCount1" ref={m1Ref}>
                2
              </span>
              <span>Wks</span>
            </div>
            <span className="lbl">To your first working version</span>
          </div>
          <div className="metric-item tilt-card">
            <div className="val">
              <span id="mCount2">4–6</span>
              <span>Wks</span>
            </div>
            <span className="lbl">To go live, for most projects</span>
          </div>
          <div className="metric-item tilt-card">
            <div className="val">
              <span id="mCount3" ref={m3Ref}>
                100
              </span>
              <span>%</span>
            </div>
            <span className="lbl">Your code and your data</span>
          </div>
          <div className="metric-item tilt-card">
            <div className="val">
              ₹<span id="mCount4">0</span>
              <span />
            </div>
            <span className="lbl">Per-user or monthly fees</span>
          </div>
        </div>
      </div>
    </section>
  );
}
