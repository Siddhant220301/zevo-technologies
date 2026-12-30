"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import { gsap } from "@/lib/gsap";
import { getMotionMode } from "@/lib/motion";
import { tidyLabel } from "@/lib/labels";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

// "2 Wks" reads better written out
const unit = (suffix) => (/^wks?$/i.test(String(suffix || "").trim()) ? "weeks" : suffix);

export default function HeroSection({ sectionKey = "hero", content = {}, layoutOptions = {} }) {
  const deckRef = useRef(null);
  const metrics = Array.isArray(content.metrics) ? content.metrics : [];

  // Figures marked "count up" in the admin run to their value as they appear
  useEffect(() => {
    const deck = deckRef.current;
    if (!deck || getMotionMode() === "calm" || !("IntersectionObserver" in window)) return undefined;
    const tweens = [];
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        deck.querySelectorAll("[data-count-to]").forEach((el) => {
          const text = el.textContent;
          const state = { n: Number(el.dataset.countFrom) || 0 };
          tweens.push(
            gsap.to(state, {
              n: Number(el.dataset.countTo),
              duration: 1.1,
              ease: "power2.out",
              onUpdate: () => {
                el.textContent = String(Math.round(state.n));
              },
              onComplete: () => {
                el.textContent = text;
              },
            })
          );
        });
      },
      { threshold: 0.4 }
    );
    observer.observe(deck);
    return () => {
      observer.disconnect();
      tweens.forEach((t) => t.progress(1).kill());
    };
  }, []);

  const { attrs } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const headline = (Array.isArray(content.headlineLines) ? content.headlineLines : [])
    .map((line) => line.text)
    .join(" ")
    .split(/\s+/)
    .filter(Boolean);
  const heroImage = content.heroImage?.src ? content.heroImage : null;
  const { primaryCta, secondaryCta } = content;

  return (
    <section className="hero-section content-grid" {...attrs}>
      <div className="hero-copy interactive-zone">
        {content.statusPillText && (
          <p className="hero-status">
            <span className="live-dot" aria-hidden="true" />
            {tidyLabel(content.statusPillText)}
          </p>
        )}

        <h1 className="hero-headline" aria-label={headline.join(" ")}>
          {headline.map((word, i) => (
            <span key={`${word}-${i}`} aria-hidden="true">
              <span className="hl-word" style={{ "--i": i }}>
                {word}
              </span>{" "}
            </span>
          ))}
        </h1>

        {content.subheadline && <p className="hero-subhead">{content.subheadline}</p>}

        {(primaryCta || secondaryCta) && (
          <div className="hero-cta-cluster">
            {primaryCta && (
              <a href={primaryCta.href} className="btn-action-primary">
                {tidyLabel(primaryCta.label)}
              </a>
            )}
            {secondaryCta && (
              <a href={secondaryCta.href} className="btn-action-secondary">
                {tidyLabel(secondaryCta.label)}
              </a>
            )}
          </div>
        )}
        {content.manifestoText && <p className="hero-note">{content.manifestoText}</p>}
        {heroImage && (
          <figure className="hero-photo-frame">
            <Image src={heroImage.src} alt={heroImage.alt || ""} fill priority sizes="(max-width: 1024px) 100vw, 720px" />
          </figure>
        )}
      </div>

      {/* Phones and tablets: the live phone stands here, right under the buttons */}
      <div className="stage-slot stage-slot--hero" />

      {metrics.length > 0 && (
        <dl className="hero-metrics-deck interactive-zone" ref={deckRef}>
          {metrics.map((m, i) => (
            <div key={`${m.label}-${i}`} className="metric-item">
              <dt>{tidyLabel(m.label)}</dt>
              <dd>
                {m.prefix || null}
                {m.animateCount && Number.isFinite(Number(m.animateTo ?? m.value)) ? (
                  <span data-count-from={m.animateFrom ?? 0} data-count-to={m.animateTo ?? m.value}>
                    {m.value}
                  </span>
                ) : (
                  m.value
                )}
                {m.suffix ? <span className={/^[a-z]/i.test(m.suffix) ? "metric-unit" : undefined}>{unit(m.suffix)}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
