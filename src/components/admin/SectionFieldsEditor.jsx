"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Image as ImageIcon, Plus, Sparkles, Trash2 } from "lucide-react";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import { DEFAULT_DIE_FACE_COLORS } from "@/lib/cms/defaults";

function TextField({ label, value = "", onChange, placeholder = "", multiline = false }) {
  return (
    <div className="adm-field">
      <label className="adm-label">{label}</label>
      {multiline ? (
        <textarea
          className="adm-textarea"
          value={value || ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <input
          type="text"
          className="adm-input"
          value={value || ""}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </div>
  );
}

function StringListEditor({ label, items = [], onChange, addLabel = "Add Item", placeholder = "" }) {
  const list = Array.isArray(items) ? items : [];
  return (
    <div className="adm-field">
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <label className="adm-label">{label}</label>
        <button
          type="button"
          className="adm-btn adm-btn-sm"
          onClick={() => onChange([...list, ""])}
        >
          <Plus size={13} />
          <span>{addLabel}</span>
        </button>
      </div>
      <div className="adm-stack" style={{ gap: 8 }}>
        {list.map((item, idx) => (
          <div key={idx} className="adm-row" style={{ flexWrap: "nowrap" }}>
            <input
              type="text"
              className="adm-input"
              placeholder={placeholder}
              value={item}
              onChange={(e) => {
                const next = [...list];
                next[idx] = e.target.value;
                onChange(next);
              }}
            />
            <button
              type="button"
              className="adm-btn adm-btn-danger adm-btn-sm"
              onClick={() => onChange(list.filter((_, i) => i !== idx))}
              title="Remove"
            >
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function CtaEditor({ label, value, onChange, allowEmpty = true }) {
  const cta = value || null;
  if (!cta) {
    return (
      <div className="adm-field">
        <label className="adm-label">{label}</label>
        <button
          type="button"
          className="adm-btn adm-btn-sm"
          style={{ width: "fit-content" }}
          onClick={() => onChange({ label: "START A PROJECT", href: "/#contact", cursor: "START" })}
        >
          <Plus size={13} />
          <span>Add Button</span>
        </button>
      </div>
    );
  }

  return (
    <div className="adm-card adm-stack" style={{ padding: 12, gap: 10, background: "var(--adm-bg)" }}>
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <span className="adm-label">{label}</span>
        {allowEmpty && (
          <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => onChange(null)}>
            Remove
          </button>
        )}
      </div>
      <div className="adm-grid-2">
        <TextField label="Button Label" value={cta.label} onChange={(v) => onChange({ ...cta, label: v })} />
        <TextField label="Link URL" value={cta.href} onChange={(v) => onChange({ ...cta, href: v })} />
      </div>
    </div>
  );
}

function ImageFieldEditor({ label, value, onChange, onOpenPicker }) {
  const img = value && value.src ? value : null;
  return (
    <div className="adm-card adm-stack" style={{ padding: 12, gap: 10, background: "var(--adm-bg)" }}>
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <span className="adm-label">{label}</span>
        <div className="adm-row">
          <button type="button" className="adm-btn adm-btn-sm" onClick={onOpenPicker}>
            <ImageIcon size={13} />
            <span>{img ? "Replace Image" : "Choose Image"}</span>
          </button>
          {img && (
            <button type="button" className="adm-btn adm-btn-danger adm-btn-sm" onClick={() => onChange(null)}>
              Remove
            </button>
          )}
        </div>
      </div>
      {img && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.src}
            alt={img.alt || ""}
            style={{ width: "100%", maxHeight: 130, objectFit: "cover", borderRadius: 8 }}
          />
          <TextField
            label="Alt Text (Required for SEO) *"
            value={img.alt}
            onChange={(v) => onChange({ ...img, alt: v })}
          />
        </>
      )}
    </div>
  );
}

function ColorOverrideEditor({ title, value, onChange }) {
  const tokens = value || {};
  const fields = [
    ["bgPrimary", "Page Background"],
    ["surfaceCard", "Card Background"],
    ["inkPrimary", "Primary Text"],
    ["inkMuted", "Muted Text"],
    ["accentPrimary", "Primary Accent"],
    ["accentHighlight", "Highlight Accent"],
    ["gradStart", "Gradient Start"],
    ["gradEnd", "Gradient End"],
    ["particleColor", "3D Particle Tint"],
  ];

  return (
    <div className="adm-card adm-stack" style={{ padding: 12, gap: 10, background: "var(--adm-bg)" }}>
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <strong style={{ fontSize: 12.5 }}>{title}</strong>
        <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={() => onChange(null)}>
          Clear Overrides
        </button>
      </div>
      <div className="adm-grid-2" style={{ gap: 10 }}>
        {fields.map(([key, label]) => {
          const val = tokens[key] || "";
          return (
            <div key={key} className="adm-field">
              <label className="adm-label" style={{ fontSize: 11.5 }}>{label}</label>
              <div className="adm-color-field">
                <input
                  type="color"
                  className="adm-color-picker"
                  value={val.startsWith("#") && val.length === 7 ? val : "#1E3AFF"}
                  onChange={(e) => onChange({ ...tokens, [key]: e.target.value.toUpperCase() })}
                />
                <input
                  type="text"
                  className="adm-input"
                  placeholder="Inherit"
                  value={val}
                  onChange={(e) => {
                    const next = { ...tokens };
                    if (e.target.value.trim()) next[key] = e.target.value;
                    else delete next[key];
                    onChange(Object.keys(next).length ? next : null);
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function SectionFieldsEditor({
  section,
  onChange,
  mediaAssets = [],
  onAssetCreated,
}) {
  const [designOpen, setDesignOpen] = useState(false);
  const [scrollOpen, setScrollOpen] = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null);

  if (!section) return null;

  const content = section.content || {};
  const layout = section.layout_options || { contentSide: "left", dieRail: "right", dieFace: null };
  const scrollTheme = section.scroll_theme || { mode: "inherit", lightOverride: null, darkOverride: null };

  const setContent = (patch) => onChange({ ...section, content: { ...content, ...patch } });
  const setLayout = (patch) => {
    const next = { ...layout, ...patch };
    if (patch.contentSide && (!patch.dieRail || layout.dieRail === "auto" || layout.dieRail === "left" || layout.dieRail === "right")) {
      next.dieRail =
        patch.contentSide === "right" ? "left" : patch.contentSide === "full" ? "none" : "right";
    }
    onChange({ ...section, layout_options: next });
  };
  const setScroll = (patch) => onChange({ ...section, scroll_theme: { ...scrollTheme, ...patch } });

  const renderSectionTitleFields = (includeSubtext = true) => (
    <>
      <TextField label="Section Tag" value={content.tag} onChange={(v) => setContent({ tag: v })} placeholder="// 01 — HEADING" />
      <div className="adm-grid-3">
        <TextField label="Title Start" value={content.titleLead} onChange={(v) => setContent({ titleLead: v })} />
        <TextField label="Italic Accent Word" value={content.titleAccent} onChange={(v) => setContent({ titleAccent: v })} />
        <TextField label="Title End" value={content.titleTail} onChange={(v) => setContent({ titleTail: v })} />
      </div>
      {includeSubtext && (
        <TextField label="Subtext" value={content.subtext} onChange={(v) => setContent({ subtext: v })} multiline />
      )}
    </>
  );

  const renderContentFields = () => {
    switch (section.section_type) {
      case "hero":
        return (
          <>
            <TextField label="Status Pill" value={content.statusPillText} onChange={(v) => setContent({ statusPillText: v })} />
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Main Headline Lines (H1)</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      headlineLines: [...(content.headlineLines || []), { text: "New line", isAccentSerif: false }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Line</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 8 }}>
                {(content.headlineLines || []).map((line, i) => (
                  <div key={i} className="adm-row" style={{ flexWrap: "nowrap" }}>
                    <input
                      type="text"
                      className="adm-input"
                      value={line.text}
                      onChange={(e) => {
                        const next = [...content.headlineLines];
                        next[i] = { ...next[i], text: e.target.value };
                        setContent({ headlineLines: next });
                      }}
                    />
                    <label className="adm-row" style={{ gap: 4, fontSize: 12, whiteSpace: "nowrap" }}>
                      <input
                        type="checkbox"
                        checked={Boolean(line.isAccentSerif)}
                        onChange={(e) => {
                          const next = [...content.headlineLines];
                          next[i] = { ...next[i], isAccentSerif: e.target.checked };
                          setContent({ headlineLines: next });
                        }}
                      />
                      Italic
                    </label>
                    <button
                      type="button"
                      className="adm-btn adm-btn-danger adm-btn-sm"
                      onClick={() =>
                        setContent({ headlineLines: content.headlineLines.filter((_, idx) => idx !== i) })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <TextField label="Subheadline" value={content.subheadline} onChange={(v) => setContent({ subheadline: v })} multiline />
            <TextField label="Manifesto Card Text" value={content.manifestoText} onChange={(v) => setContent({ manifestoText: v })} multiline />
            <ImageFieldEditor
              label="Optional Hero Spotlight Photo"
              value={content.heroImage}
              onChange={(heroImage) => setContent({ heroImage })}
              onOpenPicker={() => setPickerTarget("heroImage")}
            />
            <CtaEditor label="Primary Button" value={content.primaryCta} onChange={(v) => setContent({ primaryCta: v })} />
            <CtaEditor label="Secondary Button" value={content.secondaryCta} onChange={(v) => setContent({ secondaryCta: v })} />

            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Stat Metrics Strip</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      metrics: [...(content.metrics || []), { prefix: "", value: "10", suffix: "+", label: "New stat", animateCount: false }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Stat</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 8 }}>
                {(content.metrics || []).map((m, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 10, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ flexWrap: "nowrap" }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 64 }}
                        placeholder="Prefix"
                        value={m.prefix || ""}
                        onChange={(e) => {
                          const next = [...content.metrics];
                          next[i] = { ...next[i], prefix: e.target.value };
                          setContent({ metrics: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Value"
                        value={m.value || ""}
                        onChange={(e) => {
                          const next = [...content.metrics];
                          next[i] = { ...next[i], value: e.target.value };
                          setContent({ metrics: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 74 }}
                        placeholder="Suffix"
                        value={m.suffix || ""}
                        onChange={(e) => {
                          const next = [...content.metrics];
                          next[i] = { ...next[i], suffix: e.target.value };
                          setContent({ metrics: next });
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ metrics: content.metrics.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Caption"
                      value={m.label || ""}
                      onChange={(e) => {
                        const next = [...content.metrics];
                        next[i] = { ...next[i], label: e.target.value };
                        setContent({ metrics: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "marquee":
        return (
          <>
            <StringListEditor
              label="Ticker Items"
              items={content.items}
              onChange={(items) => setContent({ items })}
              addLabel="Add Item"
            />
            <TextField label="Separator" value={content.separator} onChange={(v) => setContent({ separator: v })} />
          </>
        );

      case "about":
        return (
          <>
            {renderSectionTitleFields(true)}
            <ImageFieldEditor
              label="Optional Studio Photo"
              value={content.teamPhoto}
              onChange={(img) => setContent({ teamPhoto: img })}
              onOpenPicker={() => setPickerTarget("teamPhoto")}
            />
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Feature Cards</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      cards: [...(content.cards || []), { badge: "04 // NEW", title: "Card Title", description: "Describe this point." }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Card</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.cards || []).map((c, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 180 }}
                        placeholder="Badge"
                        value={c.badge || ""}
                        onChange={(e) => {
                          const next = [...content.cards];
                          next[i] = { ...next[i], badge: e.target.value };
                          setContent({ cards: next });
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ cards: content.cards.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Card Heading"
                      value={c.title}
                      onChange={(e) => {
                        const next = [...content.cards];
                        next[i] = { ...next[i], title: e.target.value };
                        setContent({ cards: next });
                      }}
                    />
                    <textarea
                      className="adm-textarea"
                      placeholder="Card Description"
                      value={c.description}
                      onChange={(e) => {
                        const next = [...content.cards];
                        next[i] = { ...next[i], description: e.target.value };
                        setContent({ cards: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Industry Strip</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      industryStrip: [...(content.industryStrip || []), { title: "Industry", subtitle: "What we build" }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Column</span>
                </button>
              </div>
              {(content.industryStrip || []).map((item, i) => (
                <div key={i} className="adm-row" style={{ flexWrap: "nowrap", marginTop: 6 }}>
                  <input
                    type="text"
                    className="adm-input"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...content.industryStrip];
                      next[i] = { ...next[i], title: e.target.value };
                      setContent({ industryStrip: next });
                    }}
                  />
                  <input
                    type="text"
                    className="adm-input"
                    value={item.subtitle}
                    onChange={(e) => {
                      const next = [...content.industryStrip];
                      next[i] = { ...next[i], subtitle: e.target.value };
                      setContent({ industryStrip: next });
                    }}
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() =>
                      setContent({ industryStrip: content.industryStrip.filter((_, idx) => idx !== i) })
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          </>
        );

      case "mission_process":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <label className="adm-label">Top Vision / Mission Cards</label>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.topCards || []).map((c, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Label"
                      value={c.badge}
                      onChange={(e) => {
                        const next = [...content.topCards];
                        next[i] = { ...next[i], badge: e.target.value };
                        setContent({ topCards: next });
                      }}
                    />
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Title"
                      value={c.title}
                      onChange={(e) => {
                        const next = [...content.topCards];
                        next[i] = { ...next[i], title: e.target.value };
                        setContent({ topCards: next });
                      }}
                    />
                    <textarea
                      className="adm-textarea"
                      placeholder="Description"
                      value={c.description}
                      onChange={(e) => {
                        const next = [...content.topCards];
                        next[i] = { ...next[i], description: e.target.value };
                        setContent({ topCards: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <TextField label="Steps Divider Label" value={content.dividerLabel} onChange={(v) => setContent({ dividerLabel: v })} />
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Process Steps</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      steps: [...(content.steps || []), { code: "05 // STEP", title: "Step Title", text: "Step description." }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Step</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.steps || []).map((s, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 180 }}
                        value={s.code}
                        onChange={(e) => {
                          const next = [...content.steps];
                          next[i] = { ...next[i], code: e.target.value };
                          setContent({ steps: next });
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ steps: content.steps.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="adm-input"
                      value={s.title}
                      onChange={(e) => {
                        const next = [...content.steps];
                        next[i] = { ...next[i], title: e.target.value };
                        setContent({ steps: next });
                      }}
                    />
                    <textarea
                      className="adm-textarea"
                      value={s.text}
                      onChange={(e) => {
                        const next = [...content.steps];
                        next[i] = { ...next[i], text: e.target.value };
                        setContent({ steps: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "capabilities":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Service Rows</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      items: [
                        ...(content.items || []),
                        { face: 0, slug: "custom-erp-software", code: "[07 // NEW]", title: "New Service", desc: "Service summary.", cursor: "OPEN" },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Row</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.items || []).map((cap, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 160 }}
                        value={cap.code}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], code: e.target.value };
                          setContent({ items: next });
                        }}
                      />
                      <select
                        className="adm-select"
                        style={{ maxWidth: 120 }}
                        value={cap.face ?? 0}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], face: Number(e.target.value) };
                          setContent({ items: next });
                        }}
                      >
                        {[0, 1, 2, 3, 4, 5].map((f) => (
                          <option key={f} value={f}>Phone app 0{f + 1}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ items: content.items.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="adm-grid-2">
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Title"
                        value={cap.title}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], title: e.target.value };
                          setContent({ items: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Link slug or /path"
                        value={cap.slug}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], slug: e.target.value };
                          setContent({ items: next });
                        }}
                      />
                    </div>
                    <textarea
                      className="adm-textarea"
                      value={cap.desc}
                      onChange={(e) => {
                        const next = [...content.items];
                        next[i] = { ...next[i], desc: e.target.value };
                        setContent({ items: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "erp_comparison":
        return (
          <>
            {renderSectionTitleFields(true)}
            {(content.cards || []).map((card, i) => (
              <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                <div className="adm-grid-2">
                  <TextField
                    label="Badge"
                    value={card.pillBadge}
                    onChange={(v) => {
                      const next = [...content.cards];
                      next[i] = { ...next[i], pillBadge: v };
                      setContent({ cards: next });
                    }}
                  />
                  <TextField
                    label="Card Heading"
                    value={card.title}
                    onChange={(v) => {
                      const next = [...content.cards];
                      next[i] = { ...next[i], title: v };
                      setContent({ cards: next });
                    }}
                  />
                </div>
                <StringListEditor
                  label="Comparison Points"
                  items={card.points}
                  onChange={(pts) => {
                    const next = [...content.cards];
                    next[i] = { ...next[i], points: pts };
                    setContent({ cards: next });
                  }}
                />
              </div>
            ))}
            <CtaEditor label="Bottom Link" value={content.cta} onChange={(v) => setContent({ cta: v })} />
          </>
        );

      case "work_showcase":
        return (
          <>
            {renderSectionTitleFields(true)}
            <p className="adm-hint">
              This section automatically showcases all Published Case Studies from Pages → Our Work.
            </p>
          </>
        );

      case "faq":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Questions & Answers</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({ items: [...(content.items || []), { q: "New question?", a: "Clear answer." }] })
                  }
                >
                  <Plus size={13} />
                  <span>Add Question</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.items || []).map((item, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <span className="adm-hint">Question #{i + 1}</span>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ items: content.items.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Question"
                      value={item.q}
                      onChange={(e) => {
                        const next = [...content.items];
                        next[i] = { ...next[i], q: e.target.value };
                        setContent({ items: next });
                      }}
                    />
                    <textarea
                      className="adm-textarea"
                      placeholder="Answer"
                      value={item.a}
                      onChange={(e) => {
                        const next = [...content.items];
                        next[i] = { ...next[i], a: e.target.value };
                        setContent({ items: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "contact":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-grid-2">
              <TextField label="Locations Label" value={content.locationsHeading} onChange={(v) => setContent({ locationsHeading: v })} />
              <TextField label="WhatsApp Button Label" value={content.whatsappBtnLabel} onChange={(v) => setContent({ whatsappBtnLabel: v })} />
            </div>
            <div className="adm-grid-2">
              <TextField
                label="Submit Button Label"
                value={content.form?.submitLabel}
                onChange={(v) => setContent({ form: { ...(content.form || {}), submitLabel: v } })}
              />
              <TextField
                label="WhatsApp Submit Label"
                value={content.form?.whatsappSubmitLabel}
                onChange={(v) => setContent({ form: { ...(content.form || {}), whatsappSubmitLabel: v } })}
              />
            </div>
            <TextField
              label="Success Message"
              value={content.form?.successMessage}
              onChange={(v) => setContent({ form: { ...(content.form || {}), successMessage: v } })}
            />
          </>
        );

      case "service_hero":
      case "work_hero":
        return (
          <>
            <TextField label="Section Tag" value={content.tag} onChange={(v) => setContent({ tag: v })} />
            <div className="adm-grid-3">
              <TextField label="Headline Start" value={content.titleLead} onChange={(v) => setContent({ titleLead: v })} />
              <TextField label="Italic Accent Word" value={content.titleAccent} onChange={(v) => setContent({ titleAccent: v })} />
              <TextField label="Headline End" value={content.titleTail} onChange={(v) => setContent({ titleTail: v })} />
            </div>
            {section.section_type === "work_hero" && (
              <TextField label="Status Badge" value={content.statusBadge} onChange={(v) => setContent({ statusBadge: v })} />
            )}
            <TextField label="Lead Summary" value={content.lead} onChange={(v) => setContent({ lead: v })} multiline />
            <CtaEditor label="Primary Button" value={content.primaryCta} onChange={(v) => setContent({ primaryCta: v })} />
            <CtaEditor label="Secondary Button" value={content.secondaryCta} onChange={(v) => setContent({ secondaryCta: v })} />
            {section.section_type === "service_hero" ? (
              <StringListEditor
                label="Overview Paragraphs"
                items={content.bodyParagraphs}
                onChange={(p) => setContent({ bodyParagraphs: p })}
                addLabel="Add Paragraph"
              />
            ) : (
              <ImageFieldEditor
                label="Case Study Screenshot"
                value={content.shot}
                onChange={(img) => setContent({ shot: img })}
                onOpenPicker={() => setPickerTarget("shot")}
              />
            )}
          </>
        );

      case "cards_grid":
        return (
          <>
            {renderSectionTitleFields(false)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Cards</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      cards: [...(content.cards || []), { code: "01", title: "New Item", text: "Description" }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Card</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.cards || []).map((c, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 140 }}
                        value={c.code || ""}
                        onChange={(e) => {
                          const next = [...content.cards];
                          next[i] = { ...next[i], code: e.target.value };
                          setContent({ cards: next });
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ cards: content.cards.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="adm-input"
                      value={c.title}
                      onChange={(e) => {
                        const next = [...content.cards];
                        next[i] = { ...next[i], title: e.target.value };
                        setContent({ cards: next });
                      }}
                    />
                    <textarea
                      className="adm-textarea"
                      value={c.text}
                      onChange={(e) => {
                        const next = [...content.cards];
                        next[i] = { ...next[i], text: e.target.value };
                        setContent({ cards: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <TextField label="Checklist Heading (Optional)" value={content.fitHeading} onChange={(v) => setContent({ fitHeading: v })} />
            <StringListEditor
              label="Checklist Bullets"
              items={content.fitPoints}
              onChange={(fitPoints) => setContent({ fitPoints })}
              addLabel="Add Bullet"
            />
          </>
        );

      case "work_stats":
        return (
          <>
            {renderSectionTitleFields(false)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Key Facts / Metrics</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() => setContent({ facts: [...(content.facts || []), { value: "3", label: "Key metric" }] })}
                >
                  <Plus size={13} />
                  <span>Add Fact</span>
                </button>
              </div>
              {(content.facts || []).map((f, i) => (
                <div key={i} className="adm-row" style={{ flexWrap: "nowrap", marginTop: 6 }}>
                  <input
                    type="text"
                    className="adm-input"
                    style={{ maxWidth: 110 }}
                    value={f.value}
                    onChange={(e) => {
                      const next = [...content.facts];
                      next[i] = { ...next[i], value: e.target.value };
                      setContent({ facts: next });
                    }}
                  />
                  <input
                    type="text"
                    className="adm-input"
                    value={f.label}
                    onChange={(e) => {
                      const next = [...content.facts];
                      next[i] = { ...next[i], label: e.target.value };
                      setContent({ facts: next });
                    }}
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() => setContent({ facts: content.facts.filter((_, idx) => idx !== i) })}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
            <TextField label="Highlights Heading" value={content.builtHeading} onChange={(v) => setContent({ builtHeading: v })} />
            <StringListEditor
              label="Highlights List"
              items={content.builtPoints}
              onChange={(builtPoints) => setContent({ builtPoints })}
              addLabel="Add Point"
            />
          </>
        );

      case "features":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Features</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      items: [...(content.items || []), { badge: "03", icon: "", title: "New Feature", description: "Description", image: null }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Feature</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.items || []).map((item, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 120 }}
                        placeholder="Badge"
                        value={item.badge || ""}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], badge: e.target.value };
                          setContent({ items: next });
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ items: content.items.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <input
                      type="text"
                      className="adm-input"
                      placeholder="Title"
                      value={item.title}
                      onChange={(e) => {
                        const next = [...content.items];
                        next[i] = { ...next[i], title: e.target.value };
                        setContent({ items: next });
                      }}
                    />
                    <textarea
                      className="adm-textarea"
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => {
                        const next = [...content.items];
                        next[i] = { ...next[i], description: e.target.value };
                        setContent({ items: next });
                      }}
                    />
                    <ImageFieldEditor
                      label="Feature Image (Optional)"
                      value={item.image}
                      onChange={(img) => {
                        const next = [...content.items];
                        next[i] = { ...next[i], image: img };
                        setContent({ items: next });
                      }}
                      onOpenPicker={() => setPickerTarget(`feature-${i}`)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "testimonials":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Client Quotes</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      items: [...(content.items || []), { quote: "Quote text.", author: "Client Name", role: "Founder", company: "Company" }],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Quote</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.items || []).map((item, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <span className="adm-hint">Quote #{i + 1}</span>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ items: content.items.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <textarea
                      className="adm-textarea"
                      placeholder="Quote"
                      value={item.quote}
                      onChange={(e) => {
                        const next = [...content.items];
                        next[i] = { ...next[i], quote: e.target.value };
                        setContent({ items: next });
                      }}
                    />
                    <div className="adm-grid-3">
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Author"
                        value={item.author}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], author: e.target.value };
                          setContent({ items: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Role"
                        value={item.role}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], role: e.target.value };
                          setContent({ items: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Company"
                        value={item.company}
                        onChange={(e) => {
                          const next = [...content.items];
                          next[i] = { ...next[i], company: e.target.value };
                          setContent({ items: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "pricing":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Pricing / Milestone Tiers</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      tiers: [
                        ...(content.tiers || []),
                        { badge: "PLAN", name: "New Plan", price: "₹45,000", period: "per milestone", description: "", highlighted: false, features: ["Feature 1"], cta: null },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Tier</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.tiers || []).map((tier, i) => (
                  <div key={i} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <label className="adm-row" style={{ gap: 6, fontSize: 12 }}>
                        <input
                          type="checkbox"
                          checked={Boolean(tier.highlighted)}
                          onChange={(e) => {
                            const next = [...content.tiers];
                            next[i] = { ...next[i], highlighted: e.target.checked };
                            setContent({ tiers: next });
                          }}
                        />
                        Highlight Tier
                      </label>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ tiers: content.tiers.filter((_, idx) => idx !== i) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="adm-grid-2">
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Badge"
                        value={tier.badge}
                        onChange={(e) => {
                          const next = [...content.tiers];
                          next[i] = { ...next[i], badge: e.target.value };
                          setContent({ tiers: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Tier Name"
                        value={tier.name}
                        onChange={(e) => {
                          const next = [...content.tiers];
                          next[i] = { ...next[i], name: e.target.value };
                          setContent({ tiers: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Price"
                        value={tier.price}
                        onChange={(e) => {
                          const next = [...content.tiers];
                          next[i] = { ...next[i], price: e.target.value };
                          setContent({ tiers: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Period"
                        value={tier.period}
                        onChange={(e) => {
                          const next = [...content.tiers];
                          next[i] = { ...next[i], period: e.target.value };
                          setContent({ tiers: next });
                        }}
                      />
                    </div>
                    <textarea
                      className="adm-textarea"
                      placeholder="Short description"
                      value={tier.description}
                      onChange={(e) => {
                        const next = [...content.tiers];
                        next[i] = { ...next[i], description: e.target.value };
                        setContent({ tiers: next });
                      }}
                    />
                    <StringListEditor
                      label="Included Features"
                      items={tier.features}
                      onChange={(features) => {
                        const next = [...content.tiers];
                        next[i] = { ...next[i], features };
                        setContent({ tiers: next });
                      }}
                      addLabel="Add Feature"
                    />
                    <CtaEditor
                      label="Tier Button"
                      value={tier.cta}
                      onChange={(cta) => {
                        const next = [...content.tiers];
                        next[i] = { ...next[i], cta };
                        setContent({ tiers: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "rich_text":
        return (
          <>
            {renderSectionTitleFields(false)}
            <ImageFieldEditor
              label="Optional Image"
              value={content.image}
              onChange={(img) => setContent({ image: img })}
              onOpenPicker={() => setPickerTarget("image")}
            />
            <StringListEditor
              label="Paragraphs"
              items={content.paragraphs}
              onChange={(paragraphs) => setContent({ paragraphs })}
              addLabel="Add Paragraph"
            />
            <StringListEditor
              label="Bullet Points"
              items={content.bullets}
              onChange={(bullets) => setContent({ bullets })}
              addLabel="Add Bullet"
            />
            <CtaEditor label="Optional Button" value={content.cta} onChange={(cta) => setContent({ cta })} />
          </>
        );

      case "split_media":
        return (
          <>
            {renderSectionTitleFields(false)}
            <TextField label="Lead Summary" value={content.lead} onChange={(v) => setContent({ lead: v })} multiline />
            <StringListEditor
              label="Paragraphs"
              items={content.paragraphs}
              onChange={(paragraphs) => setContent({ paragraphs })}
              addLabel="Add Paragraph"
            />
            <StringListEditor
              label="Checklist Highlights"
              items={content.highlights}
              onChange={(highlights) => setContent({ highlights })}
              addLabel="Add Highlight"
            />
            <div className="adm-grid-2">
              <div className="adm-field">
                <label className="adm-label">Photo Side Inside Card</label>
                <select
                  className="adm-select"
                  value={content.mediaSide || "right"}
                  onChange={(e) => setContent({ mediaSide: e.target.value })}
                >
                  <option value="right">Photo on Right</option>
                  <option value="left">Photo on Left</option>
                </select>
              </div>
              <TextField label="Photo Corner Badge" value={content.mediaBadge} onChange={(v) => setContent({ mediaBadge: v })} />
            </div>
            <ImageFieldEditor
              label="Showcase Photo"
              value={content.image}
              onChange={(image) => setContent({ image })}
              onOpenPicker={() => setPickerTarget("image")}
            />
            <CtaEditor label="Primary Button" value={content.primaryCta} onChange={(primaryCta) => setContent({ primaryCta })} />
            <CtaEditor label="Secondary Button" value={content.secondaryCta} onChange={(secondaryCta) => setContent({ secondaryCta })} />
          </>
        );

      case "bento_showcase":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Bento Tiles</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      items: [
                        ...(content.items || []),
                        {
                          span: "normal",
                          badge: "NEW",
                          title: "New Bento Tile",
                          description: "Describe the highlight or metric here.",
                          statValue: "",
                          statLabel: "",
                          image: null,
                          cta: null,
                        },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Bento Tile</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.items || []).map((item, idx) => (
                  <div key={idx} className="adm-card adm-stack" style={{ padding: 10, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <strong style={{ fontSize: 12.5 }}>Tile #{idx + 1}</strong>
                      <div className="adm-row">
                        <select
                          className="adm-select"
                          style={{ width: "auto", padding: "4px 8px", fontSize: 12 }}
                          value={item.span || "normal"}
                          onChange={(e) => {
                            const next = [...content.items];
                            next[idx] = { ...next[idx], span: e.target.value };
                            setContent({ items: next });
                          }}
                        >
                          <option value="normal">Normal Tile</option>
                          <option value="wide">Wide Spotlight (2 Cols)</option>
                          <option value="tall">Tall Tile</option>
                        </select>
                        <button
                          type="button"
                          className="adm-btn adm-btn-danger adm-btn-sm"
                          onClick={() => setContent({ items: content.items.filter((_, i) => i !== idx) })}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <div className="adm-grid-2">
                      <TextField
                        label="Badge"
                        value={item.badge}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], badge: v };
                          setContent({ items: next });
                        }}
                      />
                      <TextField
                        label="Title"
                        value={item.title}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], title: v };
                          setContent({ items: next });
                        }}
                      />
                    </div>
                    <TextField
                      label="Description"
                      multiline
                      value={item.description}
                      onChange={(v) => {
                        const next = [...content.items];
                        next[idx] = { ...next[idx], description: v };
                        setContent({ items: next });
                      }}
                    />
                    <div className="adm-grid-2">
                      <TextField
                        label="Optional Metric (e.g. 99%)"
                        value={item.statValue}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], statValue: v };
                          setContent({ items: next });
                        }}
                      />
                      <TextField
                        label="Metric Label"
                        value={item.statLabel}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], statLabel: v };
                          setContent({ items: next });
                        }}
                      />
                    </div>
                    <ImageFieldEditor
                      label="Tile Photo"
                      value={item.image}
                      onChange={(img) => {
                        const next = [...content.items];
                        next[idx] = { ...next[idx], image: img };
                        setContent({ items: next });
                      }}
                      onOpenPicker={() => setPickerTarget(`bento-${idx}`)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "stats_banner":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Impact Metrics</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      stats: [
                        ...(content.stats || []),
                        { prefix: "", value: "99", suffix: "%", label: "New metric", note: "", animateCount: true },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Metric</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 8 }}>
                {(content.stats || []).map((st, idx) => (
                  <div key={idx} className="adm-card adm-stack" style={{ padding: 10, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ flexWrap: "nowrap" }}>
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 64 }}
                        placeholder="Prefix"
                        value={st.prefix || ""}
                        onChange={(e) => {
                          const next = [...content.stats];
                          next[idx] = { ...next[idx], prefix: e.target.value };
                          setContent({ stats: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Value"
                        value={st.value || ""}
                        onChange={(e) => {
                          const next = [...content.stats];
                          next[idx] = { ...next[idx], value: e.target.value };
                          setContent({ stats: next });
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        style={{ maxWidth: 74 }}
                        placeholder="Suffix"
                        value={st.suffix || ""}
                        onChange={(e) => {
                          const next = [...content.stats];
                          next[idx] = { ...next[idx], suffix: e.target.value };
                          setContent({ stats: next });
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ stats: content.stats.filter((_, i) => i !== idx) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="adm-grid-2">
                      <TextField
                        label="Label"
                        value={st.label}
                        onChange={(v) => {
                          const next = [...content.stats];
                          next[idx] = { ...next[idx], label: v };
                          setContent({ stats: next });
                        }}
                      />
                      <TextField
                        label="Small Footnote"
                        value={st.note}
                        onChange={(v) => {
                          const next = [...content.stats];
                          next[idx] = { ...next[idx], note: v };
                          setContent({ stats: next });
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "gallery_grid":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <label className="adm-label">Grid Columns</label>
              <select
                className="adm-select"
                value={Number(content.columns || 2)}
                onChange={(e) => setContent({ columns: Number(e.target.value) })}
              >
                <option value={2}>2 Columns (Larger Photos)</option>
                <option value={3}>3 Columns (Compact Grid)</option>
              </select>
            </div>
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Gallery Photos</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      items: [
                        ...(content.items || []),
                        { badge: "SHOT", title: "New Visual", caption: "Caption text", href: "", image: null },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Photo Card</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.items || []).map((item, idx) => (
                  <div key={idx} className="adm-card adm-stack" style={{ padding: 10, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <strong style={{ fontSize: 12.5 }}>Photo #{idx + 1}</strong>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ items: content.items.filter((_, i) => i !== idx) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="adm-grid-2">
                      <TextField
                        label="Badge"
                        value={item.badge}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], badge: v };
                          setContent({ items: next });
                        }}
                      />
                      <TextField
                        label="Title"
                        value={item.title}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], title: v };
                          setContent({ items: next });
                        }}
                      />
                    </div>
                    <div className="adm-grid-2">
                      <TextField
                        label="Caption"
                        value={item.caption}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], caption: v };
                          setContent({ items: next });
                        }}
                      />
                      <TextField
                        label="Optional Link URL"
                        value={item.href}
                        onChange={(v) => {
                          const next = [...content.items];
                          next[idx] = { ...next[idx], href: v };
                          setContent({ items: next });
                        }}
                      />
                    </div>
                    <ImageFieldEditor
                      label="Photo"
                      value={item.image}
                      onChange={(img) => {
                        const next = [...content.items];
                        next[idx] = { ...next[idx], image: img };
                        setContent({ items: next });
                      }}
                      onOpenPicker={() => setPickerTarget(`gallery-${idx}`)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "timeline_steps":
        return (
          <>
            {renderSectionTitleFields(true)}
            <TextField label="Divider Label" value={content.dividerLabel} onChange={(v) => setContent({ dividerLabel: v })} />
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Scroll-Lit Steps</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      steps: [
                        ...(content.steps || []),
                        { code: `STEP // 0${(content.steps || []).length + 1}`, title: "New Step", text: "Describe what happens here." },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Step</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 8 }}>
                {(content.steps || []).map((st, idx) => (
                  <div key={idx} className="adm-card adm-stack" style={{ padding: 10, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <TextField
                        label="Code"
                        value={st.code}
                        onChange={(v) => {
                          const next = [...content.steps];
                          next[idx] = { ...next[idx], code: v };
                          setContent({ steps: next });
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ steps: content.steps.filter((_, i) => i !== idx) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <TextField
                      label="Step Title"
                      value={st.title}
                      onChange={(v) => {
                        const next = [...content.steps];
                        next[idx] = { ...next[idx], title: v };
                        setContent({ steps: next });
                      }}
                    />
                    <TextField
                      label="Description"
                      multiline
                      value={st.text}
                      onChange={(v) => {
                        const next = [...content.steps];
                        next[idx] = { ...next[idx], text: v };
                        setContent({ steps: next });
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>
            <CtaEditor label="Optional CTA" value={content.cta} onChange={(cta) => setContent({ cta })} />
          </>
        );

      case "video_showcase":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-grid-2">
              <TextField label="Top Corner Badge" value={content.badge} onChange={(v) => setContent({ badge: v })} />
              <div className="adm-field" style={{ justifyContent: "flex-end" }}>
                <label className="adm-row" style={{ fontSize: 12.5 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(content.autoplayMuted)}
                    onChange={(e) => setContent({ autoplayMuted: e.target.checked })}
                  />
                  Autoplay muted loop
                </label>
              </div>
            </div>
            <div className="adm-row">
              <TextField label="Video URL (.mp4 / .webm)" value={content.videoUrl} onChange={(v) => setContent({ videoUrl: v })} />
              <button
                type="button"
                className="adm-btn adm-btn-sm"
                style={{ alignSelf: "flex-end" }}
                onClick={() => setPickerTarget("videoUrl")}
              >
                Pick Uploaded Video
              </button>
            </div>
            <ImageFieldEditor
              label="Poster Cover Image"
              value={content.posterUrl ? { src: content.posterUrl, alt: content.caption || "Poster" } : null}
              onChange={(img) => setContent({ posterUrl: img?.src || "" })}
              onOpenPicker={() => setPickerTarget("posterUrl")}
            />
            <TextField label="Caption" value={content.caption} onChange={(v) => setContent({ caption: v })} />
            <CtaEditor label="Optional CTA" value={content.cta} onChange={(cta) => setContent({ cta })} />
          </>
        );

      case "comparison_slider":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-grid-2">
              <TextField label="Left Label (Before)" value={content.beforeLabel} onChange={(v) => setContent({ beforeLabel: v })} />
              <TextField label="Right Label (After)" value={content.afterLabel} onChange={(v) => setContent({ afterLabel: v })} />
            </div>
            <ImageFieldEditor
              label="Before Photo (Left Side)"
              value={content.beforeImage}
              onChange={(beforeImage) => setContent({ beforeImage })}
              onOpenPicker={() => setPickerTarget("beforeImage")}
            />
            <ImageFieldEditor
              label="After Photo (Right Side)"
              value={content.afterImage}
              onChange={(afterImage) => setContent({ afterImage })}
              onOpenPicker={() => setPickerTarget("afterImage")}
            />
            <CtaEditor label="Optional CTA" value={content.cta} onChange={(cta) => setContent({ cta })} />
          </>
        );

      case "tabs_showcase":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-field">
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <label className="adm-label">Interactive Module Tabs</label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() =>
                    setContent({
                      tabs: [
                        ...(content.tabs || []),
                        {
                          id: `tab-${Date.now().toString(36)}`,
                          tabLabel: `0${(content.tabs || []).length + 1} // New Tab`,
                          badge: "MODULE",
                          title: "Tab Headline",
                          description: "Describe this module workflow.",
                          bullets: ["Key benefit 1"],
                          image: null,
                          dieFace: null,
                        },
                      ],
                    })
                  }
                >
                  <Plus size={13} />
                  <span>Add Tab</span>
                </button>
              </div>
              <div className="adm-stack" style={{ gap: 10 }}>
                {(content.tabs || []).map((tab, idx) => (
                  <div key={tab.id || idx} className="adm-card adm-stack" style={{ padding: 10, gap: 8, background: "var(--adm-bg)" }}>
                    <div className="adm-row" style={{ justifyContent: "space-between" }}>
                      <strong style={{ fontSize: 12.5 }}>Tab #{idx + 1}</strong>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => setContent({ tabs: content.tabs.filter((_, i) => i !== idx) })}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <div className="adm-grid-2">
                      <TextField
                        label="Tab Button Label"
                        value={tab.tabLabel}
                        onChange={(v) => {
                          const next = [...content.tabs];
                          next[idx] = { ...next[idx], tabLabel: v };
                          setContent({ tabs: next });
                        }}
                      />
                      <TextField
                        label="Corner Badge"
                        value={tab.badge}
                        onChange={(v) => {
                          const next = [...content.tabs];
                          next[idx] = { ...next[idx], badge: v };
                          setContent({ tabs: next });
                        }}
                      />
                    </div>
                    <TextField
                      label="Panel Title"
                      value={tab.title}
                      onChange={(v) => {
                        const next = [...content.tabs];
                        next[idx] = { ...next[idx], title: v };
                        setContent({ tabs: next });
                      }}
                    />
                    <TextField
                      label="Description"
                      multiline
                      value={tab.description}
                      onChange={(v) => {
                        const next = [...content.tabs];
                        next[idx] = { ...next[idx], description: v };
                        setContent({ tabs: next });
                      }}
                    />
                    <StringListEditor
                      label="Bullet Highlights"
                      items={tab.bullets}
                      onChange={(bullets) => {
                        const next = [...content.tabs];
                        next[idx] = { ...next[idx], bullets };
                        setContent({ tabs: next });
                      }}
                      addLabel="Add Point"
                    />
                    <div className="adm-field">
                      <label className="adm-label">Switch the phone to this app when the tab is clicked</label>
                      <select
                        className="adm-select"
                        value={typeof tab.dieFace === "number" ? String(tab.dieFace) : ""}
                        onChange={(e) => {
                          const next = [...content.tabs];
                          next[idx] = { ...next[idx], dieFace: e.target.value === "" ? null : Number(e.target.value) };
                          setContent({ tabs: next });
                        }}
                      >
                        <option value="">No Change</option>
                        {DEFAULT_DIE_FACE_COLORS.map((f, fIdx) => (
                          <option key={f.id} value={String(fIdx)}>
                            Face {f.id} · {f.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <ImageFieldEditor
                      label="Tab Screenshot Photo"
                      value={tab.image}
                      onChange={(img) => {
                        const next = [...content.tabs];
                        next[idx] = { ...next[idx], image: img };
                        setContent({ tabs: next });
                      }}
                      onOpenPicker={() => setPickerTarget(`tab-${idx}`)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        );

      case "cost_estimator":
        return (
          <>
            {renderSectionTitleFields(true)}
            <div className="adm-toast" style={{ fontSize: 12.5 }}>
              Visitors can calculate project timeline &amp; milestone pricing inline and save estimates directly to your Admin Enquiries Inbox.
            </div>
          </>
        );

      case "cta_band":
        return (
          <>
            <TextField label="Headline" value={content.heading} onChange={(v) => setContent({ heading: v })} />
            <TextField label="Description" value={content.text} onChange={(v) => setContent({ text: v })} multiline />
            <ImageFieldEditor
              label="Optional Banner Photo"
              value={content.image}
              onChange={(image) => setContent({ image })}
              onOpenPicker={() => setPickerTarget("image")}
            />
            <CtaEditor label="Action Button" value={content.cta} onChange={(cta) => setContent({ cta })} allowEmpty={false} />
          </>
        );

      case "services_index_list":
      case "work_index_deck":
        return (
          <>
            <TextField label="Section Tag" value={content.tag} onChange={(v) => setContent({ tag: v })} />
            <div className="adm-grid-3">
              <TextField label="Headline Start" value={content.titleLead} onChange={(v) => setContent({ titleLead: v })} />
              <TextField label="Italic Accent Word" value={content.titleAccent} onChange={(v) => setContent({ titleAccent: v })} />
              <TextField label="Headline End" value={content.titleTail} onChange={(v) => setContent({ titleTail: v })} />
            </div>
            <TextField label="Lead Summary" value={content.lead} onChange={(v) => setContent({ lead: v })} multiline />
            {section.section_type === "services_index_list" && (
              <CtaEditor label="Primary Button" value={content.primaryCta} onChange={(v) => setContent({ primaryCta: v })} />
            )}
          </>
        );

      default:
        return renderSectionTitleFields(true);
    }
  };

  return (
    <div className="adm-card adm-stack" style={{ gap: 14 }}>
      <div className="adm-field">
        <label className="adm-label">Section Label (Admin Name)</label>
        <input
          type="text"
          className="adm-input"
          value={section.label}
          onChange={(e) => onChange({ ...section, label: e.target.value })}
        />
      </div>

      {/* Layout side (the phone takes the other side) + designer freedom */}
      {section.section_type !== "marquee" && (
        <div className="adm-card adm-stack" style={{ padding: 12, gap: 10, background: "var(--adm-bg)" }}>
          <div className="adm-field">
            <label className="adm-label">Layout side (the phone takes the other side)</label>
            <div className="adm-segment" style={{ width: "100%", display: "grid", gridTemplateColumns: "1fr 1fr 1fr" }}>
              <button
                type="button"
                className={layout.contentSide !== "right" && layout.contentSide !== "full" ? "is-active" : ""}
                onClick={() => setLayout({ contentSide: "left", dieRail: "right" })}
              >
                Text left · phone right
              </button>
              <button
                type="button"
                className={layout.contentSide === "right" ? "is-active" : ""}
                onClick={() => setLayout({ contentSide: "right", dieRail: "left" })}
              >
                Text right · phone left
              </button>
              <button
                type="button"
                className={layout.contentSide === "full" ? "is-active" : ""}
                onClick={() => setLayout({ contentSide: "full", dieRail: "none" })}
              >
                Full Width
              </button>
            </div>
          </div>

          {(section.section_type === "features" ||
            section.section_type === "rich_text" ||
            section.section_type === "split_media" ||
            section.section_type === "bento_showcase" ||
            section.section_type === "gallery_grid") && (
            <div className="adm-field">
              <label className="adm-label">Heading Level (SEO)</label>
              <select
                className="adm-select"
                value={layout.headingTag || "h2"}
                onChange={(e) => setLayout({ headingTag: e.target.value })}
              >
                {["h1", "h2", "h3", "h4", "h5", "h6"].map((h) => (
                  <option key={h} value={h}>{h.toUpperCase()}</option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            className="adm-row"
            style={{ width: "100%", justifyContent: "space-between", fontWeight: 700, fontSize: 12.5, paddingTop: 4 }}
            onClick={() => setDesignOpen((v) => !v)}
          >
            <span className="adm-row" style={{ gap: 6 }}>
              <Sparkles size={13} color="var(--adm-primary)" />
              Design, animation &amp; phone
            </span>
            {designOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>

          {designOpen && (
            <div className="adm-stack" style={{ gap: 10, paddingTop: 6, borderTop: "1px solid var(--adm-border)" }}>
              <div className="adm-grid-2" style={{ gap: 10 }}>
                <div className="adm-field">
                  <label className="adm-label" style={{ fontSize: 11.5 }}>Scroll Entrance Animation</label>
                  <select
                    className="adm-select"
                    value={layout.animation || "default"}
                    onChange={(e) => setLayout({ animation: e.target.value })}
                  >
                    <option value="default">Default (Zevo Kinetic)</option>
                    <option value="fade-up">Fade Up Float</option>
                    <option value="slide-side">Slide From Rail Side</option>
                    <option value="zoom-blur">Zoom Focus Blur</option>
                    <option value="stagger-pop">Spring Stagger Pop</option>
                    <option value="none">Instant (No Animation)</option>
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label" style={{ fontSize: 11.5 }}>Card Hover Effect</label>
                  <select
                    className="adm-select"
                    value={layout.hoverEffect || "tilt"}
                    onChange={(e) => setLayout({ hoverEffect: e.target.value })}
                  >
                    <option value="tilt">3D Tilt &amp; Specular Glare</option>
                    <option value="lift">Magnetic Elevation Lift</option>
                    <option value="glow">Brand Perimeter Glow</option>
                    <option value="none">Static (No Hover Motion)</option>
                  </select>
                </div>
              </div>

              <div className="adm-grid-3" style={{ gap: 10 }}>
                <div className="adm-field">
                  <label className="adm-label" style={{ fontSize: 11.5 }}>Surface Style</label>
                  <select
                    className="adm-select"
                    value={layout.cardStyle || "default"}
                    onChange={(e) => setLayout({ cardStyle: e.target.value })}
                  >
                    <option value="default">Default</option>
                    <option value="glass">Frosted Glass</option>
                    <option value="elevated">Elevated Card</option>
                    <option value="bordered">Crisp Border</option>
                    <option value="minimal">Minimal Open</option>
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label" style={{ fontSize: 11.5 }}>Vertical Spacing</label>
                  <select
                    className="adm-select"
                    value={layout.paddingY || "default"}
                    onChange={(e) => setLayout({ paddingY: e.target.value })}
                  >
                    <option value="default">Default</option>
                    <option value="compact">Compact</option>
                    <option value="spacious">Spacious</option>
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label" style={{ fontSize: 11.5 }}>Header Align</label>
                  <select
                    className="adm-select"
                    value={layout.textAlign || "auto"}
                    onChange={(e) => setLayout({ textAlign: e.target.value })}
                  >
                    <option value="auto">Auto</option>
                    <option value="left">Left</option>
                    <option value="center">Center</option>
                  </select>
                </div>
              </div>

              <div className="adm-grid-2" style={{ gap: 10 }}>
                <div className="adm-field">
                  <label className="adm-label" style={{ fontSize: 11.5 }}>Background Pattern</label>
                  <select
                    className="adm-select"
                    value={layout.bgPattern || "none"}
                    onChange={(e) => setLayout({ bgPattern: e.target.value })}
                  >
                    <option value="none">Clean Solid / Transparent</option>
                    <option value="dots">Subtle Dot Matrix</option>
                    <option value="grid">Architectural Blueprint Grid</option>
                    <option value="glow">Soft Brand Ambient Glow</option>
                  </select>
                </div>

                <div className="adm-field">
                  <label className="adm-label" style={{ fontSize: 11.5 }}>Headline Size Scale</label>
                  <select
                    className="adm-select"
                    value={layout.headlineScale || "default"}
                    onChange={(e) => setLayout({ headlineScale: e.target.value })}
                  >
                    <option value="compact">Compact Editorial</option>
                    <option value="default">Default Balanced</option>
                    <option value="display">Bold Display Oversize</option>
                  </select>
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label" style={{ fontSize: 11.5 }}>Phone app shown while this section is on screen</label>
                <select
                  className="adm-select"
                  value={typeof layout.dieFace === "number" ? String(layout.dieFace) : ""}
                  onChange={(e) =>
                    setLayout({ dieFace: e.target.value === "" ? null : Number(e.target.value) })
                  }
                >
                  <option value="">Auto (Natural Rotation)</option>
                  {DEFAULT_DIE_FACE_COLORS.map((f, i) => (
                    <option key={f.id} value={String(i)}>
                      Face {f.id} · {f.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
      )}

      {renderContentFields()}

      {/* Collapsible Scroll-Reactive Colors Panel */}
      <div className="adm-card" style={{ padding: 12 }}>
        <button
          type="button"
          className="adm-row"
          style={{ width: "100%", justifyContent: "space-between", fontWeight: 700, fontSize: 13 }}
          onClick={() => setScrollOpen((v) => !v)}
        >
          <span>Scroll Colors (Optional)</span>
          {scrollOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>

        {scrollOpen && (
          <div className="adm-stack" style={{ marginTop: 12, gap: 12 }}>
            <div className="adm-field">
              <label className="adm-label">When Visitor Scrolls to This Section</label>
              <select
                className="adm-select"
                value={scrollTheme.mode || "inherit"}
                onChange={(e) => setScroll({ mode: e.target.value })}
              >
                <option value="inherit">Use Site Theme (Default)</option>
                <option value="dark-chapter">Activate Dark Chapter Backdrop</option>
                <option value="custom">Custom Scroll Colors (Light & Dark)</option>
              </select>
            </div>

            {scrollTheme.mode === "custom" && (
              <>
                <ColorOverrideEditor
                  title="Light Mode Scroll Override"
                  value={scrollTheme.lightOverride}
                  onChange={(lightOverride) => setScroll({ lightOverride })}
                />
                <ColorOverrideEditor
                  title="Dark Mode Scroll Override"
                  value={scrollTheme.darkOverride}
                  onChange={(darkOverride) => setScroll({ darkOverride })}
                />
              </>
            )}
          </div>
        )}
      </div>

      <MediaPickerModal
        open={Boolean(pickerTarget)}
        onClose={() => setPickerTarget(null)}
        assets={mediaAssets}
        onAssetCreated={onAssetCreated}
        mediaKindFilter={pickerTarget === "videoUrl" ? "video" : "image"}
        onSelect={(img) => {
          if (pickerTarget === "heroImage") setContent({ heroImage: img });
          else if (pickerTarget === "teamPhoto") setContent({ teamPhoto: img });
          else if (pickerTarget === "shot") setContent({ shot: img });
          else if (pickerTarget === "image") setContent({ image: img });
          else if (pickerTarget === "beforeImage") setContent({ beforeImage: img });
          else if (pickerTarget === "afterImage") setContent({ afterImage: img });
          else if (pickerTarget === "videoUrl") setContent({ videoUrl: img.src });
          else if (pickerTarget === "posterUrl") setContent({ posterUrl: img.src });
          else if (pickerTarget?.startsWith("feature-") || pickerTarget?.startsWith("bento-") || pickerTarget?.startsWith("gallery-")) {
            const idx = Number(pickerTarget.split("-")[1]);
            const next = [...(content.items || [])];
            if (next[idx]) {
              next[idx] = { ...next[idx], image: img };
              setContent({ items: next });
            }
          } else if (pickerTarget?.startsWith("tab-")) {
            const idx = Number(pickerTarget.split("-")[1]);
            const next = [...(content.tabs || [])];
            if (next[idx]) {
              next[idx] = { ...next[idx], image: img };
              setContent({ tabs: next });
            }
          }
        }}
      />
    </div>
  );
}
