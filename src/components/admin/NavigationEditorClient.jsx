"use client";

import { useState, useTransition } from "react";
import { Plus, Save, Trash2, Image as ImageIcon } from "lucide-react";
import { updateSiteSettingsAction } from "@/app/admin/actions";
import MediaPickerModal from "@/components/admin/MediaPickerModal";
import { useUnsavedWarning } from "@/lib/useUnsavedWarning";

export default function NavigationEditorClient({ initialSettings, initialAssets = [] }) {
  const [settings, setSettings] = useState(initialSettings);
  const [mediaAssets, setMediaAssets] = useState(initialAssets);
  const [logoPickerOpen, setLogoPickerOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify(initialSettings));
  const isDirty = JSON.stringify(settings) !== savedSnapshot;
  useUnsavedWarning(isDirty);

  const headerCfg = settings.header_config || {};
  const footerCfg = settings.footer_config || {};
  const social = settings.social_links || {};
  const navLinks = Array.isArray(settings.nav_links) ? settings.nav_links : [];
  const locations = Array.isArray(settings.locations) ? settings.locations : [];
  const footerColumns = Array.isArray(footerCfg.columns) ? footerCfg.columns : [];

  const handleSave = (e) => {
    e.preventDefault();
    setToast(null);
    startTransition(async () => {
      const res = await updateSiteSettingsAction(settings);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setSettings(res.settings);
      setSavedSnapshot(JSON.stringify(res.settings));
      setToast({ kind: "ok", text: "Saved. The header, footer and contact details are live on the website." });
    });
  };

  return (
    <form className="adm-stack" onSubmit={handleSave}>
      <div className="adm-header">
        <div>
          <h1 className="adm-title">Navigation & Footer</h1>
          <p className="adm-subtitle">
            Control your logo, top menu links, header buttons, contact info, footer columns, and social links.
          </p>
        </div>
        <div className="adm-row">
          {isDirty && !pending && (
            <span className="adm-pill adm-pill--unsaved" title="Press Save & Publish to put these changes live">
              Unsaved changes
            </span>
          )}
          <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
            <Save size={15} />
            <span>{pending ? "Saving..." : "Save & Publish"}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
          {toast.text}
        </div>
      )}

      {/* Logo & Header Settings */}
      <div className="adm-card adm-stack">
        <h2 className="adm-card-title">Logo & Header Actions</h2>
        <div className="adm-grid-3">
          <div className="adm-field">
            <label className="adm-label">Brand Name</label>
            <input
              type="text"
              className="adm-input"
              value={settings.brand_name}
              onChange={(e) => setSettings((s) => ({ ...s, brand_name: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Header CTA Button Text</label>
            <input
              type="text"
              className="adm-input"
              value={headerCfg.ctaLabel || ""}
              onChange={(e) =>
                setSettings((s) => ({ ...s, header_config: { ...headerCfg, ctaLabel: e.target.value } }))
              }
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Header CTA Link</label>
            <input
              type="text"
              className="adm-input"
              value={headerCfg.ctaHref || ""}
              onChange={(e) =>
                setSettings((s) => ({ ...s, header_config: { ...headerCfg, ctaHref: e.target.value } }))
              }
            />
          </div>
        </div>

        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label">Logo Style</label>
            <select
              className="adm-select"
              value={headerCfg.logoMode || "vector"}
              onChange={(e) =>
                setSettings((s) => ({ ...s, header_config: { ...headerCfg, logoMode: e.target.value } }))
              }
            >
              <option value="vector">Built-in Zevo Vector Logo (Adapts to Light/Dark)</option>
              <option value="image">Custom Uploaded Logo Image</option>
            </select>
          </div>
          <div className="adm-field" style={{ justifyContent: "flex-end" }}>
            <label className="adm-row" style={{ fontSize: 13 }}>
              <input
                type="checkbox"
                checked={headerCfg.showRollDie !== false}
                onChange={(e) =>
                  setSettings((s) => ({ ...s, header_config: { ...headerCfg, showRollDie: e.target.checked } }))
                }
              />
              Show &quot;Roll Die&quot; button in header
            </label>
          </div>
        </div>

        {headerCfg.logoMode === "image" && (
          <div className="adm-row">
            <input
              type="text"
              className="adm-input"
              style={{ flex: 1 }}
              placeholder="Logo image URL"
              value={headerCfg.logoImageUrl || ""}
              onChange={(e) =>
                setSettings((s) => ({ ...s, header_config: { ...headerCfg, logoImageUrl: e.target.value } }))
              }
            />
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => setLogoPickerOpen(true)}>
              <ImageIcon size={14} />
              <span>Choose Logo</span>
            </button>
          </div>
        )}
      </div>

      {/* Optional Top Promo / Announcement Ribbon */}
      <div className="adm-card adm-stack">
        <div className="adm-row" style={{ justifyContent: "space-between" }}>
          <h2 className="adm-card-title">Top Announcement Ribbon</h2>
          <label className="adm-row" style={{ fontSize: 13 }}>
            <input
              type="checkbox"
              checked={Boolean(headerCfg.announcement?.enabled)}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  header_config: {
                    ...headerCfg,
                    announcement: { ...(headerCfg.announcement || {}), enabled: e.target.checked },
                  },
                }))
              }
            />
            Show banner above header
          </label>
        </div>
        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label">Badge Text</label>
            <input
              type="text"
              className="adm-input"
              value={headerCfg.announcement?.badge || ""}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  header_config: {
                    ...headerCfg,
                    announcement: { ...(headerCfg.announcement || {}), badge: e.target.value },
                  },
                }))
              }
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Message</label>
            <input
              type="text"
              className="adm-input"
              value={headerCfg.announcement?.text || ""}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  header_config: {
                    ...headerCfg,
                    announcement: { ...(headerCfg.announcement || {}), text: e.target.value },
                  },
                }))
              }
            />
          </div>
        </div>
        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label">Link Label</label>
            <input
              type="text"
              className="adm-input"
              value={headerCfg.announcement?.linkLabel || ""}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  header_config: {
                    ...headerCfg,
                    announcement: { ...(headerCfg.announcement || {}), linkLabel: e.target.value },
                  },
                }))
              }
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Link URL</label>
            <input
              type="text"
              className="adm-input"
              value={headerCfg.announcement?.linkHref || ""}
              onChange={(e) =>
                setSettings((s) => ({
                  ...s,
                  header_config: {
                    ...headerCfg,
                    announcement: { ...(headerCfg.announcement || {}), linkHref: e.target.value },
                  },
                }))
              }
            />
          </div>
        </div>
      </div>

      {/* Header Navigation Links */}
      <div className="adm-card adm-stack">
        <div className="adm-row" style={{ justifyContent: "space-between" }}>
          <h2 className="adm-card-title">Top Navigation Links</h2>
          <button
            type="button"
            className="adm-btn adm-btn-sm"
            onClick={() =>
              setSettings((s) => ({
                ...s,
                nav_links: [
                  ...navLinks,
                  { id: `link-${Date.now()}`, label: "New Link", href: "/", cursor: "OPEN", visible: true, children: [] },
                ],
              }))
            }
          >
            <Plus size={14} />
            <span>Add Link</span>
          </button>
        </div>

        <div className="adm-stack" style={{ gap: 10 }}>
          {navLinks.map((link, idx) => (
            <div key={link.id || idx} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
              <div className="adm-row" style={{ flexWrap: "nowrap" }}>
                <input
                  type="text"
                  className="adm-input"
                  placeholder="Label"
                  value={link.label}
                  onChange={(e) => {
                    const next = [...navLinks];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setSettings((s) => ({ ...s, nav_links: next }));
                  }}
                />
                <input
                  type="text"
                  className="adm-input"
                  placeholder="#about or /services"
                  value={link.href || `#${link.id}`}
                  onChange={(e) => {
                    const next = [...navLinks];
                    next[idx] = { ...next[idx], href: e.target.value };
                    setSettings((s) => ({ ...s, nav_links: next }));
                  }}
                />
                <label className="adm-row" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                  <input
                    type="checkbox"
                    checked={link.visible !== false}
                    onChange={(e) => {
                      const next = [...navLinks];
                      next[idx] = { ...next[idx], visible: e.target.checked };
                      setSettings((s) => ({ ...s, nav_links: next }));
                    }}
                  />
                  Show
                </label>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() => {
                    const next = [...navLinks];
                    next[idx] = {
                      ...next[idx],
                      children: [...(next[idx].children || []), { label: "Sub-page", href: "/services" }],
                    };
                    setSettings((s) => ({ ...s, nav_links: next }));
                  }}
                >
                  + Sub-link
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-danger adm-btn-sm"
                  onClick={() =>
                    setSettings((s) => ({ ...s, nav_links: navLinks.filter((_, i) => i !== idx) }))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>

              {(link.children || []).length > 0 && (
                <div className="adm-stack" style={{ paddingLeft: 20, gap: 6 }}>
                  {link.children.map((child, ci) => (
                    <div key={ci} className="adm-row" style={{ flexWrap: "nowrap" }}>
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="Dropdown label"
                        value={child.label}
                        onChange={(e) => {
                          const next = [...navLinks];
                          const kids = [...(next[idx].children || [])];
                          kids[ci] = { ...kids[ci], label: e.target.value };
                          next[idx] = { ...next[idx], children: kids };
                          setSettings((s) => ({ ...s, nav_links: next }));
                        }}
                      />
                      <input
                        type="text"
                        className="adm-input"
                        placeholder="/url"
                        value={child.href}
                        onChange={(e) => {
                          const next = [...navLinks];
                          const kids = [...(next[idx].children || [])];
                          kids[ci] = { ...kids[ci], href: e.target.value };
                          next[idx] = { ...next[idx], children: kids };
                          setSettings((s) => ({ ...s, nav_links: next }));
                        }}
                      />
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        onClick={() => {
                          const next = [...navLinks];
                          next[idx] = {
                            ...next[idx],
                            children: (next[idx].children || []).filter((_, i) => i !== ci),
                          };
                          setSettings((s) => ({ ...s, nav_links: next }));
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Studio Contact & Locations */}
      <div className="adm-card adm-stack">
        <h2 className="adm-card-title">Studio Contact & Locations</h2>
        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label">Contact Email</label>
            <input
              type="email"
              className="adm-input"
              value={settings.email}
              onChange={(e) => setSettings((s) => ({ ...s, email: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">WhatsApp Number (digits only, with country code)</label>
            <input
              type="text"
              className="adm-input"
              placeholder="917976058703"
              value={settings.whatsapp || ""}
              onChange={(e) => setSettings((s) => ({ ...s, whatsapp: e.target.value }))}
            />
          </div>
        </div>

        <div className="adm-field">
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <label className="adm-label">Studio Cities</label>
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              onClick={() =>
                setSettings((s) => ({
                  ...s,
                  locations: [...locations, { city: "City", region: "State" }],
                }))
              }
            >
              <Plus size={13} />
              <span>Add City</span>
            </button>
          </div>
          {locations.map((loc, idx) => (
            <div key={idx} className="adm-row" style={{ flexWrap: "nowrap", marginTop: 6 }}>
              <input
                type="text"
                className="adm-input"
                placeholder="City"
                value={loc.city}
                onChange={(e) => {
                  const next = [...locations];
                  next[idx] = { ...next[idx], city: e.target.value };
                  setSettings((s) => ({ ...s, locations: next }));
                }}
              />
              <input
                type="text"
                className="adm-input"
                placeholder="Region / State"
                value={loc.region}
                onChange={(e) => {
                  const next = [...locations];
                  next[idx] = { ...next[idx], region: e.target.value };
                  setSettings((s) => ({ ...s, locations: next }));
                }}
              />
              <button
                type="button"
                className="adm-btn adm-btn-danger adm-btn-sm"
                onClick={() => setSettings((s) => ({ ...s, locations: locations.filter((_, i) => i !== idx) }))}
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Footer & Social Links */}
      <div className="adm-card adm-stack">
        <h2 className="adm-card-title">Footer & Social Profiles</h2>
        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label">Copyright Line</label>
            <input
              type="text"
              className="adm-input"
              value={footerCfg.copyrightText || ""}
              onChange={(e) =>
                setSettings((s) => ({ ...s, footer_config: { ...footerCfg, copyrightText: e.target.value } }))
              }
            />
          </div>
          <div className="adm-field">
            <label className="adm-label">Clock Suffix</label>
            <input
              type="text"
              className="adm-input"
              value={footerCfg.clockSuffix || ""}
              onChange={(e) =>
                setSettings((s) => ({ ...s, footer_config: { ...footerCfg, clockSuffix: e.target.value } }))
              }
            />
          </div>
        </div>

        <div className="adm-grid-2">
          {[
            ["facebook", "Facebook URL"],
            ["instagram", "Instagram URL"],
            ["x", "X (Twitter) URL"],
            ["linkedin", "LinkedIn URL"],
            ["pinterest", "Pinterest URL"],
          ].map(([key, label]) => (
            <div key={key} className="adm-field">
              <label className="adm-label">{label}</label>
              <input
                type="text"
                className="adm-input"
                placeholder="https://..."
                value={social[key] || ""}
                onChange={(e) =>
                  setSettings((s) => ({
                    ...s,
                    social_links: { ...social, [key]: e.target.value },
                  }))
                }
              />
            </div>
          ))}
        </div>

        {/* Optional Footer Columns */}
        <div className="adm-field">
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <label className="adm-label">Optional Footer Link Columns</label>
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              onClick={() =>
                setSettings((s) => ({
                  ...s,
                  footer_config: {
                    ...footerCfg,
                    columns: [...footerColumns, { title: "Company", links: [{ label: "Services", href: "/services" }] }],
                  },
                }))
              }
            >
              <Plus size={13} />
              <span>Add Column</span>
            </button>
          </div>
          {footerColumns.map((col, ci) => (
            <div key={ci} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)", marginTop: 8 }}>
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <input
                  type="text"
                  className="adm-input"
                  style={{ maxWidth: 220 }}
                  value={col.title}
                  onChange={(e) => {
                    const next = [...footerColumns];
                    next[ci] = { ...next[ci], title: e.target.value };
                    setSettings((s) => ({ ...s, footer_config: { ...footerCfg, columns: next } }));
                  }}
                />
                <div className="adm-row">
                  <button
                    type="button"
                    className="adm-btn adm-btn-sm"
                    onClick={() => {
                      const next = [...footerColumns];
                      next[ci] = {
                        ...next[ci],
                        links: [...(next[ci].links || []), { label: "Link", href: "/" }],
                      };
                      setSettings((s) => ({ ...s, footer_config: { ...footerCfg, columns: next } }));
                    }}
                  >
                    + Link
                  </button>
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() =>
                      setSettings((s) => ({
                        ...s,
                        footer_config: {
                          ...footerCfg,
                          columns: footerColumns.filter((_, idx) => idx !== ci),
                        },
                      }))
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
              {(col.links || []).map((l, li) => (
                <div key={li} className="adm-row" style={{ flexWrap: "nowrap" }}>
                  <input
                    type="text"
                    className="adm-input"
                    value={l.label}
                    onChange={(e) => {
                      const next = [...footerColumns];
                      const links = [...next[ci].links];
                      links[li] = { ...links[li], label: e.target.value };
                      next[ci] = { ...next[ci], links };
                      setSettings((s) => ({ ...s, footer_config: { ...footerCfg, columns: next } }));
                    }}
                  />
                  <input
                    type="text"
                    className="adm-input"
                    value={l.href}
                    onChange={(e) => {
                      const next = [...footerColumns];
                      const links = [...next[ci].links];
                      links[li] = { ...links[li], href: e.target.value };
                      next[ci] = { ...next[ci], links };
                      setSettings((s) => ({ ...s, footer_config: { ...footerCfg, columns: next } }));
                    }}
                  />
                  <button
                    type="button"
                    className="adm-btn adm-btn-danger adm-btn-sm"
                    onClick={() => {
                      const next = [...footerColumns];
                      next[ci] = {
                        ...next[ci],
                        links: next[ci].links.filter((_, idx) => idx !== li),
                      };
                      setSettings((s) => ({ ...s, footer_config: { ...footerCfg, columns: next } }));
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <MediaPickerModal
        open={logoPickerOpen}
        onClose={() => setLogoPickerOpen(false)}
        assets={mediaAssets}
        onAssetCreated={(asset) => setMediaAssets((prev) => [asset, ...prev])}
        onSelect={(img) =>
          setSettings((s) => ({
            ...s,
            header_config: { ...headerCfg, logoImageUrl: img.src, logoImageAlt: img.alt },
          }))
        }
      />
    </form>
  );
}
