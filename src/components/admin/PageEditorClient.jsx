"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useEscapeKey } from "@/lib/useEscapeKey";
import Link from "next/link";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  GripVertical,
  Monitor,
  Moon,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Sun,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import {
  addSectionAction,
  deleteSectionAction,
  listPageVersionsAction,
  reorderSectionsAction,
  restoreSectionVersionAction,
  toggleSectionVisibilityAction,
  updatePageMetaAction,
  updateSectionAction,
} from "@/app/admin/actions";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import SectionFieldsEditor from "@/components/admin/SectionFieldsEditor";
import { DEFAULT_DIE_FACE_COLORS, SECTION_TEMPLATES } from "@/lib/cms/defaults";
import { auditPageSeo } from "@/lib/cms/seo";
import { formatDateTime } from "@/lib/formatDate";

function SortableSectionRow({
  section,
  isSelected,
  onSelect,
  onToggleVisibility,
  onDelete,
}) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const sideLabel =
    section.layout_options?.contentSide === "right"
      ? "Right"
      : section.layout_options?.contentSide === "full"
        ? "Full"
        : "Left";

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`adm-sec-item ${isSelected ? "is-selected" : ""} ${section.is_visible ? "" : "is-hidden-sec"}`}
    >
      <span className="adm-drag-handle" {...attributes} {...listeners} title="Drag to reorder">
        <GripVertical size={15} />
      </span>

      <button
        type="button"
        style={{ flex: 1, textAlign: "left", display: "flex", flexDirection: "column", gap: 2 }}
        onClick={onSelect}
      >
        <span style={{ fontWeight: 700, fontSize: 13 }}>{section.label}</span>
        <span className="adm-hint">
          {section.section_type} · {sideLabel}
        </span>
      </button>

      <button
        type="button"
        className="adm-btn adm-btn-ghost adm-btn-sm"
        title={section.is_visible ? "Hide section" : "Show section"}
        onClick={onToggleVisibility}
      >
        {section.is_visible ? <Eye size={14} /> : <EyeOff size={14} />}
      </button>

      <button
        type="button"
        className="adm-btn adm-btn-ghost adm-btn-sm"
        title="Delete section"
        onClick={onDelete}
      >
        <Trash2 size={14} color="var(--adm-danger)" />
      </button>
    </div>
  );
}

export default function PageEditorClient({
  initialPage,
  initialAssets = [],
  siteSettings,
}) {
  const [page, setPage] = useState(initialPage);
  const [sections, setSections] = useState(initialPage.sections || []);
  const [versions, setVersions] = useState(initialPage.versions || []);
  const [mediaAssets, setMediaAssets] = useState(initialAssets);
  const [selectedId, setSelectedId] = useState(initialPage.sections?.[0]?.id || null);
  const [leftTab, setLeftTab] = useState("content"); // content | seo | history
  const [device, setDevice] = useState("desktop"); // desktop | mobile
  const [previewTheme, setPreviewTheme] = useState("auto"); // auto | light | dark
  const [previewKey, setPreviewKey] = useState(0);
  const [showAddModal, setShowAddModal] = useState(initialPage.sections?.length === 0);
  useEscapeKey(showAddModal, () => setShowAddModal(false));
  const [addSide, setAddSide] = useState("left");
  const [ogPickerOpen, setOgPickerOpen] = useState(false);
  const [dirtyIds, setDirtyIds] = useState([]);
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (dirtyIds.length > 0) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirtyIds.length]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const selectedSection = sections.find((s) => s.id === selectedId) || null;

  const seoAudit = useMemo(
    () => auditPageSeo({ page, sections, siteSettings }),
    [page, sections, siteSettings]
  );

  const previewUrl = useMemo(() => {
    const base = `/preview?pageId=${encodeURIComponent(page.id)}&v=${previewKey}`;
    return previewTheme === "auto" ? base : `${base}&theme=${previewTheme}`;
  }, [page.id, previewKey, previewTheme]);

  // Keep the History tab current after anything that adds a version
  const refreshVersions = async () => {
    try {
      const res = await listPageVersionsAction(page.id);
      if (res?.ok) setVersions(res.versions);
    } catch {
      // History is refreshed again on the next save or page load
    }
  };

  const handleSaveAll = () => {
    setToast(null);
    startTransition(async () => {
      const metaRes = await updatePageMetaAction(page.id, {
        title: page.title,
        slug: page.slug,
        status: page.status,
        seo: page.seo,
        die_config: page.die_config,
      });
      if (!metaRes.ok) {
        setToast({ kind: "error", text: metaRes.error });
        return;
      }
      setPage((prev) => ({ ...prev, ...metaRes.page }));

      const idsToSave = Array.from(
        new Set([...(selectedSection ? [selectedSection.id] : []), ...dirtyIds])
      );
      const savedSectionsMap = new Map();

      for (const secId of idsToSave) {
        const target = sections.find((s) => s.id === secId);
        if (!target) continue;
        const secRes = await updateSectionAction(target.id, target);
        if (!secRes.ok) {
          setToast({ kind: "error", text: `Failed saving "${target.label}": ${secRes.error}` });
          return;
        }
        savedSectionsMap.set(target.id, secRes.section);
      }

      if (savedSectionsMap.size > 0) {
        setSections((prev) => prev.map((s) => savedSectionsMap.get(s.id) || s));
      }

      setDirtyIds([]);
      setPreviewKey((k) => k + 1);
      await refreshVersions();
      setToast({
        kind: "ok",
        text:
          savedSectionsMap.size > 1
            ? `Saved page & all ${savedSectionsMap.size} edited sections live.`
            : "Saved & published live changes.",
      });
    });
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(sections, oldIndex, newIndex);
    setSections(reordered);

    startTransition(async () => {
      const res = await reorderSectionsAction(
        page.id,
        reordered.map((s) => s.id)
      );
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setPreviewKey((k) => k + 1);
      setToast({ kind: "ok", text: "Section order updated." });
    });
  };

  const handleToggleVisible = (sec) => {
    const nextVal = !sec.is_visible;
    setSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, is_visible: nextVal } : s)));
    startTransition(async () => {
      const res = await toggleSectionVisibilityAction(sec.id, nextVal);
      if (!res.ok) {
        // Put the eye icon back the way it was
        setSections((prev) => prev.map((s) => (s.id === sec.id ? { ...s, is_visible: !nextVal } : s)));
        setToast({ kind: "error", text: res.error });
        return;
      }
      setPreviewKey((k) => k + 1);
      setToast({
        kind: "ok",
        text: nextVal ? `"${sec.label}" is now shown to visitors.` : `"${sec.label}" is now hidden from visitors.`,
      });
    });
  };

  const handleDeleteSection = (sec) => {
    if (!window.confirm(`Remove "${sec.label}" from this page? You can restore it later from History.`)) return;
    startTransition(async () => {
      const res = await deleteSectionAction(sec.id);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      const next = sections.filter((s) => s.id !== sec.id);
      setSections(next);
      if (selectedId === sec.id) setSelectedId(next[0]?.id || null);
      setPreviewKey((k) => k + 1);
      await refreshVersions();
      setToast({ kind: "ok", text: `Removed "${sec.label}". Snapshot saved in History.` });
    });
  };

  const handleAddSection = (templateType) => {
    setShowAddModal(false);
    startTransition(async () => {
      const res = await addSectionAction(page.id, templateType, addSide);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setSections((prev) => [...prev, res.section]);
      setSelectedId(res.section.id);
      setLeftTab("content");
      setPreviewKey((k) => k + 1);
      setToast({
        kind: "ok",
        text:
          res.section.is_visible === false
            ? `Added ${res.section.label}. Visitors can't see it yet: edit its text, then press the eye icon to show it.`
            : `Added ${res.section.label} on the ${addSide} side.`,
      });
    });
  };

  const handleRestoreVersion = (version) => {
    startTransition(async () => {
      const res = await restoreSectionVersionAction(version.id);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setSections((prev) => {
        const exists = prev.some((s) => s.id === res.section.id);
        return exists
          ? prev.map((s) => (s.id === res.section.id ? res.section : s))
          : [...prev, res.section];
      });
      setSelectedId(res.section.id);
      setLeftTab("content");
      setPreviewKey((k) => k + 1);
      await refreshVersions();
      setToast({ kind: "ok", text: `Restored "${res.section.label}".` });
    });
  };

  const seoScoreBadgeClass =
    seoAudit.score >= 85 ? "adm-pill--published" : seoAudit.score >= 65 ? "adm-pill--draft" : "adm-pill--danger";

  return (
    <div className="adm-editor-shell">
      {/* Top Toolbar */}
      <header className="adm-editor-topbar">
        <div className="adm-row">
          <Link href="/admin" className="adm-btn adm-btn-sm">
            <ArrowLeft size={14} />
            <span>Pages</span>
          </Link>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15 }}>{page.title}</div>
            <div className="adm-hint">{page.slug}</div>
          </div>
          <select
            className="adm-select"
            style={{ width: "auto", padding: "5px 10px", fontSize: 12.5 }}
            value={page.status}
            onChange={(e) => setPage((prev) => ({ ...prev, status: e.target.value }))}
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>

        <div className="adm-row">
          <div className="adm-segment" title="Preview screen size">
            <button
              type="button"
              className={device === "desktop" ? "is-active" : ""}
              onClick={() => setDevice("desktop")}
            >
              <Monitor size={13} style={{ display: "inline", marginRight: 5 }} />
              Desktop
            </button>
            <button
              type="button"
              className={device === "mobile" ? "is-active" : ""}
              onClick={() => setDevice("mobile")}
            >
              <Smartphone size={13} style={{ display: "inline", marginRight: 5 }} />
              Mobile
            </button>
          </div>

          <div className="adm-segment" title="Preview Light or Dark mode">
            <button
              type="button"
              className={previewTheme === "auto" ? "is-active" : ""}
              onClick={() => setPreviewTheme("auto")}
            >
              Auto
            </button>
            <button
              type="button"
              className={previewTheme === "light" ? "is-active" : ""}
              onClick={() => setPreviewTheme("light")}
            >
              <Sun size={13} style={{ display: "inline", marginRight: 4 }} />
              Light
            </button>
            <button
              type="button"
              className={previewTheme === "dark" ? "is-active" : ""}
              onClick={() => setPreviewTheme("dark")}
            >
              <Moon size={13} style={{ display: "inline", marginRight: 4 }} />
              Dark
            </button>
          </div>

          {dirtyIds.length > 0 && (
            <span className="adm-pill adm-pill--unsaved" title="Click Save & Publish to save all edited sections">
              Unsaved edits ({dirtyIds.length})
            </span>
          )}

          <button
            type="button"
            className={`adm-pill ${seoScoreBadgeClass}`}
            onClick={() => setLeftTab("seo")}
            title="View SEO Audit"
          >
            SEO: {seoAudit.score}/100
          </button>

          {page.status === "published" && (
            <a href={page.slug} target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
              <ExternalLink size={13} />
              <span>Live</span>
            </a>
          )}

          <button
            type="button"
            className="adm-btn adm-btn-primary"
            disabled={pending}
            onClick={handleSaveAll}
          >
            <Save size={14} />
            <span>{pending ? "Saving..." : "Save & Publish"}</span>
          </button>
        </div>
      </header>

      {/* Split-Screen Workspace */}
      <div className="adm-editor-split">
        <div className="adm-editor-left">
          {toast && (
            <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
              {toast.text}
            </div>
          )}

          <div className="adm-segment" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr 1fr" }}>
            <button type="button" className={leftTab === "content" ? "is-active" : ""} onClick={() => setLeftTab("content")}>
              Content ({sections.length})
            </button>
            <button type="button" className={leftTab === "seo" ? "is-active" : ""} onClick={() => setLeftTab("seo")}>
              SEO & Page
            </button>
            <button type="button" className={leftTab === "history" ? "is-active" : ""} onClick={() => setLeftTab("history")}>
              History
            </button>
          </div>

          {leftTab === "content" && (
            <>
              <div className="adm-stack" style={{ gap: 8 }}>
                <DndContext
              id="page-sections"
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
                  <SortableContext items={sections.map((s) => s.id)} strategy={verticalListSortingStrategy}>
                    {sections.map((sec) => (
                      <SortableSectionRow
                        key={sec.id}
                        section={sec}
                        isSelected={sec.id === selectedId}
                        onSelect={() => setSelectedId(sec.id)}
                        onToggleVisibility={() => handleToggleVisible(sec)}
                        onDelete={() => handleDeleteSection(sec)}
                      />
                    ))}
                  </SortableContext>
                </DndContext>

                {sections.length === 0 && (
                  <div className="adm-card adm-stack" style={{ textAlign: "center", gap: 8, padding: 18 }}>
                    <strong style={{ fontSize: 13.5 }}>Blank Designer Canvas</strong>
                    <span className="adm-hint">Add any section below to build your page from scratch.</span>
                  </div>
                )}

                <button
                  type="button"
                  className="adm-btn"
                  style={{ width: "100%", borderStyle: "dashed" }}
                  onClick={() => setShowAddModal(true)}
                >
                  <Plus size={15} />
                  <span>Add New Section</span>
                </button>
              </div>

              {selectedSection && (
                <SectionFieldsEditor
                  section={selectedSection}
                  onChange={(updated) => {
                    setSections((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
                    setDirtyIds((prev) => (prev.includes(updated.id) ? prev : [...prev, updated.id]));
                  }}
                  mediaAssets={mediaAssets}
                  onAssetCreated={(asset) => setMediaAssets((prev) => [asset, ...prev])}
                />
              )}
            </>
          )}

          {leftTab === "seo" && (
            <div className="adm-stack">
              {/* Real-Time SEO Audit Panel */}
              <div className="adm-card adm-stack" style={{ gap: 10 }}>
                <div className="adm-row" style={{ justifyContent: "space-between" }}>
                  <h3 className="adm-card-title">Live SEO Audit</h3>
                  <span className={`adm-pill ${seoScoreBadgeClass}`}>{seoAudit.score} / 100</span>
                </div>

                {seoAudit.issues.map((issue, idx) => (
                  <div
                    key={idx}
                    className="adm-row"
                    style={{
                      fontSize: 12.5,
                      color: issue.level === "error" ? "var(--adm-danger)" : "var(--adm-warning)",
                      alignItems: "flex-start",
                    }}
                  >
                    <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{issue.message}</span>
                  </div>
                ))}

                {seoAudit.passes.map((pass, idx) => (
                  <div key={idx} className="adm-row" style={{ fontSize: 12.5, color: "var(--adm-success)" }}>
                    <CheckCircle2 size={14} style={{ flexShrink: 0 }} />
                    <span>{pass}</span>
                  </div>
                ))}
              </div>

              {/* Page Title & Slug */}
              <div className="adm-card adm-stack" style={{ gap: 12 }}>
                <h3 className="adm-card-title">Page Settings</h3>
                <div className="adm-field">
                  <label className="adm-label">Page Title</label>
                  <input
                    type="text"
                    className="adm-input"
                    value={page.title}
                    onChange={(e) => setPage((p) => ({ ...p, title: e.target.value }))}
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">URL Slug</label>
                  <input
                    type="text"
                    className="adm-input"
                    disabled={page.is_system}
                    value={page.slug}
                    onChange={(e) => setPage((p) => ({ ...p, slug: e.target.value }))}
                  />
                  {page.is_system && <span className="adm-hint">Core route slug is protected.</span>}
                </div>
                <div className="adm-grid-2">
                  <div className="adm-field">
                    <label className="adm-label">3D Cube Choreography</label>
                    <select
                      className="adm-select"
                      value={page.die_config?.layout || "home"}
                      onChange={(e) =>
                        setPage((p) => ({
                          ...p,
                          die_config: { ...(p.die_config || {}), layout: e.target.value },
                        }))
                      }
                    >
                      <option value="home">Full Showcase (Moves L/R every section)</option>
                      <option value="article">Focused Article Rail (Clean vertical)</option>
                    </select>
                  </div>
                  <div className="adm-field">
                    <label className="adm-label">Default Cube Face</label>
                    <select
                      className="adm-select"
                      value={page.die_config?.defaultFace ?? 0}
                      onChange={(e) =>
                        setPage((p) => ({
                          ...p,
                          die_config: { ...(p.die_config || {}), defaultFace: Number(e.target.value) },
                        }))
                      }
                    >
                      {DEFAULT_DIE_FACE_COLORS.map((f, i) => (
                        <option key={f.id} value={i}>
                          Face {f.id} · {f.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* SEO Metadata Overrides */}
              <div className="adm-card adm-stack" style={{ gap: 12 }}>
                <h3 className="adm-card-title">Search Engine Metadata</h3>
                <div className="adm-field">
                  <label className="adm-label">Meta Title Override (Leave blank to auto-generate)</label>
                  <input
                    type="text"
                    className="adm-input"
                    placeholder="Auto-generated from page title"
                    value={page.seo?.metaTitle || ""}
                    onChange={(e) =>
                      setPage((p) => ({ ...p, seo: { ...(p.seo || {}), metaTitle: e.target.value } }))
                    }
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Meta Description Override</label>
                  <textarea
                    className="adm-textarea"
                    placeholder="Auto-generated from section lead copy"
                    value={page.seo?.metaDescription || ""}
                    onChange={(e) =>
                      setPage((p) => ({ ...p, seo: { ...(p.seo || {}), metaDescription: e.target.value } }))
                    }
                  />
                </div>
                <div className="adm-field">
                  <label className="adm-label">Social Share (OG) Image</label>
                  <select
                    className="adm-select"
                    value={page.seo?.ogMode || "auto"}
                    onChange={(e) =>
                      setPage((p) => ({ ...p, seo: { ...(p.seo || {}), ogMode: e.target.value } }))
                    }
                  >
                    <option value="auto">Auto-Generated Using Active Theme Colors (/api/og)</option>
                    <option value="custom">Custom Uploaded Image</option>
                  </select>
                </div>
                {page.seo?.ogMode === "custom" && (
                  <div className="adm-row">
                    <input
                      type="text"
                      className="adm-input"
                      style={{ flex: 1 }}
                      placeholder="/og/home.jpg"
                      value={page.seo?.ogImageUrl || ""}
                      onChange={(e) =>
                        setPage((p) => ({ ...p, seo: { ...(p.seo || {}), ogImageUrl: e.target.value } }))
                      }
                    />
                    <button type="button" className="adm-btn adm-btn-sm" onClick={() => setOgPickerOpen(true)}>
                      Pick
                    </button>
                  </div>
                )}
                <label className="adm-row" style={{ fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(page.seo?.noIndex)}
                    onChange={(e) =>
                      setPage((p) => ({ ...p, seo: { ...(p.seo || {}), noIndex: e.target.checked } }))
                    }
                  />
                  Hide this page from Google search (noindex)
                </label>
              </div>
            </div>
          )}

          {leftTab === "history" && (
            <div className="adm-card adm-stack" style={{ gap: 10 }}>
              <h3 className="adm-card-title">Recent Section Versions</h3>
              <p className="adm-hint">Restore a deleted section or revert to an earlier edit.</p>
              {versions.length === 0 ? (
                <div className="adm-hint">No saved versions yet. Edits and deletes appear here automatically.</div>
              ) : (
                versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="adm-row"
                    style={{
                      justifyContent: "space-between",
                      padding: "8px 0",
                      borderBottom: "1px solid var(--adm-border)",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {ver.snapshot?.label || ver.section_key}{" "}
                        <span className="adm-pill adm-pill--neutral">
                          {{ save: "before edit", delete: "deleted", restore: "before restore" }[ver.action] || ver.action}
                        </span>
                      </div>
                      <div className="adm-hint">{formatDateTime(ver.created_at)}</div>
                    </div>
                    <button
                      type="button"
                      className="adm-btn adm-btn-sm"
                      disabled={pending}
                      onClick={() => handleRestoreVersion(ver)}
                    >
                      <RotateCcw size={13} />
                      <span>Restore</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Live Split-Screen Preview */}
        <div className="adm-editor-right">
          <iframe
            key={previewUrl}
            src={previewUrl}
            title="Live Page Preview"
            className={`adm-preview-frame ${device === "mobile" ? "is-mobile" : ""}`}
          />
        </div>
      </div>

      {/* Add Section Modal */}
      {showAddModal && (
        <div className="adm-modal-backdrop" role="dialog" aria-modal="true" aria-label="Add section">
          <div className="adm-modal adm-stack">
            <div className="adm-row" style={{ justifyContent: "space-between" }}>
              <div>
                <h2 className="adm-card-title" style={{ fontSize: 17 }}>
                  Add a New Section
                </h2>
                <p className="adm-hint">Choose which side to place the content on (the 3D cube moves automatically).</p>
              </div>
              <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => setShowAddModal(false)}>
                Close
              </button>
            </div>

            <div className="adm-segment" style={{ width: "fit-content" }}>
              <button type="button" className={addSide === "left" ? "is-active" : ""} onClick={() => setAddSide("left")}>
                Place on Left · Cube Right
              </button>
              <button type="button" className={addSide === "right" ? "is-active" : ""} onClick={() => setAddSide("right")}>
                Place on Right · Cube Left
              </button>
              <button type="button" className={addSide === "full" ? "is-active" : ""} onClick={() => setAddSide("full")}>
                Full Width · Hide Cube
              </button>
            </div>

            <div className="adm-grid-2">
              {SECTION_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.type}
                  type="button"
                  className="adm-card"
                  style={{ textAlign: "left", padding: 14 }}
                  onClick={() => handleAddSection(tpl.type)}
                >
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>{tpl.label}</div>
                  <div className="adm-hint">{tpl.description}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <MediaPickerModal
        open={ogPickerOpen}
        onClose={() => setOgPickerOpen(false)}
        assets={mediaAssets}
        onAssetCreated={(asset) => setMediaAssets((prev) => [asset, ...prev])}
        onSelect={(img) => setPage((p) => ({ ...p, seo: { ...(p.seo || {}), ogImageUrl: img.src } }))}
      />
    </div>
  );
}
