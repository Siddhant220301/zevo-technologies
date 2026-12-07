"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { MessageSquare, Calculator, X, ArrowRight, CheckCircle2 } from "lucide-react";
import { submitEnquiry } from "@/app/actions/enquiry";
import { DEFAULT_SITE_SETTINGS } from "@/lib/cms/defaults";
import { checkEnquiry, composeEnquiry, mailtoLink, enquirySubject, whatsappLink } from "@/lib/enquiry";
import {
  ESTIMATOR_CATEGORIES,
  ESTIMATOR_SCOPES,
  ESTIMATOR_TIMELINES,
  computeProjectEstimate,
  getClientJourney,
} from "@/lib/cms/visitorJourney";

export default function LeadCaptureDrawer({ siteSettings = DEFAULT_SITE_SETTINGS }) {
  const pathname = usePathname() || "/";
  const cfg = {
    ...DEFAULT_SITE_SETTINGS.lead_capture,
    ...(siteSettings?.lead_capture || {}),
  };
  const services = siteSettings?.enquiry_config?.services || DEFAULT_SITE_SETTINGS.enquiry_config.services;

  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("callback"); // callback | estimator
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [brief, setBrief] = useState("");
  const [pickedServices, setPickedServices] = useState([]);
  const [catId, setCatId] = useState("erp");
  const [scopeId, setScopeId] = useState("full");
  const [timelineId, setTimelineId] = useState("standard");
  const [websiteHp, setWebsiteHp] = useState("");
  const startedAtRef = useRef(0);
  const [error, setError] = useState("");
  const [fallback, setFallback] = useState(null);
  const [result, setResult] = useState(null);
  const [pending, startTransition] = useTransition();
  const firstFieldRef = useRef(null);

  useEffect(() => {
    startedAtRef.current = Date.now();
  }, []);

  // Escape closes the drawer; opening it puts the cursor in the first field
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    const focusTimer = window.setTimeout(() => firstFieldRef.current?.focus({ preventScroll: true }), 60);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearTimeout(focusTimer);
    };
  }, [open, tab, result]);

  if (!cfg.enabled || pathname.startsWith("/admin") || pathname.startsWith("/preview")) {
    return null;
  }

  const estimate = computeProjectEstimate({ category: catId, scope: scopeId, urgency: timelineId });
  const brandName = siteSettings?.brand_name || DEFAULT_SITE_SETTINGS.brand_name;
  const siteEmail = siteSettings?.email || DEFAULT_SITE_SETTINGS.email;

  const toggleService = (id) => {
    setPickedServices((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = (e, openWhatsAppAfter = false) => {
    e.preventDefault();
    setError("");
    setFallback(null);

    const selectedServices = tab === "estimator" ? [catId] : pickedServices;
    const summaryBrief =
      tab === "estimator"
        ? `Estimated ${estimate.category} (${estimate.scope}, ${estimate.timeline} — ${estimate.launchWindow}, budget indicator ${estimate.rangeHint}). ${brief}`.trim()
        : brief;
    const payload = {
      source: tab === "estimator" ? "cost_estimator" : openWhatsAppAfter ? "whatsapp_pre" : "callback_drawer",
      name,
      contact,
      services: selectedServices,
      brief: summaryBrief,
      estimateMeta: tab === "estimator" ? estimate : null,
      journey: getClientJourney(),
      pagePath: pathname,
      startedAt: startedAtRef.current,
      website: websiteHp,
    };

    // Checked here first, so a mistake is shown at once
    const checked = checkEnquiry(payload, services);
    if (Object.keys(checked.errors).length > 0) {
      setError(checked.errors.name || checked.errors.contact);
      return;
    }

    if (openWhatsAppAfter) {
      // The lead is noted without waiting, and WhatsApp opens in the same tap:
      // a tab opened after waiting for the server is blocked on iPhones
      submitEnquiry(payload).catch(() => {});
      const waUrl = whatsappLink(
        composeEnquiry(checked.values, { brandName, allowedServices: services }),
        siteSettings?.whatsapp
      );
      if (waUrl) window.open(waUrl, "_blank", "noopener,noreferrer");
      setResult({ id: null, whatsappUrl: waUrl, estimate: tab === "estimator" ? estimate : null, viaWhatsApp: true });
      return;
    }

    startTransition(async () => {
      let res = null;
      try {
        res = await submitEnquiry(payload);
      } catch {
        res = null;
      }

      if (!res?.ok) {
        if (res?.code === "invalid") {
          setError((res.errors && (res.errors.name || res.errors.contact)) || "Please check your name and contact.");
          return;
        }
        // Could not be saved: offer WhatsApp and email with the brief ready
        const text = composeEnquiry(checked.values, { brandName, allowedServices: services });
        setError("We could not save this just now. Send it to us directly instead:");
        setFallback({
          whatsappUrl: (res && res.whatsappUrl) || whatsappLink(text, siteSettings?.whatsapp),
          mailtoUrl: (res && res.mailtoUrl) || mailtoLink(enquirySubject(checked.values), text, siteEmail),
        });
        return;
      }

      setResult({
        id: res.id,
        whatsappUrl: res.whatsappUrl,
        estimate: tab === "estimator" ? estimate : null,
      });
    });
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          className="zevo-lead-pill interactive-zone"
          data-cursor="CHAT"
          onClick={() => {
            setResult(null);
            setError("");
            setOpen(true);
          }}
        >
          <span className="live-dot" />
          <span>{cfg.pillLabel || "FREE TECH AUDIT"}</span>
        </button>
      )}

      {open && (
        <aside className="zevo-lead-drawer interactive-zone" role="dialog" aria-label="Quick callback and estimate">
          <div className="zevo-lead-head">
            <div>
              <div className="zevo-lead-kicker">DIRECT TO STUDIO INBOX</div>
              <strong>{cfg.heading || "Need software built?"}</strong>
            </div>
            <button type="button" className="zevo-lead-close" aria-label="Close" onClick={() => setOpen(false)}>
              <X size={16} />
            </button>
          </div>

          {cfg.estimatorEnabled !== false && (
            <div className="zevo-lead-tabs">
              <button
                type="button"
                className={tab === "callback" ? "is-active" : ""}
                onClick={() => {
                  setTab("callback");
                  setResult(null);
                  setError("");
                }}
              >
                <MessageSquare size={13} />
                <span>Quick Callback</span>
              </button>
              <button
                type="button"
                className={tab === "estimator" ? "is-active" : ""}
                onClick={() => {
                  setTab("estimator");
                  setResult(null);
                  setError("");
                }}
              >
                <Calculator size={13} />
                <span>Cost &amp; Time Estimator</span>
              </button>
            </div>
          )}

          {result ? (
            <div className="zevo-lead-done">
              <CheckCircle2 size={28} />
              <strong>{result.viaWhatsApp ? "WhatsApp is opening with your details." : "Saved! We have your request."}</strong>
              <p>
                {result.viaWhatsApp
                  ? "Press send in WhatsApp and we will reply there. Nothing opened? Use the button below."
                  : "Your details are in our studio inbox. We reply within 24 hours."}
              </p>
              {result.estimate && (
                <div className="zevo-estimate-box">
                  <div>
                    <span>FIRST DEMO</span>
                    <strong>{result.estimate.firstDemo}</strong>
                  </div>
                  <div>
                    <span>GO LIVE</span>
                    <strong>{result.estimate.launchWindow}</strong>
                  </div>
                  <div>
                    <span>TYPICAL INVESTMENT</span>
                    <strong>{result.estimate.rangeHint}</strong>
                  </div>
                </div>
              )}
              {result.whatsappUrl && (
                <a href={result.whatsappUrl} target="_blank" rel="noopener noreferrer" className="btn-action-primary">
                  <span>Continue on WhatsApp</span>
                  <ArrowRight size={14} />
                </a>
              )}
              <button
                type="button"
                className="btn-action-secondary"
                onClick={() => {
                  setResult(null);
                  setName("");
                  setContact("");
                  setBrief("");
                }}
              >
                <span>Send another enquiry</span>
              </button>
            </div>
          ) : (
            <form className="zevo-lead-form" onSubmit={(e) => handleSubmit(e, false)}>
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={websiteHp}
                onChange={(e) => setWebsiteHp(e.target.value)}
                style={{ position: "absolute", left: "-9999px", opacity: 0 }}
                aria-hidden="true"
              />

              {tab === "estimator" ? (
                <div className="zevo-est-controls">
                  <div className="zevo-est-group">
                    <label>What do you want to build?</label>
                    <div className="zevo-est-chips">
                      {ESTIMATOR_CATEGORIES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className={catId === c.id ? "is-on" : ""}
                          onClick={() => setCatId(c.id)}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="zevo-est-row">
                    <div>
                      <label>Scope</label>
                      <select value={scopeId} onChange={(e) => setScopeId(e.target.value)}>
                        {ESTIMATOR_SCOPES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label>Target Start</label>
                      <select value={timelineId} onChange={(e) => setTimelineId(e.target.value)}>
                        {ESTIMATOR_TIMELINES.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="zevo-est-chips">
                  {services.map((s) => {
                    const active = pickedServices.includes(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        className={active ? "is-on" : ""}
                        onClick={() => toggleService(s.id)}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              )}

              <input
                ref={firstFieldRef}
                type="text"
                required
                aria-label="Your name and company"
                autoComplete="name"
                maxLength={120}
                placeholder="Your name & company *"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <input
                type="text"
                required
                aria-label="WhatsApp, phone or email"
                autoComplete="tel"
                inputMode="text"
                maxLength={160}
                placeholder="WhatsApp / phone or email *"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
              />
              <textarea
                rows={2}
                aria-label={tab === "estimator" ? "A note about your workflow (optional)" : "What would you like help with?"}
                maxLength={4000}
                placeholder={
                  tab === "estimator"
                    ? "Optional note about your workflow..."
                    : "What would you like help with?"
                }
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
              />

              {error && (
                <div className="zevo-lead-error" role="alert">
                  {error}
                  {fallback && (
                    <span className="zevo-lead-fallback">
                      {fallback.whatsappUrl && (
                        <a href={fallback.whatsappUrl} target="_blank" rel="noopener noreferrer">
                          WhatsApp
                        </a>
                      )}
                      {fallback.mailtoUrl && <a href={fallback.mailtoUrl}>Email</a>}
                    </span>
                  )}
                </div>
              )}

              <div className="zevo-lead-actions">
                <button type="submit" className="btn-action-primary" disabled={pending}>
                  <span>
                    {pending
                      ? "Saving..."
                      : tab === "estimator"
                        ? "Unlock My Estimate"
                        : "Save & Request Callback"}
                  </span>
                  <ArrowRight size={14} />
                </button>
                {siteSettings?.whatsapp && (
                  <button
                    type="button"
                    className="btn-action-secondary"
                    disabled={pending}
                    onClick={(e) => handleSubmit(e, true)}
                  >
                    <span>Save &amp; Chat on WhatsApp</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </aside>
      )}
    </>
  );
}
