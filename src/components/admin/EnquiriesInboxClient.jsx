"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  Bell,
  BellOff,
  Calendar,
  Check,
  CheckCheck,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import {
  bulkUpdateEnquiryStatusAction,
  createManualEnquiryAction,
  deleteEnquiryAction,
  updateEnquiryAction,
  updateSiteSettingsAction,
} from "@/app/admin/actions";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { findEmail, hasPhone, whatsappLink } from "@/lib/enquiry";
import { formatDateTime } from "@/lib/formatDate";
import { useEscapeKey } from "@/lib/useEscapeKey";

const PIPELINE_STAGES = [
  { value: "new", label: "New", pill: "adm-pill--published" },
  { value: "contacted", label: "Contacted", pill: "adm-pill--draft" },
  { value: "qualified", label: "Qualified", pill: "adm-pill--published" },
  { value: "won", label: "Won", pill: "adm-pill--published" },
  { value: "archived", label: "Archived", pill: "adm-pill--neutral" },
];

const STATUS_LABELS = Object.fromEntries(PIPELINE_STAGES.map((s) => [s.value, s]));

const PRIORITY_LABELS = {
  normal: { label: "Normal", pill: "adm-pill--neutral" },
  high: { label: "High", pill: "adm-pill--high" },
  urgent: { label: "Urgent", pill: "adm-pill--urgent" },
};

const SOURCE_LABELS = {
  contact_form: "Contact Form",
  whatsapp_pre: "WhatsApp Pre-Capture",
  callback_drawer: "Callback Drawer",
  cost_estimator: "Cost Estimator",
  manual: "Manual Log",
};

// Spreadsheet apps run a cell that starts with = + - or @ as a formula. Visitors
// fill in these fields, so such cells get a leading apostrophe (shown as text).
function csvCell(val) {
  let s = String(val ?? "").replace(/\r?\n/g, " ");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function normalizeContactKey(lead) {
  const email = (lead.email || findEmail(lead.contact) || "").trim().toLowerCase();
  if (email) return `e:${email}`;
  const digits = String(lead.phone || lead.contact || "").replace(/\D/g, "");
  if (digits.length >= 6) return `p:${digits.slice(-10)}`;
  return `raw:${String(lead.contact || "").trim().toLowerCase()}`;
}

function playSoftChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.11 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.24);
    });
  } catch {
    // Ignore autoplay-restricted audio context failures
  }
}

export default function EnquiriesInboxClient({ initialEnquiries = [], initialSettings }) {
  const [enquiries, setEnquiries] = useState(initialEnquiries);
  const [selectedId, setSelectedId] = useState(initialEnquiries[0]?.id || null);
  const [viewTab, setViewTab] = useState("inbox"); // inbox | settings
  const [statusFilter, setStatusFilter] = useState("all");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [followUpOnly, setFollowUpOnly] = useState(false);
  const [search, setSearch] = useState("");

  // Inspector drafts
  const [statusDraft, setStatusDraft] = useState(initialEnquiries[0]?.status || "new");
  const [priorityDraft, setPriorityDraft] = useState(initialEnquiries[0]?.priority || "normal");
  const [valueDraft, setValueDraft] = useState(initialEnquiries[0]?.estimated_value || "");
  const [followUpDraft, setFollowUpDraft] = useState(initialEnquiries[0]?.follow_up_date || "");
  const [notesDraft, setNotesDraft] = useState(initialEnquiries[0]?.admin_notes || "");

  const [copied, setCopied] = useState(false);
  const [settings, setSettings] = useState(initialSettings);
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();
  const [storageMode, setStorageMode] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [todayIso, setTodayIso] = useState("");
  const [showManualModal, setShowManualModal] = useState(false);
  useEscapeKey(showManualModal, () => setShowManualModal(false));
  const [manualForm, setManualForm] = useState({
    name: "",
    contact: "",
    priority: "normal",
    estimated_value: "",
    follow_up_date: "",
    services: [],
    brief: "",
  });

  const seenCountRef = useRef(initialEnquiries.length);
  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const leadCfg = settings?.lead_capture || {
    enabled: true,
    pillLabel: "FREE TECH AUDIT",
    heading: "Need software built or an honest quote?",
    subtext: "",
    requireWhatsAppPreCapture: true,
    estimatorEnabled: true,
  };

  // Services come from Site settings as { id, label }; older data may hold plain strings
  const serviceChoices = useMemo(() => {
    const list = settings?.enquiry_config?.services || ["Web Development", "Mobile App", "AI / Automation", "Custom SaaS"];
    return list
      .map((svc) => (typeof svc === "string" ? { id: svc, label: svc } : { id: svc?.id, label: svc?.label || svc?.id }))
      .filter((svc) => svc.id);
  }, [settings]);
  // "erp" → "Custom ERP" (older leads may hold the name itself)
  const serviceLabel = (id) => serviceChoices.find((svc) => svc.id === id)?.label || id;

  const applyDraftsFromLead = useCallback((lead) => {
    setStatusDraft(lead?.status || "new");
    setPriorityDraft(lead?.priority || "normal");
    setValueDraft(lead?.estimated_value || "");
    setFollowUpDraft(lead?.follow_up_date || "");
    setNotesDraft(lead?.admin_notes || "");
    setCopied(false);
  }, []);

  const refreshInbox = useCallback(async (silent = false) => {
    try {
      const res = await fetch("/api/admin/enquiries", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.mode) setStorageMode(data.mode);
      if (Array.isArray(data.enquiries)) {
        if (silent && data.enquiries.length > seenCountRef.current && soundEnabledRef.current) {
          playSoftChime();
        }
        seenCountRef.current = data.enquiries.length;
        setEnquiries(data.enquiries);
        if (!silent) setToast({ kind: "ok", text: "Inbox refreshed." });
      }
    } catch {
      if (!silent) setToast({ kind: "error", text: "Could not refresh inbox." });
    }
  }, []);

  useEffect(() => {
    const initTimer = window.setTimeout(() => {
      setTodayIso(new Date().toISOString().slice(0, 10));
      refreshInbox(true);
    }, 0);

    const supabase = createBrowserSupabaseClient();
    let channel = null;
    if (supabase) {
      channel = supabase
        .channel("zevo-enquiries-live")
        .on(
          "postgres_changes",
          { event: "INSERT", schema: "public", table: "enquiries" },
          (payload) => {
            if (payload?.new) {
              setEnquiries((prev) => {
                const next = [payload.new, ...prev.filter((r) => r.id !== payload.new.id)];
                seenCountRef.current = next.length;
                return next;
              });
              if (soundEnabledRef.current) playSoftChime();
              setToast({ kind: "ok", text: `New enquiry from ${payload.new.name}!` });
            }
          }
        )
        .subscribe();
    }

    const timer = window.setInterval(() => refreshInbox(true), 20000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(timer);
      if (channel && supabase) supabase.removeChannel(channel);
    };
  }, [refreshInbox]);

  const contactOccurrences = useMemo(() => {
    const map = new Map();
    for (const item of enquiries) {
      const key = normalizeContactKey(item);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [enquiries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (sourceFilter !== "all" && item.source !== sourceFilter) return false;
      if (priorityFilter !== "all" && (item.priority || "normal") !== priorityFilter) return false;
      if (followUpOnly && !item.follow_up_date) return false;
      if (!q) return true;
      return (
        item.name?.toLowerCase().includes(q) ||
        item.contact?.toLowerCase().includes(q) ||
        item.email?.toLowerCase().includes(q) ||
        item.brief?.toLowerCase().includes(q) ||
        item.admin_notes?.toLowerCase().includes(q) ||
        item.page_path?.toLowerCase().includes(q)
      );
    });
  }, [enquiries, statusFilter, sourceFilter, priorityFilter, followUpOnly, search]);

  const selected = useMemo(
    () => enquiries.find((e) => e.id === selectedId) || filtered[0] || null,
    [enquiries, selectedId, filtered]
  );

  const hasUnsavedChanges = Boolean(
    selected &&
      (statusDraft !== (selected.status || "new") ||
        priorityDraft !== (selected.priority || "normal") ||
        valueDraft !== (selected.estimated_value || "") ||
        followUpDraft !== (selected.follow_up_date || "") ||
        notesDraft !== (selected.admin_notes || ""))
  );

  const selectLead = (lead) => {
    if (hasUnsavedChanges && selected && lead.id !== selected.id) {
      const proceed = window.confirm(
        `You have unsaved CRM notes or fields for "${selected.name}". Switch without saving?`
      );
      if (!proceed) return;
    }
    setSelectedId(lead.id);
    applyDraftsFromLead(lead);
  };

  const counts = useMemo(
    () => ({
      total: enquiries.length,
      unread: enquiries.filter((e) => e.status === "new").length,
      active: enquiries.filter((e) => e.status === "contacted" || e.status === "qualified").length,
      urgent: enquiries.filter(
        (e) => (e.priority === "urgent" || e.priority === "high") && e.status !== "won" && e.status !== "archived"
      ).length,
      won: enquiries.filter((e) => e.status === "won").length,
    }),
    [enquiries]
  );

  const filteredNewIds = useMemo(
    () => filtered.filter((item) => item.status === "new").map((item) => item.id),
    [filtered]
  );

  const handleSaveLead = useCallback(() => {
    if (!selected) return;
    setToast(null);
    startTransition(async () => {
      const res = await updateEnquiryAction(selected.id, {
        status: statusDraft,
        priority: priorityDraft,
        estimated_value: valueDraft,
        follow_up_date: followUpDraft,
        admin_notes: notesDraft,
      });
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setEnquiries((prev) => prev.map((r) => (r.id === selected.id ? res.enquiry : r)));
      applyDraftsFromLead(res.enquiry);
      setToast({ kind: "ok", text: `Saved changes for ${res.enquiry.name || selected.name}.` });
    });
  }, [selected, statusDraft, priorityDraft, valueDraft, followUpDraft, notesDraft, applyDraftsFromLead]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s" && viewTab === "inbox" && selected) {
        e.preventDefault();
        handleSaveLead();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewTab, selected, handleSaveLead]);

  const handleQuickStageChange = (nextStatus) => {
    if (!selected || selected.status === nextStatus) return;
    const prevLead = selected;
    setStatusDraft(nextStatus);
    setEnquiries((prev) =>
      prev.map((r) => (r.id === prevLead.id ? { ...r, status: nextStatus } : r))
    );
    setToast(null);
    startTransition(async () => {
      const res = await updateEnquiryAction(prevLead.id, { status: nextStatus });
      if (!res.ok) {
        setEnquiries((prev) => prev.map((r) => (r.id === prevLead.id ? prevLead : r)));
        setStatusDraft(prevLead.status || "new");
        setToast({ kind: "error", text: res.error });
        return;
      }
      setEnquiries((prev) => prev.map((r) => (r.id === prevLead.id ? res.enquiry : r)));
      setToast({
        kind: "ok",
        text: `Moved ${prevLead.name} to ${STATUS_LABELS[nextStatus]?.label || nextStatus}.`,
      });
    });
  };

  const handleBulkMarkContacted = () => {
    if (filteredNewIds.length === 0) return;
    setToast(null);
    startTransition(async () => {
      const res = await bulkUpdateEnquiryStatusAction(filteredNewIds, "contacted");
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      const updatedMap = new Map((res.updated || []).map((u) => [u.id, u]));
      setEnquiries((prev) => prev.map((r) => updatedMap.get(r.id) || r));
      if (selected && updatedMap.has(selected.id)) {
        setStatusDraft("contacted");
      }
      setToast({
        kind: "ok",
        text: `Marked ${updatedMap.size} new ${updatedMap.size === 1 ? "lead" : "leads"} as Contacted.`,
      });
    });
  };

  const handleCreateManualLead = (e) => {
    e.preventDefault();
    setToast(null);
    startTransition(async () => {
      const res = await createManualEnquiryAction(manualForm);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setEnquiries((prev) => [res.enquiry, ...prev]);
      seenCountRef.current += 1;
      setSelectedId(res.enquiry.id);
      applyDraftsFromLead(res.enquiry);
      setManualForm({
        name: "",
        contact: "",
        priority: "normal",
        estimated_value: "",
        follow_up_date: "",
        services: [],
        brief: "",
      });
      setShowManualModal(false);
      setToast({ kind: "ok", text: `Logged lead for ${res.enquiry.name}.` });
    });
  };

  const handleDeleteLead = (lead) => {
    if (!window.confirm(`Delete the enquiry from "${lead.name}"? This can't be undone.`)) return;
    startTransition(async () => {
      const res = await deleteEnquiryAction(lead.id);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      const remaining = enquiries.filter((r) => r.id !== lead.id);
      setEnquiries(remaining);
      seenCountRef.current = remaining.length;
      if (selectedId === lead.id && remaining[0]) {
        setSelectedId(remaining[0].id);
        applyDraftsFromLead(remaining[0]);
      }
      setToast({ kind: "ok", text: `Deleted the enquiry from ${lead.name}.` });
    });
  };

  const handleExportCsv = () => {
    const header = [
      "Date",
      "Name",
      "Contact",
      "Source",
      "Status",
      "Priority",
      "Estimated Value",
      "Follow-Up Date",
      "Services",
      "Page",
      "Brief",
      "Notes",
    ];
    const rows = filtered.map((e) => [
      csvCell(formatDateTime(e.created_at)),
      csvCell(e.name),
      csvCell(e.contact),
      csvCell(SOURCE_LABELS[e.source] || e.source),
      csvCell(STATUS_LABELS[e.status]?.label || e.status),
      csvCell((PRIORITY_LABELS[e.priority || "normal"] || PRIORITY_LABELS.normal).label),
      csvCell(e.estimated_value || ""),
      csvCell(e.follow_up_date || ""),
      csvCell((e.services || []).map(serviceLabel).join(" | ")),
      csvCell(e.page_path || "/"),
      csvCell(e.brief || ""),
      csvCell(e.admin_notes || ""),
    ]);
    // The byte-order mark tells Excel the file is UTF-8 (₹ and names stay readable)
    const csv = String.fromCharCode(0xfeff) + [header.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zevo-crm-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveCaptureSettings = (e) => {
    e.preventDefault();
    setToast(null);
    startTransition(async () => {
      const res = await updateSiteSettingsAction(settings);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setSettings(res.settings);
      setToast({ kind: "ok", text: "Lead capture widget & WhatsApp pre-capture settings saved." });
    });
  };

  const selectedEmail = selected ? selected.email || findEmail(selected.contact) : null;
  const selectedPhoneDigits =
    selected && (selected.phone || hasPhone(selected.contact))
      ? String(selected.phone || selected.contact).replace(/\D/g, "")
      : "";
  const waReplyUrl = selectedPhoneDigits
    ? whatsappLink(
        `Hi ${selected.name}, thanks for reaching out to ${settings?.brand_name || "Zevo Technologies"}.`,
        selectedPhoneDigits
      )
    : null;

  const activeFilters =
    statusFilter !== "all" || sourceFilter !== "all" || priorityFilter !== "all" || followUpOnly || search.trim() !== "";

  return (
    <div className="adm-stack">
      <div className="adm-header">
        <div>
          <div className="adm-row" style={{ gap: 10 }}>
            <h1 className="adm-title">CRM &amp; Enquiries</h1>
            {storageMode && (
              <span className="adm-pill adm-pill--neutral" style={{ fontSize: 11 }}>
                {storageMode === "local" ? "Local Mode" : "Supabase Realtime"}
              </span>
            )}
          </div>
          <p className="adm-subtitle">
            Track website enquiries, callbacks, quotes, and manual calls across your pipeline with full history.
          </p>
        </div>
        <div className="adm-row">
          <div className="adm-segment">
            <button type="button" className={viewTab === "inbox" ? "is-active" : ""} onClick={() => setViewTab("inbox")}>
              Pipeline ({counts.total})
            </button>
            <button type="button" className={viewTab === "settings" ? "is-active" : ""} onClick={() => setViewTab("settings")}>
              <Settings2 size={13} style={{ display: "inline", marginRight: 4 }} />
              Lead Widgets
            </button>
          </div>
          {viewTab === "inbox" && (
            <>
              <button
                type="button"
                className="adm-btn"
                title={soundEnabled ? "Mute new-lead chime" : "Enable gentle sound chime for new leads"}
                onClick={() => setSoundEnabled((v) => !v)}
              >
                {soundEnabled ? <Bell size={14} /> : <BellOff size={14} />}
              </button>
              <button type="button" className="adm-btn" onClick={() => refreshInbox(false)}>
                <RefreshCw size={14} />
                <span>Refresh</span>
              </button>
              <button type="button" className="adm-btn" onClick={handleExportCsv}>
                <Download size={14} />
                <span>CSV</span>
              </button>
              <button type="button" className="adm-btn adm-btn-primary" onClick={() => setShowManualModal(true)}>
                <Plus size={14} />
                <span>Log Lead</span>
              </button>
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
          {toast.text}
        </div>
      )}

      {viewTab === "inbox" ? (
        <>
          <div className="adm-kpi-grid">
            <div className="adm-card">
              <div className="adm-hint">Total Leads</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>{counts.total}</div>
            </div>
            <div className="adm-card">
              <div className="adm-hint">New Unread</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4, color: "var(--adm-primary)" }}>
                {counts.unread}
              </div>
            </div>
            <div className="adm-card">
              <div className="adm-hint">Active / Priority</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4 }}>
                {counts.active}
                {counts.urgent > 0 && (
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#c2410c", marginLeft: 8 }}>
                    ({counts.urgent} priority)
                  </span>
                )}
              </div>
            </div>
            <div className="adm-card">
              <div className="adm-hint">Won Projects</div>
              <div style={{ fontSize: 26, fontWeight: 800, marginTop: 4, color: "var(--adm-success)" }}>
                {counts.won}
              </div>
            </div>
          </div>

          <div className="adm-card adm-row" style={{ justifyContent: "space-between" }}>
            <div className="adm-row" style={{ flex: 1 }}>
              <input
                type="text"
                className="adm-input"
                style={{ maxWidth: 280 }}
                placeholder="Search name, phone, email, notes..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                type="button"
                className={`adm-btn adm-btn-sm ${followUpOnly ? "adm-btn-primary" : ""}`}
                onClick={() => setFollowUpOnly((v) => !v)}
              >
                <Calendar size={13} />
                <span>Follow-ups</span>
              </button>
              {activeFilters && (
                <button
                  type="button"
                  className="adm-btn adm-btn-ghost adm-btn-sm"
                  onClick={() => {
                    setStatusFilter("all");
                    setSourceFilter("all");
                    setPriorityFilter("all");
                    setFollowUpOnly(false);
                    setSearch("");
                  }}
                >
                  Clear Filters
                </button>
              )}
            </div>
            <div className="adm-row">
              {filteredNewIds.length > 0 && (
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  disabled={pending}
                  onClick={handleBulkMarkContacted}
                >
                  <CheckCheck size={13} />
                  <span>
                    Mark {filteredNewIds.length} new as contacted
                  </span>
                </button>
              )}
              <select
                className="adm-select"
                style={{ width: "auto" }}
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
              >
                <option value="all">All Priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="normal">Normal</option>
              </select>
              <select
                className="adm-select"
                style={{ width: "auto" }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Stages</option>
                {PIPELINE_STAGES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
              <select
                className="adm-select"
                style={{ width: "auto" }}
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
              >
                <option value="all">All Sources</option>
                {Object.entries(SOURCE_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>{label}</option>
                ))}
              </select>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="adm-card" style={{ textAlign: "center", padding: 38 }}>
              <strong>No enquiries match this filter yet.</strong>
              <p className="adm-hint" style={{ marginTop: 6 }}>
                Submit an enquiry on{" "}
                <a href="/#contact" target="_blank" rel="noopener noreferrer" style={{ color: "var(--adm-primary)" }}>
                  the live site
                </a>{" "}
                or click <strong>Log Lead</strong> to add a referral or phone call manually.
              </p>
            </div>
          ) : (
            <div className="adm-crm-split">
              {/* Lead List */}
              <div className="adm-stack" style={{ gap: 8 }}>
                {filtered.map((lead) => {
                  const st = STATUS_LABELS[lead.status] || STATUS_LABELS.new;
                  const pr = PRIORITY_LABELS[lead.priority || "normal"] || PRIORITY_LABELS.normal;
                  const repeatCount = contactOccurrences.get(normalizeContactKey(lead)) || 1;
                  const active = selected?.id === lead.id;
                  const dueOverdue =
                    todayIso &&
                    lead.follow_up_date &&
                    lead.follow_up_date <= todayIso &&
                    lead.status !== "won" &&
                    lead.status !== "archived";

                  return (
                    <button
                      key={lead.id}
                      type="button"
                      className={`adm-card adm-stack adm-lead-card ${active ? "is-active" : ""}`}
                      onClick={() => selectLead(lead)}
                    >
                      <div className="adm-row" style={{ justifyContent: "space-between", width: "100%" }}>
                        <div className="adm-row" style={{ gap: 6 }}>
                          <strong style={{ fontSize: 14 }}>{lead.name}</strong>
                          {repeatCount > 1 && (
                            <span className="adm-pill adm-pill--draft" style={{ fontSize: 10 }}>
                              Repeat &times;{repeatCount}
                            </span>
                          )}
                        </div>
                        <div className="adm-row" style={{ gap: 5 }}>
                          {(lead.priority === "urgent" || lead.priority === "high") && (
                            <span className={`adm-pill ${pr.pill}`} style={{ fontSize: 10 }}>
                              {pr.label}
                            </span>
                          )}
                          <span className={`adm-pill ${st.pill}`}>{st.label}</span>
                        </div>
                      </div>

                      <div className="adm-row" style={{ justifyContent: "space-between", width: "100%" }}>
                        <span style={{ fontSize: 12.5, color: "var(--adm-text-muted)" }}>{lead.contact}</span>
                        {lead.estimated_value && (
                          <strong style={{ fontSize: 12, color: "var(--adm-primary)" }}>
                            {lead.estimated_value}
                          </strong>
                        )}
                      </div>

                      <div className="adm-row" style={{ justifyContent: "space-between", width: "100%", fontSize: 11.5 }}>
                        <div className="adm-row" style={{ gap: 6 }}>
                          <span className="adm-pill adm-pill--neutral">
                            {SOURCE_LABELS[lead.source] || lead.source}
                          </span>
                          {lead.follow_up_date && (
                            <span
                              className={`adm-pill ${dueOverdue ? "adm-pill--urgent" : "adm-pill--neutral"}`}
                              style={{ fontSize: 10.5 }}
                            >
                              {dueOverdue ? "Due: " : "Follow-up: "}
                              {lead.follow_up_date}
                            </span>
                          )}
                        </div>
                        <span className="adm-hint">
                          {formatDateTime(lead.created_at)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Detail Inspector */}
              {selected && (
                <div className="adm-card adm-stack" style={{ gap: 14, position: "sticky", top: 20 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between" }}>
                    <div>
                      <div className="adm-row" style={{ gap: 8 }}>
                        <h2 style={{ fontSize: 19, fontWeight: 800 }}>{selected.name}</h2>
                        {hasUnsavedChanges && (
                          <span className="adm-pill adm-pill--unsaved">Unsaved changes</span>
                        )}
                      </div>
                      <div className="adm-row" style={{ marginTop: 4 }}>
                        <code style={{ fontSize: 13 }}>{selected.contact}</code>
                        <button
                          type="button"
                          className="adm-btn adm-btn-ghost adm-btn-sm"
                          title="Copy contact"
                          onClick={() => {
                            navigator.clipboard?.writeText(selected.contact);
                            setCopied(true);
                          }}
                        >
                          {copied ? <Check size={13} /> : <Copy size={13} />}
                        </button>
                      </div>
                    </div>

                    <div className="adm-row">
                      {waReplyUrl && (
                        <a
                          href={waReplyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="adm-btn adm-btn-primary adm-btn-sm"
                        >
                          <MessageSquare size={13} />
                          <span>WhatsApp</span>
                          <ExternalLink size={11} />
                        </a>
                      )}
                      {selectedEmail && (
                        <a href={`mailto:${selectedEmail}`} className="adm-btn adm-btn-sm">
                          <Mail size={13} />
                          <span>Email</span>
                        </a>
                      )}
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => handleDeleteLead(selected)}
                        title="Delete lead"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* 1-Click Pipeline Stage Switcher */}
                  <div className="adm-field">
                    <label className="adm-label">Pipeline Stage (1-Click)</label>
                    <div className="adm-stage-bar">
                      {PIPELINE_STAGES.map((stage) => (
                        <button
                          key={stage.value}
                          type="button"
                          className={`adm-stage-btn ${statusDraft === stage.value ? "is-active" : ""}`}
                          onClick={() => handleQuickStageChange(stage.value)}
                          disabled={pending}
                        >
                          {stage.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {Array.isArray(selected.services) && selected.services.length > 0 && (
                    <div className="adm-row">
                      <span className="adm-label">Interested in:</span>
                      {selected.services.map((svc) => (
                        <span key={svc} className="adm-pill adm-pill--published" style={{ fontSize: 11 }}>
                          {serviceLabel(svc)}
                        </span>
                      ))}
                    </div>
                  )}

                  {selected.brief && (
                    <div className="adm-card" style={{ padding: 12, background: "var(--adm-bg)" }}>
                      <div className="adm-label" style={{ marginBottom: 4 }}>Project Brief / Message</div>
                      <div style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{selected.brief}</div>
                    </div>
                  )}

                  {selected.estimate_meta && (
                    <div className="adm-card" style={{ padding: 12, background: "var(--adm-bg)" }}>
                      <div className="adm-label" style={{ marginBottom: 6 }}>Cost Estimator Selection</div>
                      <div className="adm-grid-3" style={{ fontSize: 12.5 }}>
                        <div>
                          <span className="adm-hint">Type</span>
                          <div style={{ fontWeight: 700 }}>{selected.estimate_meta.category}</div>
                        </div>
                        <div>
                          <span className="adm-hint">Launch Window</span>
                          <div style={{ fontWeight: 700 }}>{selected.estimate_meta.launchWindow}</div>
                        </div>
                        <div>
                          <span className="adm-hint">Indicator</span>
                          <div style={{ fontWeight: 700 }}>{selected.estimate_meta.rangeHint}</div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Visitor Browsing Journey Context (none for leads logged by hand) */}
                  {selected.source === "manual" ? (
                    <p className="adm-hint" style={{ margin: 0 }}>
                      You logged this lead yourself, so there is no website visit to show.
                    </p>
                  ) : (
                  <div className="adm-card adm-stack" style={{ padding: 12, gap: 6, background: "var(--adm-bg)" }}>
                    <div className="adm-label">Visitor Context &amp; Journey</div>
                    <div className="adm-grid-2" style={{ fontSize: 12 }}>
                      <div>
                        <span className="adm-hint">Submitted on: </span>
                        <code>{selected.page_path || "/"}</code>
                      </div>
                      <div>
                        <span className="adm-hint">Device: </span>
                        <strong>{selected.journey?.device || (selected.source === "manual" ? "Manual entry" : "unknown")}</strong>
                      </div>
                      <div>
                        <span className="adm-hint">Referrer / UTM: </span>
                        <span>
                          {selected.journey?.utmSource ||
                            selected.journey?.referrer ||
                            "Direct visit"}
                        </span>
                      </div>
                      <div>
                        <span className="adm-hint">Cube Faces Explored: </span>
                        <span>
                          {Array.isArray(selected.journey?.facesClicked) && selected.journey.facesClicked.length
                            ? selected.journey.facesClicked.join(", ")
                            : "Default"}
                        </span>
                      </div>
                    </div>
                    {Array.isArray(selected.journey?.pagesVisited) && selected.journey.pagesVisited.length > 0 && (
                      <div style={{ fontSize: 12 }}>
                        <span className="adm-hint">Pages visited: </span>
                        <code>{selected.journey.pagesVisited.join(" → ")}</code>
                      </div>
                    )}
                  </div>
                  )}

                  {/* CRM Priority, Deal Value, Follow-up Date & Save */}
                  <div className="adm-grid-3">
                    <div className="adm-field">
                      <label className="adm-label">Priority</label>
                      <select
                        className="adm-select"
                        value={priorityDraft}
                        onChange={(e) => setPriorityDraft(e.target.value)}
                      >
                        <option value="normal">Normal</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                      </select>
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Estimated Value</label>
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="e.g. ₹2,50,000"
                        value={valueDraft}
                        onChange={(e) => setValueDraft(e.target.value)}
                      />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Follow-Up Date</label>
                      <input
                        type="date"
                        className="adm-input"
                        value={followUpDraft}
                        onChange={(e) => setFollowUpDraft(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="adm-field">
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <label className="adm-label">Internal Team Notes (Ctrl/Cmd+S to save)</label>
                      <button
                        type="button"
                        className="adm-btn adm-btn-primary adm-btn-sm"
                        disabled={pending}
                        onClick={handleSaveLead}
                      >
                        <Save size={13} />
                        <span>{pending ? "Saving..." : "Save Changes"}</span>
                      </button>
                    </div>
                    <textarea
                      className="adm-textarea"
                      placeholder="Call summary, quoted scope, next steps..."
                      value={notesDraft}
                      onChange={(e) => setNotesDraft(e.target.value)}
                    />
                  </div>

                  {/* Activity History Timeline */}
                  <div className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ gap: 6 }}>
                      <Clock size={13} />
                      <span className="adm-label">Activity Timeline</span>
                    </div>
                    <div className="adm-timeline">
                      {(Array.isArray(selected.activity_log) && selected.activity_log.length > 0
                        ? [...selected.activity_log].reverse()
                        : [{ at: selected.created_at, text: "Lead recorded in inbox" }]
                      ).map((entry, idx) => (
                        <div key={`${entry.at}-${idx}`} className="adm-timeline-item">
                          <span>{entry.text}</span>
                          <span className="adm-hint" style={{ fontSize: 11 }}>
                            {formatDateTime(entry.at)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <form className="adm-card adm-stack" onSubmit={handleSaveCaptureSettings}>
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <h2 className="adm-card-title">On-Site Lead Capture &amp; WhatsApp Pre-Capture</h2>
            <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
              <Save size={14} />
              <span>{pending ? "Saving..." : "Save Settings"}</span>
            </button>
          </div>

          <div className="adm-stack" style={{ gap: 10 }}>
            <label className="adm-row" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={leadCfg.enabled !== false}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    lead_capture: { ...leadCfg, enabled: e.target.checked },
                  }))
                }
              />
              Show floating Quick Callback &amp; Cost Estimator button across public pages
            </label>
            <label className="adm-row" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={leadCfg.estimatorEnabled !== false}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    lead_capture: { ...leadCfg, estimatorEnabled: e.target.checked },
                  }))
                }
              />
              Include Project Cost &amp; Timeline Estimator tab inside floating widget
            </label>
            <label className="adm-row" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={leadCfg.requireWhatsAppPreCapture !== false}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    lead_capture: { ...leadCfg, requireWhatsAppPreCapture: e.target.checked },
                  }))
                }
              />
              Ask for Name + Phone before &quot;Quick Chat on WhatsApp&quot; redirects (logs lead into Inbox first)
            </label>
          </div>

          <div className="adm-grid-2">
            <div className="adm-field">
              <label className="adm-label">Floating Pill Button Label</label>
              <input
                type="text"
                className="adm-input"
                value={leadCfg.pillLabel || ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    lead_capture: { ...leadCfg, pillLabel: e.target.value },
                  }))
                }
              />
            </div>
            <div className="adm-field">
              <label className="adm-label">Drawer Heading</label>
              <input
                type="text"
                className="adm-input"
                value={leadCfg.heading || ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    lead_capture: { ...leadCfg, heading: e.target.value },
                  }))
                }
              />
            </div>
          </div>
        </form>
      )}

      {showManualModal && (
        <div
          className="adm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Log a lead"
          onClick={() => setShowManualModal(false)}
        >
          <div className="adm-modal adm-stack" onClick={(e) => e.stopPropagation()}>
            <div className="adm-row" style={{ justifyContent: "space-between" }}>
              <h2 className="adm-card-title">Log Manual Lead</h2>
              <button
                type="button"
                className="adm-btn adm-btn-ghost adm-btn-sm"
                onClick={() => setShowManualModal(false)}
              >
                <X size={15} />
              </button>
            </div>
            <form className="adm-stack" onSubmit={handleCreateManualLead}>
              <div className="adm-grid-2">
                <div className="adm-field">
                  <label className="adm-label">Client Name</label>
                  <input
                    type="text"
                    required
                    className="adm-input"
                    placeholder="e.g. Aarav Mehta"
                    value={manualForm.name}
                    onChange={(e) => setManualForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Phone or Email</label>
                  <input
                    type="text"
                    required
                    className="adm-input"
                    placeholder="+91 98... or email@company.com"
                    value={manualForm.contact}
                    onChange={(e) => setManualForm((f) => ({ ...f, contact: e.target.value }))}
                  />
                </div>
              </div>

              <div className="adm-grid-3">
                <div className="adm-field">
                  <label className="adm-label">Priority</label>
                  <select
                    className="adm-select"
                    value={manualForm.priority}
                    onChange={(e) => setManualForm((f) => ({ ...f, priority: e.target.value }))}
                  >
                    <option value="normal">Normal</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div className="adm-field">
                  <label className="adm-label">Estimated Value</label>
                  <input
                    type="text"
                    className="adm-input"
                    placeholder="e.g. ₹1,80,000"
                    value={manualForm.estimated_value}
                    onChange={(e) => setManualForm((f) => ({ ...f, estimated_value: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Follow-Up Date</label>
                  <input
                    type="date"
                    className="adm-input"
                    value={manualForm.follow_up_date}
                    onChange={(e) => setManualForm((f) => ({ ...f, follow_up_date: e.target.value }))}
                  />
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label">Services Interested</label>
                <div className="adm-row" style={{ gap: 6 }}>
                  {serviceChoices.map((svc) => {
                    const checked = manualForm.services.includes(svc.id);
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        aria-pressed={checked}
                        className={`adm-btn adm-btn-sm ${checked ? "adm-btn-primary" : ""}`}
                        onClick={() =>
                          setManualForm((f) => ({
                            ...f,
                            services: checked
                              ? f.services.filter((s) => s !== svc.id)
                              : [...f.services, svc.id],
                          }))
                        }
                      >
                        {svc.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label">Call Notes / Brief</label>
                <textarea
                  className="adm-textarea"
                  placeholder="Context from phone call, WhatsApp chat, or referral..."
                  value={manualForm.brief}
                  onChange={(e) => setManualForm((f) => ({ ...f, brief: e.target.value }))}
                />
              </div>

              <div className="adm-row" style={{ justifyContent: "flex-end" }}>
                <button type="button" className="adm-btn" onClick={() => setShowManualModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
                  <Plus size={14} />
                  <span>{pending ? "Logging..." : "Log Lead"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
