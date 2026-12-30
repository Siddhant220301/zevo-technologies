"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Check, MessageCircle, Send } from "lucide-react";
import { submitEnquiry } from "@/app/actions/enquiry";
import { DEFAULT_SITE_SETTINGS } from "@/lib/cms/defaults";
import { getClientJourney } from "@/lib/cms/visitorJourney";
import { LIMITS, checkEnquiry, composeEnquiry, enquirySubject, mailtoLink, whatsappLink } from "@/lib/enquiry";

// The site's real contact form, as an app on the phone. It uses the same
// checks and the same server action as the page form, so a sent enquiry is
// stored and notified exactly like one from the page (Admin -> Enquiries).
// When the site cannot send by itself it opens WhatsApp or email with the
// brief written, like the page form does.
const EMPTY = { name: "", contact: "", brief: "" };

// Keeps a half-written enquiry if the phone switches app and comes back
let draft = { values: EMPTY, picked: [] };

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

export default function EnquiryApp({ siteSettings = null, canSendFromSite = false, onNotify }) {
  const services =
    siteSettings?.enquiry_config?.services?.length > 0
      ? siteSettings.enquiry_config.services
      : DEFAULT_SITE_SETTINGS.enquiry_config.services;
  const brandName = siteSettings?.brand_name || DEFAULT_SITE_SETTINGS.brand_name;
  const siteEmail = siteSettings?.email || DEFAULT_SITE_SETTINGS.email;
  const siteWhatsapp = siteSettings?.whatsapp || "";

  const [values, setValues] = useState(draft.values);
  const [picked, setPicked] = useState(draft.picked);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState(null);
  const [pending, startTransition] = useTransition();
  const trapRef = useRef(null);
  const openedAtRef = useRef(0);

  useEffect(() => {
    draft = { values, picked };
  }, [values, picked]);

  useEffect(() => {
    openedAtRef.current = Date.now();
    // Service buttons elsewhere on the page pre-select a need here too
    const onSelect = (e) => {
      const chip = e.detail?.chip;
      if (!chip || !services.some((s) => s.id === chip)) return;
      setPicked((list) => (list.includes(chip) ? list : [...list, chip]));
    };
    window.addEventListener("zevo:select-service", onSelect);
    return () => window.removeEventListener("zevo:select-service", onSelect);
  }, [services]);

  const setField = (key) => (e) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) {
      setErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    }
    if (status) setStatus(null);
  };

  const toggle = (id) => {
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
    if (status) setStatus(null);
  };

  const submit = (e) => {
    e.preventDefault();
    if (pending) return;
    const input = {
      ...values,
      services: picked,
      source: "contact_form",
      pagePath: window.location.pathname,
      journey: getClientJourney(),
      website: trapRef.current ? trapRef.current.value : "",
      startedAt: openedAtRef.current,
    };
    const checked = checkEnquiry(input, services);
    if (Object.keys(checked.errors).length > 0) {
      setErrors(checked.errors);
      setStatus(null);
      return;
    }
    setErrors({});

    const brief = composeEnquiry(checked.values, { brandName, allowedServices: services });
    const links = {
      whatsapp: whatsappLink(brief, siteWhatsapp),
      email: mailtoLink(enquirySubject(checked.values), brief, siteEmail),
    };

    if (!canSendFromSite) {
      if (links.whatsapp) followLink(links.whatsapp, true);
      else followLink(links.email, false);
      setStatus({
        kind: "info",
        text: links.whatsapp
          ? "WhatsApp is opening with your brief. Press send there and we reply within 24 hours."
          : `Your email app is opening with your brief. Nothing opened? Write to ${siteEmail}.`,
        links,
      });
      onNotify?.("Ready, press send there");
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
        setStatus({
          kind: "ok",
          text: "Your enquiry is with our engineers. We will reply within 24 hours.",
          whatsapp: result.whatsappUrl || "",
        });
        onNotify?.("Enquiry sent");
      } else if (result && result.code === "invalid") {
        setErrors(result.errors || {});
        setStatus(null);
      } else {
        setStatus({ kind: "error", text: "We could not save this right now. Send it to us directly:", links });
      }
    });
  };

  if (status?.kind === "ok") {
    return (
      <div className="pa-app">
        <div className="pa-sent" role="status">
          <span className="pa-sent-check">
            <Check size={26} strokeWidth={3} />
          </span>
          <b>Enquiry sent</b>
          <p>{status.text}</p>
          {status.whatsapp && (
            <a className="pa-btn is-green" href={status.whatsapp} target="_blank" rel="noopener noreferrer" style={{ maxWidth: 210 }}>
              <MessageCircle size={13} />
              Also message us on WhatsApp
            </a>
          )}
          <button type="button" className="pa-mini-btn" onClick={() => setStatus(null)}>
            New enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pa-app">
      <div className="pa-toprow">
        <span className="pa-ws">
          <span className="pa-ws-logo is-zevo">Z</span>
          Zevo
        </span>
        <span className="pa-pill is-green">Reply within 24 h</span>
      </div>
      <div className="pa-title">
        New enquiry
        <span className="pa-sub">Goes straight to the engineers who build it</span>
      </div>

      <form className="pa-body pa-form" onSubmit={submit} noValidate>
        <span className="pa-caption">What do you need?</span>
        <div className="pa-chips" role="group" aria-label="What do you need?">
          {services.map((s) => {
            const on = picked.includes(s.id);
            return (
              <button key={s.id} type="button" className={`pa-chip ${on ? "is-on" : ""}`} aria-pressed={on} onClick={() => toggle(s.id)}>
                {s.label}
              </button>
            );
          })}
        </div>

        <label className="pa-field">
          <span>Your name &amp; company</span>
          <input
            type="text"
            name="name"
            value={values.name}
            onChange={setField("name")}
            maxLength={LIMITS.name}
            placeholder="Rohan Sharma, Sharma Foods"
            autoComplete="name"
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && <em>{errors.name}</em>}
        </label>

        <label className="pa-field">
          <span>Work email or phone</span>
          <input
            type="text"
            name="contact"
            value={values.contact}
            onChange={setField("contact")}
            maxLength={LIMITS.contact}
            placeholder="rohan@company.com or +91 98200…"
            autoComplete="email"
            inputMode="email"
            aria-invalid={Boolean(errors.contact)}
          />
          {errors.contact && <em>{errors.contact}</em>}
        </label>

        <label className="pa-field">
          <span>
            What should it do? <i>Optional</i>
          </span>
          <textarea
            name="brief"
            rows={3}
            value={values.brief}
            onChange={setField("brief")}
            maxLength={LIMITS.brief}
            placeholder="Track stock across our three branches and send GST invoices from one place."
          />
        </label>

        <input ref={trapRef} type="text" name="website" tabIndex={-1} autoComplete="off" className="pa-trap" aria-hidden="true" />

        {status && (
          <div className={`pa-note is-${status.kind}`} role="status">
            {status.text}{" "}
            {status.links?.whatsapp && (
              <a href={status.links.whatsapp} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            )}
            {status.links?.email && <a href={status.links.email}>Email</a>}
          </div>
        )}

        <button type="submit" className="pa-btn" disabled={pending}>
          {pending ? (
            "Sending…"
          ) : (
            <>
              <Send size={13} />
              Send enquiry
            </>
          )}
        </button>

        {!status && (
          <ol className="pa-next" aria-label="What happens next">
            <li>
              <i>1</i>We read it and reply within 24 hours
            </li>
            <li>
              <i>2</i>You get a plan with a fixed price
            </li>
            <li>
              <i>3</i>A first working version in 2 weeks
            </li>
          </ol>
        )}
      </form>
    </div>
  );
}
