import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { LOCAL_DATA_DIR, isLocalModeAllowed } from "@/lib/cms/localPaths";

// Local mode only (no Supabase): enquiries and visitor events in plain files
const DATA_DIR = LOCAL_DATA_DIR;
const ENQUIRIES_FILE = path.join(DATA_DIR, "enquiries.json");
const ANALYTICS_FILE = path.join(DATA_DIR, "analytics.json");

let enquiryQueue = Promise.resolve();
let analyticsQueue = Promise.resolve();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function readArrayFile(file) {
  const parsed = JSON.parse(await fs.readFile(/*turbopackIgnore: true*/ file, "utf8"));
  if (!Array.isArray(parsed)) throw new Error(`${file} does not hold a list`);
  return parsed;
}

// No file yet means an empty list. A file that cannot be read is retried, then
// its last good copy is used; if neither works the save stops with an error
// instead of writing over the file with an empty list.
async function readJsonArray(filePath) {
  if (!isLocalModeAllowed()) {
    throw new Error("Local mode is off here: connect Supabase to store enquiries.");
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    return await readArrayFile(filePath);
  } catch (err) {
    if (err.code === "ENOENT") {
      try {
        return await readArrayFile(`${filePath}.bak`);
      } catch {
        return [];
      }
    }
    await sleep(80);
    try {
      return await readArrayFile(filePath);
    } catch {
      try {
        return await readArrayFile(`${filePath}.bak`);
      } catch {
        throw new Error(`Could not read ${filePath}. It has been left untouched.`);
      }
    }
  }
}

async function writeJsonArray(filePath, rows) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  // Preserve the last known-good file before atomically swapping in the update
  await fs.copyFile(filePath, `${filePath}.bak`).catch(() => {});
  const tmp = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(rows, null, 2), "utf8");
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(tmp, filePath);
      return;
    } catch (err) {
      if (attempt >= 5 || !["EPERM", "EBUSY", "EACCES"].includes(err.code)) {
        await fs.unlink(tmp).catch(() => {});
        throw err;
      }
      await sleep(60 * (attempt + 1));
    }
  }
}

function appendTimelineEntries(existingLog, messages, nowIso) {
  const base = Array.isArray(existingLog) ? existingLog : [];
  const entries = messages.filter(Boolean).map((text) => ({ at: nowIso, text }));
  return entries.length > 0 ? [...base, ...entries].slice(-30) : base;
}

function runQueued(queueRef, fn) {
  let result;
  const run = queueRef.value.then(async () => {
    result = await fn();
  });
  queueRef.value = run.catch(() => {});
  return run.then(() => result);
}

const eqRef = { get value() { return enquiryQueue; }, set value(v) { enquiryQueue = v; } };
const anRef = { get value() { return analyticsQueue; }, set value(v) { analyticsQueue = v; } };

export async function localListEnquiries() {
  const rows = await readJsonArray(ENQUIRIES_FILE);
  return rows.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
}

export async function localCountNewEnquiries() {
  const rows = await readJsonArray(ENQUIRIES_FILE);
  return rows.filter((r) => r.status === "new").length;
}

const STAGE_LABELS = { new: "New", contacted: "Contacted", qualified: "Qualified", won: "Won", archived: "Archived" };
const PRIORITY_LABELS = { normal: "Normal", high: "High", urgent: "Urgent" };

// "Stage: New → Contacted" (the same words the inbox shows)
export function stageChangeMessage(from, to, bulk = false) {
  const name = (v) => STAGE_LABELS[v] || v;
  return `Stage: ${name(from || "new")} → ${name(to)}${bulk ? " (bulk update)" : ""}`;
}

export function buildEnquiryTimelineMessages(prev, patch) {
  const events = [];
  if (patch.status && patch.status !== (prev.status || "new")) {
    events.push(stageChangeMessage(prev.status, patch.status));
  }
  if (patch.priority && patch.priority !== (prev.priority || "normal")) {
    events.push(`Priority: ${PRIORITY_LABELS[patch.priority] || patch.priority}`);
  }
  if (patch.follow_up_date !== undefined && patch.follow_up_date !== (prev.follow_up_date || "")) {
    events.push(patch.follow_up_date ? `Follow-up date: ${patch.follow_up_date}` : "Follow-up date removed");
  }
  if (patch.estimated_value !== undefined && patch.estimated_value !== (prev.estimated_value || "")) {
    events.push(patch.estimated_value ? `Deal value: ${patch.estimated_value}` : "Deal value removed");
  }
  if (patch.admin_notes !== undefined && patch.admin_notes !== (prev.admin_notes || "")) {
    events.push(patch.admin_notes ? "Notes updated" : "Notes cleared");
  }
  return events;
}

export async function localSaveEnquiry(input) {
  return runQueued(eqRef, async () => {
    const rows = await readJsonArray(ENQUIRIES_FILE);
    const now = new Date().toISOString();
    const record = {
      id: crypto.randomUUID(),
      source: input.source || "contact_form",
      status: "new",
      priority: input.priority || "normal",
      estimated_value: input.estimated_value || "",
      follow_up_date: input.follow_up_date || "",
      name: input.name,
      contact: input.contact,
      email: input.email || "",
      phone: input.phone || "",
      services: Array.isArray(input.services) ? input.services : [],
      brief: input.brief || "",
      estimate_meta: input.estimate_meta || null,
      journey: input.journey || {},
      page_path: input.page_path || "/",
      admin_notes: "",
      activity_log: [
        {
          at: now,
          text:
            input.source === "manual"
              ? "Logged manually in CRM"
              : "Enquiry submitted from website",
        },
      ],
      created_at: now,
      updated_at: now,
    };
    rows.unshift(record);
    await writeJsonArray(ENQUIRIES_FILE, rows.slice(0, 2000));
    return record;
  });
}

export async function localUpdateEnquiry(id, patch) {
  return runQueued(eqRef, async () => {
    const rows = await readJsonArray(ENQUIRIES_FILE);
    const idx = rows.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error("Enquiry not found.");
    const now = new Date().toISOString();
    const prev = rows[idx];
    const timelineEvents = buildEnquiryTimelineMessages(prev, patch);
    const updated = {
      ...prev,
      ...patch,
      activity_log: appendTimelineEntries(prev.activity_log, timelineEvents, now),
      updated_at: now,
    };
    rows[idx] = updated;
    await writeJsonArray(ENQUIRIES_FILE, rows);
    return updated;
  });
}

export async function localBulkUpdateEnquiryStatus(ids, status) {
  return runQueued(eqRef, async () => {
    const idSet = new Set(ids);
    const rows = await readJsonArray(ENQUIRIES_FILE);
    const now = new Date().toISOString();
    const updatedRows = [];
    const nextRows = rows.map((row) => {
      if (!idSet.has(row.id)) return row;
      const msg = row.status !== status ? stageChangeMessage(row.status, status, true) : null;
      const next = {
        ...row,
        status,
        activity_log: appendTimelineEntries(row.activity_log, [msg], now),
        updated_at: now,
      };
      updatedRows.push(next);
      return next;
    });
    if (updatedRows.length > 0) {
      await writeJsonArray(ENQUIRIES_FILE, nextRows);
    }
    return updatedRows;
  });
}

export async function localDeleteEnquiry(id) {
  return runQueued(eqRef, async () => {
    const rows = await readJsonArray(ENQUIRIES_FILE);
    const next = rows.filter((r) => r.id !== id);
    await writeJsonArray(ENQUIRIES_FILE, next);
    return true;
  });
}

export async function localRecordVisitorEvent(evt) {
  return runQueued(anRef, async () => {
    const rows = await readJsonArray(ANALYTICS_FILE);
    const record = {
      id: crypto.randomUUID(),
      session_id: evt.session_id,
      event_type: evt.event_type,
      path: evt.path,
      referrer: evt.referrer || "",
      utm_source: evt.utm_source || "",
      device: evt.device || "desktop",
      meta: evt.meta || {},
      created_at: new Date().toISOString(),
    };
    rows.unshift(record);
    await writeJsonArray(ANALYTICS_FILE, rows.slice(0, 8000));
    return record;
  });
}

export async function localListVisitorEvents() {
  return readJsonArray(ANALYTICS_FILE);
}

export async function localClearVisitorEvents() {
  return runQueued(anRef, async () => {
    await writeJsonArray(ANALYTICS_FILE, []);
    return true;
  });
}

/**
 * Computes consistent analytics metrics shared by both Local and Supabase admin dashboards.
 */
export function summarizeAnalytics({ events = [], enquiries = [] }) {
  const now = Date.now();
  const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
  const recentEvents = events.filter((e) => {
    const t = new Date(e.created_at).getTime();
    return Number.isFinite(t) && t >= sevenDaysAgo;
  });

  const pageViews = events.filter((e) => e.event_type === "page_view");
  const recentViews = recentEvents.filter((e) => e.event_type === "page_view");
  const sessions = new Set(pageViews.map((e) => e.session_id).filter(Boolean));
  const recentSessions = new Set(recentViews.map((e) => e.session_id).filter(Boolean));

  const pathCounts = new Map();
  const sourceCounts = new Map();
  const deviceCounts = { desktop: 0, mobile: 0, tablet: 0 };
  const faceCounts = new Map();

  for (const ev of pageViews) {
    pathCounts.set(ev.path, (pathCounts.get(ev.path) || 0) + 1);
    const srcLabel = ev.utm_source
      ? ev.utm_source
      : ev.referrer
        ? ev.referrer.replace(/^https?:\/\//, "").split("/")[0]
        : "Direct";
    sourceCounts.set(srcLabel, (sourceCounts.get(srcLabel) || 0) + 1);
    const dev = ev.device === "mobile" || ev.device === "tablet" ? ev.device : "desktop";
    deviceCounts[dev] += 1;
  }

  for (const ev of events) {
    if (ev.event_type === "cube_spin" && ev.meta?.label) {
      faceCounts.set(ev.meta.label, (faceCounts.get(ev.meta.label) || 0) + 1);
    }
  }

  const topPages = Array.from(pathCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([pagePath, views]) => ({ path: pagePath, views }));

  const topSources = Array.from(sourceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([source, count]) => ({ source, count }));

  const topCubeFaces = Array.from(faceCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([label, clicks]) => ({ label, clicks }));

  const totalSessions = sessions.size;
  const conversionRate =
    totalSessions > 0 ? Number(((enquiries.length / totalSessions) * 100).toFixed(1)) : 0;

  return {
    totalPageViews: pageViews.length,
    viewsLast7d: recentViews.length,
    uniqueSessions: totalSessions,
    sessionsLast7d: recentSessions.size,
    totalEnquiries: enquiries.length,
    conversionRate,
    deviceCounts,
    topPages,
    topSources,
    topCubeFaces,
    recentActivity: events.slice(0, 20),
  };
}
