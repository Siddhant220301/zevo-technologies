"use server";

import { after } from "next/server";
import { checkEnquiry, enquiryLines, enquirySubject, findEmail, hasPhone, mailtoLink, whatsappLink } from "@/lib/enquiry";
import { getSiteSettings } from "@/lib/cms/queries";
import { isLocalModeAllowed } from "@/lib/cms/localPaths";
import { localRecordVisitorEvent, localSaveEnquiry } from "@/lib/cms/leadsStore";
import { allowRequest, visitorKey } from "@/lib/rateLimit";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getSupabaseConfig } from "@/lib/supabase/config";

// Every enquiry from the website (contact form, WhatsApp chat, call-back
// drawer, cost estimator) comes through here.
//   1. checked again on the server (spam trap, too-fast send, fields)
//   2. saved: Supabase when connected (Admin → Enquiries), or the local
//      files in local mode
//   3. emailed when RESEND_API_KEY is set
// It answers ok only when the enquiry was saved or emailed, so the form never
// claims an enquiry arrived when it did not; otherwise the visitor is offered
// WhatsApp and email with the brief already written.

const MIN_FILL_MS = 1500;
const SEND_TIMEOUT_MS = 8000;
const DEFAULT_FROM = "Zevo Enquiries <onboarding@resend.dev>";
const VALID_SOURCES = new Set(["contact_form", "whatsapp_pre", "callback_drawer", "cost_estimator"]);
// Per visitor: at most 6 enquiries in 10 minutes
const RATE = { limit: 6, windowMs: 10 * 60 * 1000 };

function sanitizeJourney(raw) {
  if (!raw || typeof raw !== "object") return {};
  return {
    sessionId: typeof raw.sessionId === "string" ? raw.sessionId.slice(0, 64) : "",
    referrer: typeof raw.referrer === "string" ? raw.referrer.slice(0, 300) : "",
    utmSource: typeof raw.utmSource === "string" ? raw.utmSource.slice(0, 120) : "",
    utmCampaign: typeof raw.utmCampaign === "string" ? raw.utmCampaign.slice(0, 120) : "",
    device: typeof raw.device === "string" ? raw.device.slice(0, 24) : "",
    pagesVisited: Array.isArray(raw.pagesVisited)
      ? raw.pagesVisited.filter((p) => typeof p === "string").map((p) => p.slice(0, 200)).slice(-10)
      : [],
    facesClicked: Array.isArray(raw.facesClicked)
      ? raw.facesClicked.filter((f) => typeof f === "string").map((f) => f.slice(0, 80)).slice(-8)
      : [],
  };
}

// The estimator's summary, kept small and plain
function sanitizeEstimate(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const out = {};
  for (const [key, value] of Object.entries(raw).slice(0, 20)) {
    if (typeof value === "string") out[key.slice(0, 40)] = value.slice(0, 200);
    else if (typeof value === "number" && Number.isFinite(value)) out[key.slice(0, 40)] = value;
    else if (Array.isArray(value)) out[key.slice(0, 40)] = value.filter((v) => typeof v === "string").slice(0, 10).map((v) => v.slice(0, 120));
  }
  return out;
}

// Saves the enquiry. Returns { stored, id }.
async function storeEnquiry(row) {
  const config = getSupabaseConfig();
  if (config.isConfigured) {
    // Saved with the server's secret key: the public key may not write to this
    // table at all, so the form cannot be bypassed to flood it
    const supabase = createAdminSupabaseClient();
    if (!supabase) {
      console.error("[enquiry] SUPABASE_SECRET_KEY is not set, so enquiries cannot be saved to Supabase.");
      return { stored: false, id: null };
    }
    const { data, error } = await supabase.from("enquiries").insert(row).select("id").single();
    if (error) {
      console.error(`[enquiry] Supabase save failed: ${error.message}`);
      return { stored: false, id: null };
    }
    return { stored: true, id: data ? data.id : null };
  }
  if (isLocalModeAllowed()) {
    const saved = await localSaveEnquiry(row);
    return { stored: true, id: saved.id };
  }
  return { stored: false, id: null };
}

// Notes the enquiry in the visitor statistics (Admin → Analytics)
async function recordLeadEvent(event) {
  const config = getSupabaseConfig();
  if (config.isConfigured) {
    const supabase = createAdminSupabaseClient();
    if (supabase) await supabase.from("visitor_events").insert(event);
    return;
  }
  if (isLocalModeAllowed()) await localRecordVisitorEvent(event);
}

// Emails the enquiry through Resend. True when Resend accepted it.
async function emailEnquiry({ values, source, pagePath, email, site, allowedServices }) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const message = {
    from: process.env.ENQUIRY_FROM || DEFAULT_FROM,
    to: [process.env.ENQUIRY_TO || site.email],
    subject: enquirySubject(values),
    text: [
      `New enquiry (${source.replace(/_/g, " ")}). It is also in Admin → Enquiries when Supabase is connected.`,
      "",
      ...enquiryLines(values, allowedServices),
      "",
      "--",
      `Sent from ${(site.site_url || "https://www.zevotechnologies.com").replace(/\/$/, "")}${pagePath}`,
    ].join("\n"),
  };
  if (email) message.reply_to = email;
  try {
    const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    });
    if (!res.ok) console.error(`[enquiry] Resend refused the email (${res.status}).`);
    return res.ok;
  } catch (err) {
    console.error(`[enquiry] email failed: ${err?.message || "unknown"}`);
    return false;
  }
}

export async function submitEnquiry(input) {
  const data = input && typeof input === "object" ? input : {};

  // Spam trap: a hidden field people never fill in, and a form sent too fast
  if (typeof data.website === "string" && data.website.trim() !== "") {
    return { ok: false, code: "unavailable" };
  }
  const startedAt = Number(data.startedAt);
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < MIN_FILL_MS) {
    return { ok: false, code: "unavailable" };
  }
  if (!allowRequest(`enquiry:${await visitorKey()}`, RATE)) {
    return { ok: false, code: "unavailable" };
  }

  const site = await getSiteSettings();
  const allowedServices = site?.enquiry_config?.services;
  const { values, errors } = checkEnquiry(data, allowedServices);
  if (Object.keys(errors).length > 0) return { ok: false, code: "invalid", errors };

  const source = VALID_SOURCES.has(data.source) ? data.source : "contact_form";
  const email = findEmail(values.contact) || "";
  const phone = hasPhone(values.contact) ? values.contact : "";
  const pagePath =
    typeof data.pagePath === "string" && data.pagePath.startsWith("/") ? data.pagePath.slice(0, 200) : "/";
  const journey = sanitizeJourney(data.journey);

  const linesText = [`Hi ${site.brand_name || "Zevo Technologies"},`, "", ...enquiryLines(values, allowedServices)].join("\n");
  const links = {
    whatsappUrl: whatsappLink(linesText, site.whatsapp),
    mailtoUrl: mailtoLink(enquirySubject(values), linesText, site.email),
  };

  let saved = { stored: false, id: null };
  try {
    saved = await storeEnquiry({
      source,
      status: "new",
      name: values.name,
      contact: values.contact,
      email,
      phone,
      services: values.services,
      brief: values.brief,
      estimate_meta: sanitizeEstimate(data.estimateMeta),
      journey,
      page_path: pagePath,
      activity_log: [{ at: new Date().toISOString(), text: "Enquiry submitted from website" }],
    });
  } catch (err) {
    console.error(`[enquiry] store error: ${err?.message || "unknown"}`);
  }

  const mail = { values, source, pagePath, email, site, allowedServices };
  let emailed = false;
  if (saved.stored) {
    // Saved already: the email is a bonus, sent after the visitor has their answer
    if (process.env.RESEND_API_KEY) after(() => emailEnquiry(mail));
  } else {
    // Not saved: the email is the only way it reaches the studio, so wait for it
    emailed = await emailEnquiry(mail);
  }

  if (!saved.stored && !emailed) {
    return { ok: false, code: "unavailable", ...links };
  }

  after(() =>
    recordLeadEvent({
      session_id: journey.sessionId || `anon-${Date.now()}`,
      event_type: "lead_submit",
      path: pagePath,
      referrer: journey.referrer || "",
      utm_source: journey.utmSource || "",
      device: ["desktop", "mobile", "tablet"].includes(journey.device) ? journey.device : "desktop",
      meta: { source, services: values.services },
    }).catch(() => {})
  );

  return { ok: true, id: saved.id, ...links };
}
