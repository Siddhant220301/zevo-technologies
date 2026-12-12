"use client";

import { useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { submitEnquiry } from "@/app/actions/enquiry";
import { SocialGlyph } from "@/components/SocialLinks";
import { useDieStage } from "@/components/cms/DieStageContext";
import { DEFAULT_SITE_SETTINGS } from "@/lib/cms/defaults";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";
import { getClientJourney } from "@/lib/cms/visitorJourney";
import {
  LIMITS,
  checkEnquiry,
  composeEnquiry,
  enquirySubject,
  whatsappLink,
  mailtoLink,
} from "@/lib/enquiry";

const EMPTY = { name: "", contact: "", brief: "" };

const subscribeToNothing = () => () => { };
const readNeed = () => new URLSearchParams(window.location.search).get("need");
const noNeed = () => null;

function followLink(href, newTab) {
  const link = document.createElement("a");
  link.href = href;
  if (newTab) {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export default function ContactSection({
  sectionKey = "contact",
  content = {},
  layoutOptions = {},
  siteSettings = DEFAULT_SITE_SETTINGS,
  onSelectFace,
  canSendFromSite = false,
}) {
  const { rollToFace } = useDieStage();
  const handleFace = onSelectFace || rollToFace;

  const brandName = siteSettings?.brand_name || DEFAULT_SITE_SETTINGS.brand_name;
  const siteEmail = siteSettings?.email || DEFAULT_SITE_SETTINGS.email;
  const siteWhatsapp = siteSettings?.whatsapp || "";
  const requirePreCapture = siteSettings?.lead_capture?.requireWhatsAppPreCapture !== false;
  const locations = Array.isArray(siteSettings?.locations) ? siteSettings.locations : DEFAULT_SITE_SETTINGS.locations;
  const chipServices =
    siteSettings?.enquiry_config?.services?.length > 0
      ? siteSettings.enquiry_config.services
      : DEFAULT_SITE_SETTINGS.enquiry_config.services;

  const [waPromptOpen, setWaPromptOpen] = useState(false);
  const [waName, setWaName] = useState("");
  const [waPhone, setWaPhone] = useState("");
  const [waErr, setWaErr] = useState("");

  const formText = {
    servicesLegend: "01 // WHAT DO YOU NEED?",
    nameLabel: "02 // YOUR NAME & COMPANY *",
    namePlaceholder: "Rohan Sharma — Founder / Operations",
    contactLabel: "03 // WORK EMAIL OR PHONE *",
    contactPlaceholder: "rohan@company.com or +91 98200 ...",
    briefLabel: "04 // WHAT SHOULD IT DO? (OPTIONAL)",
    briefPlaceholder: "For example: track stock across our three branches and send GST invoices from one place.",
    submitLabel: "SEND ENQUIRY",
    whatsappSubmitLabel: "SEND ON WHATSAPP",
    emailSubmitLabel: "SEND BY EMAIL",
    successMessage: "Your enquiry is with us. We will reply within 24 hours.",
    ...(content.form || {}),
  };

  const [values, setValues] = useState(EMPTY);
  const need = useSyncExternalStore(subscribeToNothing, readNeed, noNeed);
  const [picked, setPicked] = useState(null);
  const services = picked || (chipServices.some((service) => service.id === need) ? [need] : []);
  const [errors, setErrors] = useState({});
  const [notice, setNotice] = useState(null);
  const [pending, startTransition] = useTransition();
  const nameRef = useRef(null);
  const contactRef = useRef(null);
  const trapRef = useRef(null);
  const openedAtRef = useRef(0);

  useEffect(() => {
    openedAtRef.current = Date.now();
    const onSelectChip = (e) => {
      const chip = e.detail?.chip;
      if (!chip || !chipServices.some((s) => s.id === chip)) return;
      setPicked((prev) => {
        const current = prev || [];
        return current.includes(chip) ? current : [...current, chip];
      });
    };
    window.addEventListener("zevo:select-service", onSelectChip);
    return () => window.removeEventListener("zevo:select-service", onSelectChip);
  }, [chipServices]);

  const quickChat = whatsappLink(`Hi ${brandName}, we want to discuss a project.`, siteWhatsapp);

  const setField = (key) => (e) => {
    const value = e.target.value;
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
    if (notice) setNotice(null);
  };

  const toggleService = (service) => {
    const turningOn = !services.includes(service.id);
    setPicked(turningOn ? [...services, service.id] : services.filter((id) => id !== service.id));
    if (notice) setNotice(null);
    if (turningOn && handleFace) handleFace(service.face);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (pending) return;

    const pagePath = typeof window !== "undefined" ? window.location.pathname : "/";
    const input = {
      ...values,
      services,
      source: "contact_form",
      pagePath,
      journey: getClientJourney(),
      website: trapRef.current ? trapRef.current.value : "",
      startedAt: openedAtRef.current,
    };
    const checked = checkEnquiry(input, chipServices);
    if (Object.keys(checked.errors).length > 0) {
      setErrors(checked.errors);
      setNotice(null);
      const firstInvalid = checked.errors.name ? nameRef.current : contactRef.current;
      if (firstInvalid) firstInvalid.focus();
      return;
    }
    setErrors({});

    const brief = composeEnquiry(checked.values, { brandName, allowedServices: chipServices });
    const links = {
      whatsapp: whatsappLink(brief, siteWhatsapp),
      email: mailtoLink(enquirySubject(checked.values), brief, siteEmail),
    };

    if (!canSendFromSite) {
      if (links.whatsapp) followLink(links.whatsapp, true);
      else followLink(links.email, false);
      setNotice({
        kind: "info",
        text: links.whatsapp
          ? "WhatsApp is opening with your brief. Press send there and we will reply within 24 hours."
          : `Your email app is opening with your brief. Press send there and we will reply within 24 hours. Nothing opened? Write to ${siteEmail}.`,
        links,
      });
      return;
    }

    startTransition(async () => {
      let result = null;
      try {
        result = await submitEnquiry(input);
      } catch {
        result = null;
      }
      if (result && result.ok) {
        setValues(EMPTY);
        setPicked([]);
        setNotice({
          kind: "ok",
          text: formText.successMessage,
          links: result.whatsappUrl ? { whatsapp: result.whatsappUrl } : undefined,
        });
      } else if (result && result.code === "invalid") {
        setErrors(result.errors || {});
        setNotice(null);
      } else {
        setNotice({
          kind: "error",
          text: "We could not save this right now. Your brief is ready: send it to us directly.",
          links,
        });
      }
    });
  };

  // Notes the lead (so it shows in Admin → Enquiries) and opens WhatsApp with
  // the brief in the same tap. The note is sent without waiting for its
  // answer: a tab opened after waiting for the server is blocked on iPhones.
  const openWhatsAppWithLead = (checkedValues) => {
    const pagePath = typeof window !== "undefined" ? window.location.pathname : "/";
    submitEnquiry({
      ...checkedValues,
      source: "whatsapp_pre",
      pagePath,
      journey: getClientJourney(),
      website: trapRef.current ? trapRef.current.value : "",
      startedAt: openedAtRef.current,
    }).catch(() => {});
    const brief = composeEnquiry(checkedValues, { brandName, allowedServices: chipServices });
    followLink(whatsappLink(brief, siteWhatsapp) || quickChat, true);
    setWaPromptOpen(false);
    setWaName("");
    setWaPhone("");
  };

  const handleQuickWhatsApp = (e) => {
    if (!requirePreCapture || !quickChat) return;
    e.preventDefault();
    setWaErr("");
    const candidate = {
      name: values.name || waName,
      contact: values.contact || waPhone,
      brief: values.brief,
      services,
    };
    const checked = checkEnquiry(candidate, chipServices);
    if (Object.keys(checked.errors).length === 0) {
      openWhatsAppWithLead(checked.values);
      return;
    }
    setWaPromptOpen((open) => !open);
  };

  const handleWaPreSubmit = (e) => {
    e.preventDefault();
    setWaErr("");
    const candidate = {
      name: waName,
      contact: waPhone,
      brief: values.brief,
      services,
    };
    const checked = checkEnquiry(candidate, chipServices);
    if (Object.keys(checked.errors).length > 0) {
      setWaErr(checked.errors.name || checked.errors.contact);
      return;
    }
    openWhatsAppWithLead(checked.values);
  };

  const sent = notice !== null && notice.kind === "ok";
  let buttonLabel = formText.submitLabel;
  if (!canSendFromSite) buttonLabel = quickChat ? formText.whatsappSubmitLabel : formText.emailSubmitLabel;
  else if (pending) buttonLabel = "SENDING...";
  else if (sent) buttonLabel = "✔ ENQUIRY SENT";

  const { attrs } = sectionLayoutProps(sectionKey, layoutOptions, "left");

  return (
    <section
      className="section-wrap content-grid"
      {...attrs}
    >
      <div className="contact-info-col">
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead || "Let's talk about your"}{" "}
          {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || "."}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
        <div className="contact-meta">
          <div>
            <strong>{content.locationsHeading || "STUDIO LOCATIONS:"}</strong>
          </div>
          {locations.map((loc, idx) => (
            <div key={`${loc.city}-${idx}`} className="muted">
              {`• ${loc.city.toUpperCase()} // ${loc.region}`}
            </div>
          ))}
          <div className="contact-email-row">
            {content.emailLabel || "DIRECT EMAIL:"} <a href={`mailto:${siteEmail}`}>{siteEmail}</a>
          </div>
        </div>

        {quickChat && (
          <div className="cms-wa-capture-wrap">
            <a
              href={quickChat}
              target="_blank"
              rel="noopener noreferrer"
              className="whatsapp-quick-btn"
              data-cursor="WHATSAPP"
              onClick={handleQuickWhatsApp}
            >
              <span className="whatsapp-quick-label">
                <SocialGlyph name="whatsapp" />
                {content.whatsappBtnLabel || "QUICK CHAT ON WHATSAPP"}
              </span>
              <span aria-hidden="true">→</span>
            </a>

            {waPromptOpen && (
              <form className="cms-wa-prebox" onSubmit={handleWaPreSubmit}>
                <p>Quick step before WhatsApp opens — tell us who to reply to:</p>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Your name *"
                  value={waName}
                  onChange={(e) => setWaName(e.target.value)}
                />
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="WhatsApp number or email *"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                />
                {waErr && <span className="form-field-error">{waErr}</span>}
                <div className="cms-wa-preactions">
                  <button type="submit" className="btn-action-primary" disabled={pending}>
                    <span>{pending ? "SAVING..." : "SAVE & OPEN WHATSAPP →"}</span>
                  </button>
                  <a
                    href={quickChat}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cms-wa-skip"
                    onClick={() => setWaPromptOpen(false)}
                  >
                    Skip &amp; open WhatsApp
                  </a>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      <div className="contact-form-col interactive-zone tilt-card">
        <form id="zevoIntakeForm" onSubmit={handleSubmit} noValidate>
          <fieldset className="service-field">
            <legend>{formText.servicesLegend}</legend>
            <div className="service-chips">
              {chipServices.map((service) => {
                const on = services.includes(service.id);
                return (
                  <label
                    key={service.id}
                    className={`service-chip ${on ? "is-on" : ""}`}
                    data-cursor="SELECT"
                  >
                    <input
                      type="checkbox"
                      name="services"
                      value={service.id}
                      checked={on}
                      onChange={() => toggleService(service)}
                    />
                    <span>{service.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <div className="form-group">
            <label htmlFor="fName">{formText.nameLabel}</label>
            <input
              ref={nameRef}
              type="text"
              id="fName"
              name="name"
              className="form-input"
              required
              maxLength={LIMITS.name}
              autoComplete="name"
              placeholder={formText.namePlaceholder}
              value={values.name}
              onChange={setField("name")}
              aria-invalid={errors.name ? "true" : undefined}
              aria-describedby={errors.name ? "fNameError" : undefined}
            />
            {errors.name && (
              <span className="form-field-error" id="fNameError">
                {errors.name}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="fEmail">{formText.contactLabel}</label>
            <input
              ref={contactRef}
              type="text"
              id="fEmail"
              name="contact"
              className="form-input"
              required
              maxLength={LIMITS.contact}
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={formText.contactPlaceholder}
              value={values.contact}
              onChange={setField("contact")}
              aria-invalid={errors.contact ? "true" : undefined}
              aria-describedby={errors.contact ? "fEmailError" : undefined}
            />
            {errors.contact && (
              <span className="form-field-error" id="fEmailError">
                {errors.contact}
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="fScope">{formText.briefLabel}</label>
            <textarea
              id="fScope"
              name="brief"
              rows={3}
              className="form-input"
              maxLength={LIMITS.brief}
              placeholder={formText.briefPlaceholder}
              value={values.brief}
              onChange={setField("brief")}
            />
          </div>

          <div className="hp-field" aria-hidden="true">
            <label htmlFor="fRefCode">Leave this field empty</label>
            <input
              ref={trapRef}
              type="text"
              id="fRefCode"
              name="ref_code"
              tabIndex={-1}
              autoComplete="off"
              defaultValue=""
            />
          </div>

          <button
            type="submit"
            className={`btn-action-primary${sent ? " is-success" : ""}`}
            style={{
              width: "100%",
              justifyContent: "space-between",
            }}
            data-cursor="TRANSMIT"
            disabled={pending}
          >
            <span id="submitBtnText">{buttonLabel}</span>
            <span>↗</span>
          </button>

          <div aria-live="polite">
            {notice && (
              <p className="form-status" data-kind={notice.kind}>
                {notice.text}
              </p>
            )}
            {notice && notice.links && (
              <div className="form-fallback-row">
                {notice.links.whatsapp && (
                  <a
                    href={notice.links.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whatsapp-quick-btn"
                  >
                    <span className="whatsapp-quick-label">
                      <SocialGlyph name="whatsapp" />
                      SEND ON WHATSAPP
                    </span>
                    <span aria-hidden="true">→</span>
                  </a>
                )}
                {notice.links.email && (
                  <a href={notice.links.email} className="btn-action-secondary">
                    <span>SEND BY EMAIL</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
