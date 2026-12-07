"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Image from "next/image";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { submitEnquiry } from "@/app/actions/enquiry";
import { useDieStage } from "@/components/cms/DieStageContext";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";
import {
  ESTIMATOR_CATEGORIES,
  ESTIMATOR_SCOPES,
  ESTIMATOR_TIMELINES,
  computeProjectEstimate,
  getClientJourney,
} from "@/lib/cms/visitorJourney";

export function ComparisonSliderInteractive({ sectionKey, content = {}, layoutOptions = {} }) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const [pct, setPct] = useState(50);
  const beforeImg = content.beforeImage?.src ? content.beforeImage : null;
  const afterImg = content.afterImage?.src ? content.afterImage : null;

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <div className={headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="cms-rail-body interactive-zone">
        <div className="cms-compare-wrap">
          {afterImg && (
            <div className="cms-compare-layer">
              <Image src={afterImg.src} alt={afterImg.alt || "After"} fill sizes="(max-width: 1024px) 100vw, 860px" />
              <span className="cms-compare-badge is-after">{content.afterLabel || "AFTER"}</span>
            </div>
          )}
          {beforeImg && (
            <div className="cms-compare-layer is-before" style={{ clipPath: `inset(0 ${100 - pct}% 0 0)` }}>
              <Image src={beforeImg.src} alt={beforeImg.alt || "Before"} fill sizes="(max-width: 1024px) 100vw, 860px" />
              <span className="cms-compare-badge is-before">{content.beforeLabel || "BEFORE"}</span>
            </div>
          )}
          <div className="cms-compare-divider" style={{ left: `${pct}%` }} aria-hidden="true">
            <span>⇄</span>
          </div>
          <input
            type="range"
            min={5}
            max={95}
            value={pct}
            aria-label="Before and after comparison position"
            className="cms-compare-range"
            onChange={(e) => setPct(Number(e.target.value))}
          />
        </div>

        {content.cta && (
          <div style={{ marginTop: 18 }}>
            <a href={content.cta.href} className="btn-action-primary" data-cursor={content.cta.cursor || "START"}>
              <span>{content.cta.label}</span>
              <span>→</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function TabsShowcaseInteractive({ sectionKey, content = {}, layoutOptions = {} }) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const { rollToFace } = useDieStage();
  const tabs = Array.isArray(content.tabs) ? content.tabs : [];
  const [activeIdx, setActiveIdx] = useState(0);
  const activeTab = tabs[activeIdx] || tabs[0];

  const handleSelectTab = (idx) => {
    setActiveIdx(idx);
    const face = tabs[idx]?.dieFace;
    if (typeof face === "number" && face >= 0 && face <= 5 && rollToFace) {
      rollToFace(face);
    }
  };

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <div className={headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      {tabs.length > 0 && activeTab && (
        <div className="cms-rail-body cms-tabs-shell interactive-zone">
          <div className="cms-tabs-bar" role="tablist">
            {tabs.map((tab, idx) => (
              <button
                key={tab.id || idx}
                type="button"
                role="tab"
                aria-selected={activeIdx === idx}
                className={`cms-tab-btn ${activeIdx === idx ? "is-active" : ""}`}
                onClick={() => handleSelectTab(idx)}
              >
                {tab.tabLabel}
              </button>
            ))}
          </div>

          <div className="cms-split-layout" style={{ marginTop: 14 }}>
            <div className="cms-split-panel">
              {activeTab.badge && <span className="mission-num">{activeTab.badge}</span>}
              <h3 style={{ fontSize: "1.35rem", fontWeight: 700, color: "var(--ink)" }}>{activeTab.title}</h3>
              {activeTab.description && <p>{activeTab.description}</p>}
              {Array.isArray(activeTab.bullets) && activeTab.bullets.length > 0 && (
                <ul className="cms-check-list">
                  {activeTab.bullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
            </div>

            {activeTab.image?.src && (
              <figure className="cms-split-media">
                <div className="cms-split-media-frame">
                  <Image
                    src={activeTab.image.src}
                    alt={activeTab.image.alt || activeTab.title}
                    fill
                    sizes="(max-width: 900px) 100vw, 520px"
                  />
                </div>
              </figure>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function CostEstimatorInteractive({ sectionKey, content = {}, layoutOptions = {} }) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const { rollToFace } = useDieStage();
  const [category, setCategory] = useState("erp");
  const [scope, setScope] = useState("full");
  const [urgency, setUrgency] = useState("standard");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [brief, setBrief] = useState("");
  const [hp, setHp] = useState("");
  const startedAtRef = useRef(0);
  const [error, setError] = useState("");
  const [savedEstimate, setSavedEstimate] = useState(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  const estimate = computeProjectEstimate({ category, scope, urgency });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const res = await submitEnquiry({
        source: "cost_estimator",
        name,
        contact,
        services: [category],
        brief: `Project Estimator (${estimate.category} · ${estimate.scope} · ${estimate.timeline} -> ${estimate.launchWindow}, budget indicator ${estimate.rangeHint}). ${brief}`.trim(),
        estimateMeta: estimate,
        journey: getClientJourney(),
        pagePath: typeof window !== "undefined" ? window.location.pathname : "/",
        startedAt: startedAtRef.current,
        website: hp,
      });
      if (!res?.ok) {
        if (res?.errors?.name) setError(res.errors.name);
        else if (res?.errors?.contact) setError(res.errors.contact);
        else setError("Please fill your name and valid email/phone number.");
        return;
      }
      setSavedEstimate({ ...estimate, whatsappUrl: res.whatsappUrl });
    });
  };

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <div className={headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="cms-rail-body cms-rich-card interactive-zone">
        {savedEstimate ? (
          <div className="zevo-lead-done" style={{ padding: 12 }}>
            <CheckCircle2 size={32} />
            <strong>Your custom estimate is ready &amp; logged!</strong>
            <div className="zevo-estimate-box" style={{ maxWidth: 540, width: "100%" }}>
              <div>
                <span>FIRST DEMO</span>
                <strong>{savedEstimate.firstDemo}</strong>
              </div>
              <div>
                <span>LAUNCH WINDOW</span>
                <strong>{savedEstimate.launchWindow}</strong>
              </div>
              <div>
                <span>TYPICAL INVESTMENT</span>
                <strong>{savedEstimate.rangeHint}</strong>
              </div>
            </div>
            <p>Our engineers received your specs cleanly inside our studio inbox and will send a detailed breakdown within 24 hours.</p>
            {savedEstimate.whatsappUrl && (
              <a href={savedEstimate.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-action-primary">
                <span>Discuss on WhatsApp</span>
                <ArrowRight size={14} />
              </a>
            )}
          </div>
        ) : (
          <form className="cms-estimator-form" onSubmit={handleSubmit}>
            <input
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={hp}
              onChange={(e) => setHp(e.target.value)}
              style={{ position: "absolute", left: "-9999px", opacity: 0 }}
              aria-hidden="true"
            />
            <div className="cms-est-block">
              <span className="mission-num">01 // SELECT SYSTEM TYPE</span>
              <div className="service-chips" style={{ marginTop: 8 }}>
                {ESTIMATOR_CATEGORIES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`service-chip ${category === c.id ? "is-on" : ""}`}
                    onClick={() => {
                      setCategory(c.id);
                      if (rollToFace) rollToFace(c.face);
                    }}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="cms-est-grid">
              <div className="form-group">
                <label>02 // PROJECT SCOPE</label>
                <select className="form-input" value={scope} onChange={(e) => setScope(e.target.value)}>
                  {ESTIMATOR_SCOPES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} — {s.multiplierNote}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>03 // TIMELINE GOAL</label>
                <select className="form-input" value={urgency} onChange={(e) => setUrgency(e.target.value)}>
                  {ESTIMATOR_TIMELINES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="cms-est-grid">
              <div className="form-group">
                <label>04 // YOUR NAME *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Rohan Sharma — Company"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>05 // PHONE / WHATSAPP OR EMAIL *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="+91 98... or rohan@company.com"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>06 // QUICK WORKFLOW NOTE (OPTIONAL)</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. 3 branches, stock + GST invoicing"
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
              />
            </div>

            {error && <div className="zevo-lead-error">{error}</div>}

            <button type="submit" className="btn-action-primary" disabled={pending}>
              <span>{pending ? "CALCULATING & SAVING..." : "UNLOCK MY PROJECT ESTIMATE"}</span>
              <ArrowRight size={15} />
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
