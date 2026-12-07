"use client";

import { useState, useTransition } from "react";
import { ExternalLink, Plus, Save, Trash2 } from "lucide-react";
import {
  createRedirectAction,
  deleteRedirectAction,
  toggleRedirectAction,
  updateSiteSettingsAction,
} from "@/app/admin/actions";

export default function SeoManagerClient({ initialSettings, initialRedirects = [] }) {
  const [settings, setSettings] = useState(initialSettings);
  const [redirects, setRedirects] = useState(initialRedirects);
  const [sourcePath, setSourcePath] = useState("");
  const [destPath, setDestPath] = useState("");
  const [statusCode, setStatusCode] = useState("301");
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();

  const handleSaveGlobalSeo = (e) => {
    e.preventDefault();
    setToast(null);
    startTransition(async () => {
      const res = await updateSiteSettingsAction(settings);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setSettings(res.settings);
      setToast({ kind: "ok", text: "Saved global SEO settings & revalidated sitemap." });
    });
  };

  const handleAddRedirect = (e) => {
    e.preventDefault();
    setToast(null);
    startTransition(async () => {
      const res = await createRedirectAction({
        source_path: sourcePath,
        destination_path: destPath,
        status_code: Number(statusCode),
        is_active: true,
      });
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setRedirects((prev) => [res.redirect, ...prev]);
      setSourcePath("");
      setDestPath("");
      setToast({
        kind: "ok",
        text: `Added: ${res.redirect.source_path} now sends visitors to ${res.redirect.destination_path}. It starts working within a minute.`,
      });
    });
  };

  const handleToggleRedirect = (row) => {
    setToast(null);
    startTransition(async () => {
      const res = await toggleRedirectAction(row.id, !row.is_active);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setRedirects((prev) => prev.map((r) => (r.id === row.id ? res.redirect : r)));
      setToast({
        kind: "ok",
        text: res.redirect.is_active
          ? `Switched on: ${row.source_path} redirects again.`
          : `Paused: ${row.source_path} opens normally until you switch it back on.`,
      });
    });
  };

  const handleDeleteRedirect = (row) => {
    if (!window.confirm(`Delete the redirect from ${row.source_path}?`)) return;
    setToast(null);
    startTransition(async () => {
      const res = await deleteRedirectAction(row.id);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setRedirects((prev) => prev.filter((r) => r.id !== row.id));
      setToast({ kind: "ok", text: `Deleted the redirect from ${row.source_path}.` });
    });
  };

  return (
    <div className="adm-stack">
      <div className="adm-header">
        <div>
          <h1 className="adm-title">SEO & Redirects</h1>
          <p className="adm-subtitle">
            Manage global search defaults, verify live technical SEO feeds, and configure 301/302 URL redirects.
          </p>
        </div>
        <div className="adm-row">
          <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
            <span>sitemap.xml</span>
            <ExternalLink size={12} />
          </a>
          <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
            <span>robots.txt</span>
            <ExternalLink size={12} />
          </a>
          <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
            <span>llms.txt</span>
            <ExternalLink size={12} />
          </a>
          <a href="/api/og?slug=/" target="_blank" rel="noopener noreferrer" className="adm-btn adm-btn-sm">
            <span>Preview Dynamic OG</span>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
          {toast.text}
        </div>
      )}

      <form className="adm-card adm-stack" onSubmit={handleSaveGlobalSeo}>
        <div className="adm-row" style={{ justifyContent: "space-between" }}>
          <h2 className="adm-card-title">Global Search Engine Defaults</h2>
          <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm" disabled={pending}>
            <Save size={13} />
            <span>{pending ? "Saving..." : "Save Defaults"}</span>
          </button>
        </div>

        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label" htmlFor="seo-site-url">Website address</label>
            <input
              id="seo-site-url"
              type="url"
              className="adm-input"
              placeholder="https://www.zevotechnologies.com"
              value={settings.site_url}
              onChange={(e) => setSettings((s) => ({ ...s, site_url: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label" htmlFor="seo-google-code">Google Search Console code (optional)</label>
            <input
              id="seo-google-code"
              type="text"
              className="adm-input"
              placeholder="Paste the code from Google's HTML tag"
              value={settings.google_verification || ""}
              onChange={(e) => setSettings((s) => ({ ...s, google_verification: e.target.value }))}
            />
          </div>
        </div>

        <div className="adm-grid-2">
          <div className="adm-field">
            <label className="adm-label" htmlFor="seo-home-title">Home page title</label>
            <input
              id="seo-home-title"
              type="text"
              className="adm-input"
              value={settings.default_meta_title}
              onChange={(e) => setSettings((s) => ({ ...s, default_meta_title: e.target.value }))}
            />
          </div>
          <div className="adm-field">
            <label className="adm-label" htmlFor="seo-title-template">Title for other pages</label>
            <input
              id="seo-title-template"
              type="text"
              className="adm-input"
              value={settings.meta_title_template}
              onChange={(e) => setSettings((s) => ({ ...s, meta_title_template: e.target.value }))}
            />
            <span className="adm-hint">%s is replaced by each page&apos;s own title.</span>
          </div>
        </div>

        <div className="adm-field">
          <label className="adm-label" htmlFor="seo-description">Default description (shown in Google results)</label>
          <textarea
            id="seo-description"
            className="adm-textarea"
            value={settings.default_meta_description}
            onChange={(e) => setSettings((s) => ({ ...s, default_meta_description: e.target.value }))}
          />
        </div>
      </form>

      {/* URL Redirects Manager */}
      <div className="adm-card adm-stack">
        <h2 className="adm-card-title">URL Redirects</h2>
        <p className="adm-hint">
          Send visitors from an old address to a new one, for example after renaming a page. Use Permanent when the
          old page is gone for good (search engines move its ranking to the new page). A new or changed redirect
          starts working within a minute.
        </p>
        <form className="adm-row" onSubmit={handleAddRedirect} style={{ alignItems: "flex-end" }}>
          <div className="adm-field" style={{ flex: 1, minWidth: 180 }}>
            <label className="adm-label" htmlFor="redirect-from">Old address</label>
            <input
              id="redirect-from"
              type="text"
              required
              className="adm-input"
              placeholder="/old-page"
              value={sourcePath}
              onChange={(e) => setSourcePath(e.target.value)}
            />
          </div>
          <div className="adm-field" style={{ flex: 1, minWidth: 180 }}>
            <label className="adm-label" htmlFor="redirect-to">New address</label>
            <input
              id="redirect-to"
              type="text"
              required
              className="adm-input"
              placeholder="/services/custom-erp-software"
              value={destPath}
              onChange={(e) => setDestPath(e.target.value)}
            />
          </div>
          <div className="adm-field" style={{ width: 190 }}>
            <label className="adm-label" htmlFor="redirect-type">Type</label>
            <select
              id="redirect-type"
              className="adm-select"
              value={statusCode}
              onChange={(e) => setStatusCode(e.target.value)}
            >
              <option value="301">Permanent (301)</option>
              <option value="302">Temporary (302)</option>
              <option value="308">Permanent, keeps form posts (308)</option>
              <option value="307">Temporary, keeps form posts (307)</option>
            </select>
          </div>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={pending}>
            <Plus size={14} />
            <span>Add</span>
          </button>
        </form>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>From</th>
                <th>To</th>
                <th>Status</th>
                <th>Active</th>
                <th style={{ textAlign: "right" }}>Delete</th>
              </tr>
            </thead>
            <tbody>
              {redirects.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ color: "var(--adm-text-muted)", textAlign: "center" }}>
                    No redirects configured yet.
                  </td>
                </tr>
              ) : (
                redirects.map((row) => (
                  <tr key={row.id}>
                    <td><code>{row.source_path}</code></td>
                    <td><code>{row.destination_path}</code></td>
                    <td>{row.status_code}</td>
                    <td>
                      <button
                        type="button"
                        className={`adm-pill ${row.is_active ? "adm-pill--published" : "adm-pill--draft"}`}
                        aria-pressed={row.is_active}
                        title={row.is_active ? "Click to pause this redirect" : "Click to switch this redirect on"}
                        disabled={pending}
                        onClick={() => handleToggleRedirect(row)}
                      >
                        {row.is_active ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button
                        type="button"
                        className="adm-btn adm-btn-danger adm-btn-sm"
                        aria-label={`Delete the redirect from ${row.source_path}`}
                        title="Delete redirect"
                        disabled={pending}
                        onClick={() => handleDeleteRedirect(row)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
