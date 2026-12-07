"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, FilePlus2, Globe, Pencil, Sparkles, Trash2 } from "lucide-react";
import {
  createPageAction,
  deletePageAction,
  duplicatePageAction,
  quickTogglePageStatusAction,
} from "@/app/admin/actions";
import { DEFAULT_DIE_FACE_COLORS, PAGE_STARTER_TEMPLATES } from "@/lib/cms/defaults";
import { useEscapeKey } from "@/lib/useEscapeKey";

const TYPE_GROUPS = [
  { key: "main", title: "Core Pages", types: ["home", "services_index", "work_index"] },
  { key: "services", title: "Service Pages", types: ["service_detail"] },
  { key: "work", title: "Our Work Case Studies", types: ["work_detail"] },
  { key: "custom", title: "Designer & Custom Pages", types: ["custom"] },
];

const STARTER_OPTIONS = [
  {
    id: "empty",
    title: "Pure Blank Canvas",
    badge: "FROM ZERO",
    description: "Start completely empty with zero preset blocks and assemble your own layout from scratch.",
    page_type: "custom",
    die_config: { layout: "home", defaultFace: 0 },
  },
  ...PAGE_STARTER_TEMPLATES,
];

export default function PagesDashboard({ initialPages = [] }) {
  const router = useRouter();
  const [pages, setPages] = useState(initialPages);
  const [showCreate, setShowCreate] = useState(false);
  useEscapeKey(showCreate, () => setShowCreate(false));
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [starterId, setStarterId] = useState("designer_launch");
  const [newType, setNewType] = useState("custom");
  const [dieLayout, setDieLayout] = useState("home");
  const [defaultFace, setDefaultFace] = useState(1);
  const [newStatus, setNewStatus] = useState("draft");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();

  const pageStats = useMemo(
    () => ({
      total: pages.length,
      published: pages.filter((p) => p.status === "published").length,
      drafts: pages.filter((p) => p.status !== "published").length,
    }),
    [pages]
  );

  const visiblePages = useMemo(() => {
    const q = search.trim().toLowerCase();
    return pages.filter((p) => {
      if (statusFilter === "published" && p.status !== "published") return false;
      if (statusFilter === "draft" && p.status === "published") return false;
      if (!q) return true;
      return p.title?.toLowerCase().includes(q) || p.slug?.toLowerCase().includes(q);
    });
  }, [pages, search, statusFilter]);

  const handleTitleChange = (val) => {
    setNewTitle(val);
    const clean = val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const prefix = newType === "service_detail" ? "/services/" : newType === "work_detail" ? "/work/" : "/";
    setNewSlug(clean ? `${prefix}${clean}` : prefix);
  };

  const handleStarterSelect = (kit) => {
    setStarterId(kit.id);
    setNewType(kit.page_type);
    setDieLayout(kit.die_config?.layout || "home");
    setDefaultFace(kit.die_config?.defaultFace ?? 0);
    const clean = newTitle
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    const prefix =
      kit.page_type === "service_detail" ? "/services/" : kit.page_type === "work_detail" ? "/work/" : "/";
    setNewSlug(clean ? `${prefix}${clean}` : prefix);
  };

  const handleCreate = (e) => {
    e.preventDefault();
    setToast(null);
    startTransition(async () => {
      const res = await createPageAction({
        title: newTitle,
        slug: newSlug,
        page_type: newType,
        status: newStatus,
        starterKit: starterId,
        die_config: {
          layout: dieLayout,
          defaultFace: Number(defaultFace || 0),
        },
      });
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setShowCreate(false);
      setNewTitle("");
      setNewSlug("");
      router.push(`/admin/pages/${res.page.id}`);
    });
  };

  const handleDuplicate = (pageId) => {
    setToast(null);
    startTransition(async () => {
      const res = await duplicatePageAction(pageId);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setPages((prev) => [...prev, res.page]);
      setToast({ kind: "ok", text: `Duplicated as draft (${res.page.slug}).` });
    });
  };

  const handleDelete = (page) => {
    if (!window.confirm(`Delete "${page.title}" (${page.slug})? This cannot be undone.`)) return;
    setToast(null);
    startTransition(async () => {
      const res = await deletePageAction(page.id);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setPages((prev) => prev.filter((p) => p.id !== page.id));
      setToast({ kind: "ok", text: `Deleted ${page.title}.` });
    });
  };

  const handleQuickToggleStatus = (page) => {
    const nextStatus = page.status === "published" ? "draft" : "published";
    setToast(null);
    startTransition(async () => {
      const res = await quickTogglePageStatusAction(page.id, nextStatus);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setPages((prev) => prev.map((p) => (p.id === page.id ? res.page : p)));
      setToast({
        kind: "ok",
        text: `${res.page.title} is now ${nextStatus === "published" ? "Published" : "Draft"}.`,
      });
    });
  };

  return (
    <div className="adm-stack">
      <div className="adm-header">
        <div>
          <h1 className="adm-title">Pages</h1>
          <p className="adm-subtitle">
            Edit any existing page or design an entirely new page from scratch with photos, animations, and 3D cube choreography.
          </p>
        </div>
        <button type="button" className="adm-btn adm-btn-primary" onClick={() => setShowCreate(true)}>
          <FilePlus2 size={16} />
          <span>New Designer Page</span>
        </button>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
          {toast.text}
        </div>
      )}

      <div className="adm-kpi-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div className="adm-card">
          <div className="adm-hint">Total Pages</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{pageStats.total}</div>
        </div>
        <div className="adm-card">
          <div className="adm-hint">Published Live</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4, color: "var(--adm-success)" }}>
            {pageStats.published}
          </div>
        </div>
        <div className="adm-card">
          <div className="adm-hint">Drafts</div>
          <div style={{ fontSize: 24, fontWeight: 800, marginTop: 4 }}>{pageStats.drafts}</div>
        </div>
      </div>

      <div className="adm-card adm-row" style={{ justifyContent: "space-between" }}>
        <input
          type="text"
          className="adm-input"
          style={{ maxWidth: 320 }}
          placeholder="Search page title or URL (/services/...)"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="adm-segment">
          <button type="button" className={statusFilter === "all" ? "is-active" : ""} onClick={() => setStatusFilter("all")}>
            All ({pageStats.total})
          </button>
          <button type="button" className={statusFilter === "published" ? "is-active" : ""} onClick={() => setStatusFilter("published")}>
            Published ({pageStats.published})
          </button>
          <button type="button" className={statusFilter === "draft" ? "is-active" : ""} onClick={() => setStatusFilter("draft")}>
            Drafts ({pageStats.drafts})
          </button>
        </div>
      </div>

      {visiblePages.length === 0 ? (
        <div className="adm-card" style={{ textAlign: "center", padding: 34 }}>
          <strong>No pages match your search or status filter.</strong>
        </div>
      ) : (
        TYPE_GROUPS.map((group) => {
          const rows = visiblePages.filter((p) => group.types.includes(p.page_type));
          if (rows.length === 0) return null;
          return (
            <div key={group.key} className="adm-stack" style={{ gap: 8 }}>
              <h2
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: "var(--adm-text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                }}
              >
                {group.title}
              </h2>
              <div className="adm-table-wrap">
                <table className="adm-table">
                  <thead>
                    <tr>
                      <th>Page</th>
                      <th>URL</th>
                      <th>Status</th>
                      <th style={{ textAlign: "right" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((page) => (
                      <tr key={page.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{page.title}</div>
                        </td>
                        <td>
                          <code style={{ fontSize: 12.5, color: "var(--adm-text-muted)" }}>{page.slug}</code>
                        </td>
                        <td>
                          <span className={`adm-pill ${page.status === "published" ? "adm-pill--published" : "adm-pill--draft"}`}>
                            {page.status === "published" ? "Published" : "Draft"}
                          </span>
                        </td>
                        <td>
                          <div className="adm-row" style={{ justifyContent: "flex-end" }}>
                            <Link href={`/admin/pages/${page.id}`} className="adm-btn adm-btn-primary adm-btn-sm">
                              <Pencil size={13} />
                              <span>Design</span>
                            </Link>
                            {!page.is_system && (
                              <button
                                type="button"
                                className="adm-btn adm-btn-sm"
                                disabled={pending}
                                onClick={() => handleQuickToggleStatus(page)}
                                title={page.status === "published" ? "Move back to draft" : "Publish live"}
                              >
                                <Globe size={13} />
                                <span>{page.status === "published" ? "Unpublish" : "Publish"}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className="adm-btn adm-btn-sm"
                              disabled={pending}
                              onClick={() => handleDuplicate(page.id)}
                            >
                              <Copy size={13} />
                              <span>Duplicate</span>
                            </button>
                            {page.status === "published" && (
                              <a
                                href={page.slug}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="adm-btn adm-btn-sm"
                                title="Open live page"
                              >
                                <ExternalLink size={13} />
                              </a>
                            )}
                            {!page.is_system && (
                              <button
                                type="button"
                                className="adm-btn adm-btn-danger adm-btn-sm"
                                disabled={pending}
                                onClick={() => handleDelete(page)}
                                title="Delete page"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      )}

      {showCreate && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Create new page">
          <form className="adm-modal adm-stack" style={{ maxWidth: 680 }} onSubmit={handleCreate}>
            <div className="adm-row" style={{ justifyContent: "space-between" }}>
              <div className="adm-row" style={{ gap: 8 }}>
                <Sparkles size={18} color="var(--adm-primary)" />
                <h2 className="adm-card-title" style={{ fontSize: 17 }}>
                  Create a Designer Page
                </h2>
              </div>
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setShowCreate(false)}>
                Close
              </button>
            </div>

            <div className="adm-field">
              <label className="adm-label">1. Choose a Starting Point</label>
              <div className="adm-grid-2" style={{ gap: 10 }}>
                {STARTER_OPTIONS.map((kit) => {
                  const selected = starterId === kit.id;
                  return (
                    <button
                      key={kit.id}
                      type="button"
                      className="adm-card"
                      onClick={() => handleStarterSelect(kit)}
                      style={{
                        textAlign: "left",
                        padding: 12,
                        borderColor: selected ? "var(--adm-primary)" : undefined,
                        background: selected ? "var(--adm-primary-soft)" : undefined,
                      }}
                    >
                      <div className="adm-row" style={{ justifyContent: "space-between", marginBottom: 4 }}>
                        <strong style={{ fontSize: 13.5 }}>{kit.title}</strong>
                        <span className="adm-pill adm-pill--neutral" style={{ fontSize: 10 }}>
                          {kit.badge}
                        </span>
                      </div>
                      <div className="adm-hint">{kit.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="adm-grid-2">
              <div className="adm-field">
                <label className="adm-label">2. Page Title</label>
                <input
                  type="text"
                  required
                  className="adm-input"
                  placeholder="e.g. Healthcare ERP"
                  value={newTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                />
              </div>

              <div className="adm-field">
                <label className="adm-label">URL Slug</label>
                <input
                  type="text"
                  required
                  className="adm-input"
                  placeholder="/healthcare-erp"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                />
              </div>
            </div>

            <div className="adm-grid-3">
              <div className="adm-field">
                <label className="adm-label">3D Cube Choreography</label>
                <select className="adm-select" value={dieLayout} onChange={(e) => setDieLayout(e.target.value)}>
                  <option value="home">Full Showcase (Follows every section L/R)</option>
                  <option value="article">Focused Article Rail (Hero + alternating)</option>
                </select>
              </div>

              <div className="adm-field">
                <label className="adm-label">Initial Cube Face</label>
                <select
                  className="adm-select"
                  value={defaultFace}
                  onChange={(e) => setDefaultFace(Number(e.target.value))}
                >
                  {DEFAULT_DIE_FACE_COLORS.map((f, idx) => (
                    <option key={f.id} value={idx}>
                      Face {f.id} · {f.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="adm-field">
                <label className="adm-label">Initial Status</label>
                <select className="adm-select" value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
                  <option value="draft">Draft (Preview only)</option>
                  <option value="published">Published (Live)</option>
                </select>
              </div>
            </div>

            <div className="adm-row" style={{ justifyContent: "flex-end", marginTop: 8 }}>
              <button type="button" className="adm-btn" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
                {pending ? "Creating..." : "Create & Open Designer"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
