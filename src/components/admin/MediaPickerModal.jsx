"use client";

import { useEffect, useRef, useState } from "react";
import { Upload, X } from "lucide-react";
import { IMAGE_ACCEPT, MEDIA_ACCEPT, VIDEO_ACCEPT, checkMediaFile, uploadMedia } from "@/lib/cms/mediaUpload";

export default function MediaPickerModal({
  open,
  onClose,
  onSelect,
  assets = [],
  onAssetCreated,
  mediaKindFilter = "image",
}) {
  const [file, setFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [altText, setAltText] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState("");
  const [uploading, setUploading] = useState(false);
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  // Escape closes the picker; focus moves into it while it is open
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const onKey = (event) => {
      if (event.key === "Escape") closeRef.current?.();
    };
    document.addEventListener("keydown", onKey);
    dialogRef.current?.querySelector("input, button")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous && typeof previous.focus === "function") previous.focus();
    };
  }, [open]);

  if (!open) return null;

  const kindWord = mediaKindFilter === "video" ? "video" : mediaKindFilter === "image" ? "image" : "file";
  const accept = mediaKindFilter === "video" ? VIDEO_ACCEPT : mediaKindFilter === "image" ? IMAGE_ACCEPT : MEDIA_ACCEPT;
  const filtered = assets.filter((a) => !mediaKindFilter || a.media_kind === mediaKindFilter);

  const resetForm = () => {
    setFile(null);
    setFileKey((k) => k + 1);
    setAltText("");
    setCaption("");
    setError("");
  };

  const close = () => {
    if (uploading) return;
    resetForm();
    onClose();
  };

  const chooseFile = (picked) => {
    setError("");
    if (!picked) {
      setFile(null);
      return;
    }
    const problem = checkMediaFile(picked, mediaKindFilter || undefined);
    if (problem) {
      setFile(null);
      setFileKey((k) => k + 1);
      setError(problem);
      return;
    }
    setFile(picked);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (uploading) return;
    setError("");
    if (!file) {
      setError(`Choose ${kindWord === "image" ? "an image" : `a ${kindWord}`} first.`);
      return;
    }
    if (altText.trim().length < 2) {
      setError(`Describe the ${kindWord} in Alt Text (required for SEO and accessibility).`);
      return;
    }

    setUploading(true);
    try {
      const res = await uploadMedia({ file, altText, caption, onlyKind: mediaKindFilter || undefined });
      if (!res.ok) {
        setError(res.error || "Upload failed.");
        return;
      }
      if (onAssetCreated) onAssetCreated(res.asset);
      onSelect({ src: res.asset.public_url, alt: res.asset.alt_text, caption: res.asset.caption || "" });
      resetForm();
      onClose();
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      className="adm-modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        className="adm-modal adm-stack"
        style={{ maxWidth: 760 }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="media-picker-title"
      >
        <div className="adm-row" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
          <div>
            <h2 id="media-picker-title" className="adm-card-title" style={{ fontSize: 17 }}>
              Choose {kindWord === "image" ? "an image" : `a ${kindWord}`}
            </h2>
            <p className="adm-hint">Pick one from the library, or upload a new one with alt text.</p>
          </div>
          <button type="button" className="adm-btn adm-btn-ghost adm-btn-sm" onClick={close} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <form className="adm-card adm-stack" style={{ background: "var(--adm-bg)", gap: 12 }} onSubmit={handleUpload}>
          <div style={{ fontWeight: 700, fontSize: 13 }}>Upload New File</div>
          {error && (
            <div className="adm-toast adm-toast--error" role="alert">
              {error}
            </div>
          )}
          <div className="adm-grid-2">
            <div className="adm-field">
              <label className="adm-label" htmlFor="media-picker-file">File</label>
              <input
                key={fileKey}
                id="media-picker-file"
                type="file"
                accept={accept}
                className="adm-input"
                disabled={uploading}
                onChange={(e) => chooseFile(e.target.files?.[0] || null)}
              />
              <span className="adm-hint">
                {kindWord === "video"
                  ? "MP4 or WebM, up to 25 MB"
                  : kindWord === "image"
                    ? "JPG, PNG, WebP, AVIF or GIF, up to 10 MB"
                    : "Images up to 10 MB, videos up to 25 MB"}
              </span>
            </div>
            <div className="adm-field">
              <label className="adm-label" htmlFor="media-picker-alt">Alt Text (Required) *</label>
              <input
                id="media-picker-alt"
                type="text"
                maxLength={300}
                className="adm-input"
                placeholder={`Describe what the ${kindWord} shows`}
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
              />
            </div>
          </div>
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <input
              type="text"
              maxLength={300}
              aria-label="Caption (optional)"
              className="adm-input"
              style={{ maxWidth: 340 }}
              placeholder="Optional caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
            <button type="submit" className="adm-btn adm-btn-primary adm-btn-sm" disabled={uploading || !file}>
              <Upload size={14} />
              <span>{uploading ? "Uploading…" : "Upload & Use"}</span>
            </button>
          </div>
        </form>

        {filtered.length === 0 ? (
          <div className="adm-empty">No {kindWord}s in the library yet. Upload one above.</div>
        ) : (
          <div className="adm-grid-3">
            {filtered.map((asset) => (
              <button
                key={asset.id || asset.storage_path}
                type="button"
                className="adm-card adm-media-pick"
                onClick={() => {
                  onSelect({ src: asset.public_url, alt: asset.alt_text, caption: asset.caption || "" });
                  close();
                }}
              >
                {asset.media_kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={asset.public_url}
                    alt={asset.alt_text}
                    loading="lazy"
                    decoding="async"
                    style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 7, background: "#e2e8f0" }}
                  />
                ) : (
                  <video
                    src={asset.public_url}
                    preload="metadata"
                    muted
                    playsInline
                    style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 7, background: "#0f172a" }}
                  />
                )}
                <div style={{ fontSize: 12, fontWeight: 700, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {asset.filename}
                </div>
                <div className="adm-hint" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {asset.alt_text || "No alt text"}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
