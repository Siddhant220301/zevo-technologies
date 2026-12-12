"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

export default function HeroSection({
  sectionKey = "hero",
  content = {},
  layoutOptions = {},
}) {
  const m1Ref = useRef(null);
  const m3Ref = useRef(null);
  const deckRef = useRef(null);

  const metrics = Array.isArray(content.metrics) ? content.metrics : [];
  const firstAnimatedMetric = metrics.find((m, i) => i === 0 && m.animateCount);
  const thirdAnimatedMetric = metrics.find((m, i) => i === 2 && m.animateCount);

  useEffect(() => {
    if (typeof window === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    const trigger = ScrollTrigger.create({
      trigger: deckRef.current,
      start: "top 92%",
      once: true,
      onEnter: () => {
        if (m1Ref.current && firstAnimatedMetric) {
          gsap.fromTo(
            m1Ref.current,
            { innerText: firstAnimatedMetric.animateFrom ?? 1 },
            {
              innerText: firstAnimatedMetric.animateTo ?? (Number(firstAnimatedMetric.value) || 2),
              duration: 0.8,
              snap: { innerText: 1 },
              ease: "power2.out",
            }
          );
        }
        if (m3Ref.current && thirdAnimatedMetric) {
          gsap.fromTo(
            m3Ref.current,
            { innerText: thirdAnimatedMetric.animateFrom ?? 0 },
            {
              innerText: thirdAnimatedMetric.animateTo ?? (Number(thirdAnimatedMetric.value) || 100),
              duration: 1.4,
              snap: { innerText: 1 },
              ease: "power2.out",
            }
          );
        }
      },
    });

    return () => {
      trigger.kill();
    };
  }, [firstAnimatedMetric, thirdAnimatedMetric]);

  const { attrs } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const headlineLines = Array.isArray(content.headlineLines) ? content.headlineLines : [];
  const heroImage = content.heroImage && content.heroImage.src ? content.heroImage : null;

  return (
    <section
      className="hero-section content-grid"
      {...attrs}
    >
      {content.statusPillText && (
        <div className="hero-status-pill interactive-zone">
          <span className="live-dot" />
          <span>{content.statusPillText}</span>
        </div>
      )}

      <h1 className="hero-headline">
        {headlineLines.map((line, i) => (
          <span key={`${line.text}-${i}`}>
            <span className="hl-line">
              {line.isAccentSerif ? <span className="serif-em">{line.text}</span> : line.text}
            </span>
            {i < headlineLines.length - 1 ? " " : ""}
          </span>
        ))}
      </h1>

      {content.subheadline && <p className="hero-subhead">{content.subheadline}</p>}

      <div className="hero-lower-deck">
        {(content.heroImage?.src || content.manifestoText || content.primaryCta || content.secondaryCta) && (
          <div className="hero-manifesto-card interactive-zone tilt-card">
            {heroImage && (
              <figure className="hero-photo-frame">
                <Image
                  src={heroImage.src}
                  alt={heroImage.alt || "Featured visual"}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 560px"
                />
              </figure>
            )}
            {content.manifestoText && (
              <p style={{ fontSize: "0.95rem", color: "var(--ink-secondary)", lineHeight: "1.65" }}>
                {content.manifestoText}
              </p>
            )}
            {(content.primaryCta || content.secondaryCta) && (
              <div className="hero-cta-cluster">
                {content.primaryCta && (
                  <a
                    href={content.primaryCta.href}
                    className="btn-action-primary"
                    data-cursor={content.primaryCta.cursor || "START"}
                  >
                    <span>{content.primaryCta.label}</span>
                    <span>→</span>
                  </a>
                )}
                {content.secondaryCta && (
                  <a
                    href={content.secondaryCta.href}
                    className="btn-action-secondary"
                    data-cursor={content.secondaryCta.cursor || "WORK"}
                  >
                    <span>{content.secondaryCta.label}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        )}

        {metrics.length > 0 && (
          <div className="hero-metrics-deck interactive-zone" ref={deckRef}>
            {metrics.map((m, i) => {
              const refProp = i === 0 && m.animateCount ? m1Ref : i === 2 && m.animateCount ? m3Ref : undefined;
              return (
                <div key={`${m.label}-${i}`} className="metric-item tilt-card">
                  <div className="val">
                    {m.prefix || null}
                    <span id={`mCount${i + 1}`} ref={refProp}>
                      {m.value}
                    </span>
                    <span>{m.suffix || ""}</span>
                  </div>
                  <span className="lbl">{m.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Phones & tablets: live interactive app demo below primary CTAs & metrics so above-the-fold copy stays clean */}
      <div className="stage-slot stage-slot--hero" />
    </section>
  );
}
