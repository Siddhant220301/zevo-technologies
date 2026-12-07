"use client";

import { useState, useTransition } from "react";
import { Check, Copy, Trash2, Upload } from "lucide-react";
import { deleteMediaAssetAction, updateMediaAltAction } from "@/app/admin/actions";
import { MEDIA_ACCEPT, checkMediaFile, uploadMedia } from "@/lib/cms/mediaUpload";

const formatSize = (bytes) => {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return "";
  return n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
};

export default function MediaLibraryClient({ initialAssets = [] }) {
  const [assets, setAssets] = useState(initialAssets);
  const [filter, setFilter] = useState("all");
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");
  const [editingAlt, setEditingAlt] = useState({});
  const [copiedId, setCopiedId] = useState("");
  const [toast, setToast] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [pending, startTransition] = useTransition();

  const visibleAssets = assets.filter((a) => {
    if (filter === "image") return a.media_kind === "image";
    if (filter === "video") return a.media_kind === "video";
    if (filter === "missing_alt") return !a.alt_text || a.alt_text.trim().length < 2;
    return true;
  });

  const chooseFile = (picked) => {
    setToast(null);
    if (!picked) {
      setFile(null);
      return;
    }
    const problem = checkMediaFile(picked);
    if (problem) {
      setFile(null);
      setFileKey((k) => k + 1);
      setToast({ kind: "error", text: problem });
      return;
    }
    setFile(picked);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (uploading) return;
    setToast(null);
    if (!file) {
      setToast({ kind: "error", text: "Choose an image or video file to upload." });
      return;
    }
    if (altText.trim().length < 2) {
      setToast({ kind: "error", text: "Alt text is required before uploading." });
      return;
    }

    setUploading(true);
    try {
      const res = await uploadMedia({ file, altText, caption });
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setAssets((prev) => [res.asset, ...prev]);
      setFile(null);
      setFileKey((k) => k + 1);
      setAltText("");
      setCaption("");
      setToast({ kind: "ok", text: `Uploaded ${res.asset.filename}.` });
    } finally {
      setUploading(false);
    }
  };

  const handleSaveAlt = (asset) => {
    const nextAlt = editingAlt[asset.id] ?? asset.alt_text;
    startTransition(async () => {
      const res = await updateMediaAltAction(asset.id, nextAlt, asset.caption);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setAssets((prev) => prev.map((a) => (a.id === asset.id ? res.asset : a)));
      setToast({ kind: "ok", text: `Saved alt text for ${asset.filename}.` });
    });
  };

  const handleDelete = (asset) => {
    if (!window.confirm(`Delete "${asset.filename}" from the library?`)) return;
    startTransition(async () => {
      const res = await deleteMediaAssetAction(asset.id);
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      setAssets((prev) => prev.filter((a) => a.id !== asset.id));
      setToast({ kind: "ok", text: `Deleted ${asset.filename}.` });
    });
  };

  const copyUrl = async (asset) => {
    try {
      await navigator.clipboard.writeText(new URL(asset.public_url, window.location.origin).href);
      setCopiedId(asset.id || asset.storage_path);
      setTimeout(() => setCopiedId(""), 1600);
    } catch {
      setToast({ kind: "error", text: "Could not copy. Select the address under the file name and copy it by hand." });
    }
  };

  return (
    <div className="adm-stack">
      <div className="adm-header">
        <div>
          <h1 className="adm-title">Media Library</h1>
          <p className="adm-subtitle">
            Upload, replace, and manage images and product films. Every asset requires descriptive alt text for SEO.
          </p>
        </div>

        <div className="adm-segment">
          {[
            ["all", "All"],
            ["image", "Images"],
            ["video", "Videos"],
            ["missing_alt", "Missing Alt"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={filter === key ? "is-active" : ""}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
          {toast.text}
        </div>
      )}

      <form className="adm-card adm-stack" onSubmit={handleUpload}>
        <h2 className="adm-card-title">Upload Image or Video</h2>
        <div className="adm-grid-3">
          <div className="adm-field">
            <label className="adm-label" htmlFor="media-upload-file">Select File</label>
            <input
              key={fileKey}
              id="media-upload-file"
              type="file"
              accept={MEDIA_ACCEPT}
              className="adm-input"
              disabled={uploading}
              onChange={(e) => chooseFile(e.target.files?.[0] || null)}
            />
            <span className="adm-hint">
              {file
                ? `${file.name} · ${formatSize(file.size)}`
                : "JPG, PNG, WebP, AVIF or GIF up to 10 MB · MP4 or WebM up to 25 MB"}
            </span>
          </div>
          <div className="adm-field">
            <label className="adm-label" htmlFor="media-upload-alt">Alt text *</label>
            <input
              id="media-upload-alt"
              type="text"
              required
              maxLength={300}
              className="adm-input"
              placeholder="e.g. IPS ERP attendance dashboard on phone"
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
            />
            <span className="adm-hint">Say what the picture shows. Google and screen readers use it.</span>
          </div>
          <div className="adm-field">
            <label className="adm-label" htmlFor="media-upload-caption">Caption (optional)</label>
            <input
              id="media-upload-caption"
              type="text"
              maxLength={300}
              className="adm-input"
              placeholder="Optional description"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>
        </div>
        <div className="adm-row" style={{ justifyContent: "flex-end" }}>
          <button type="submit" className="adm-btn adm-btn-primary" disabled={uploading || !file}>
            <Upload size={15} />
            <span>{uploading ? "Uploading…" : "Upload Asset"}</span>
          </button>
        </div>
      </form>

      {visibleAssets.length === 0 && (
        <div className="adm-card adm-empty">
          {assets.length === 0
            ? "No images or videos yet. Upload the first one above."
            : "Nothing matches this filter."}
        </div>
      )}

      <div className="adm-grid-3">
        {visibleAssets.map((asset) => {
          const currentAlt = editingAlt[asset.id] ?? asset.alt_text;
          const isDirty = currentAlt !== asset.alt_text;
          const details = [asset.width && asset.height ? `${asset.width}×${asset.height}` : "", formatSize(asset.size_bytes)]
            .filter(Boolean)
            .join(" · ");
          return (
            <div key={asset.id || asset.storage_path} className="adm-card adm-stack" style={{ gap: 10 }}>
              {asset.media_kind === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={asset.public_url}
                  alt={asset.alt_text}
                  loading="lazy"
                  decoding="async"
                  style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 8, background: "#e2e8f0" }}
                />
              ) : (
                <video
                  src={asset.public_url}
                  controls
                  preload="metadata"
                  playsInline
                  style={{ width: "100%", height: 160, objectFit: "cover", borderRadius: 8, background: "#0f172a" }}
                />
              )}

              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5, wordBreak: "break-word" }}>{asset.filename}</div>
                {details && <div className="adm-hint">{details}</div>}
                <div className="adm-hint" style={{ wordBreak: "break-all" }}>
                  {asset.public_url}
                </div>
              </div>

              <div className="adm-field">
                <label className="adm-label" htmlFor={`media-alt-${asset.id}`}>Alt Text</label>
                <div className="adm-row" style={{ flexWrap: "nowrap" }}>
                  <input
                    id={`media-alt-${asset.id}`}
                    type="text"
                    maxLength={300}
                    className="adm-input"
                    value={currentAlt}
                    onChange={(e) => setEditingAlt((prev) => ({ ...prev, [asset.id]: e.target.value }))}
                  />
                  {isDirty && (
                    <button
                      type="button"
                      className="adm-btn adm-btn-primary adm-btn-sm"
                      disabled={pending}
                      onClick={() => handleSaveAlt(asset)}
                    >
                      Save
                    </button>
                  )}
                </div>
              </div>

              <div className="adm-row" style={{ justifyContent: "space-between", marginTop: "auto" }}>
                <button type="button" className="adm-btn adm-btn-sm" onClick={() => copyUrl(asset)}>
                  {copiedId === (asset.id || asset.storage_path) ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedId === (asset.id || asset.storage_path) ? "Copied" : "Copy URL"}</span>
                </button>
                <button
                  type="button"
                  className="adm-btn adm-btn-danger adm-btn-sm"
                  disabled={pending}
                  onClick={() => handleDelete(asset)}
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
