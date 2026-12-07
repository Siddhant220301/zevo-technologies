// Which files the media library accepts. Used by the upload screens (to warn
// at once) and by the server (which checks again). Supabase Storage enforces
// the same list and the 25 MB cap (supabase/setup.sql).

// Formats every browser shows and the site's image service can resize
export const MEDIA_TYPES = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/avif": "image",
  "image/gif": "image",
  "video/mp4": "video",
  "video/webm": "video",
};

export const MAX_BYTES = { image: 10 * 1024 * 1024, video: 25 * 1024 * 1024 };

export const IMAGE_ACCEPT = Object.keys(MEDIA_TYPES).filter((t) => MEDIA_TYPES[t] === "image").join(",");
export const VIDEO_ACCEPT = Object.keys(MEDIA_TYPES).filter((t) => MEDIA_TYPES[t] === "video").join(",");
export const MEDIA_ACCEPT = `${IMAGE_ACCEPT},${VIDEO_ACCEPT}`;

const mb = (bytes) => `${Math.round((bytes / 1048576) * 10) / 10} MB`;

// What is wrong with the file, or null when it can be uploaded
export function checkMediaFile(file, onlyKind) {
  if (!file || !file.size) return "Choose an image or video file first.";
  const kind = MEDIA_TYPES[file.type];
  if (!kind) return "Use a JPG, PNG, WebP, AVIF or GIF image, or an MP4 or WebM video.";
  if (onlyKind && kind !== onlyKind) return `Choose ${onlyKind === "video" ? "a video" : "an image"} here.`;
  if (file.size > MAX_BYTES[kind]) {
    return `That file is ${mb(file.size)}; ${kind === "video" ? "videos" : "images"} can be up to ${mb(MAX_BYTES[kind])}.`;
  }
  return null;
}

// Storage-safe file name: lower case letters, digits, dot, dash, underscore
export function safeFileName(name) {
  const cleaned = String(name || "file")
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|-+$/g, "")
    .slice(-80);
  return cleaned || "file";
}

// Where an uploaded file lives in the "cms-media" bucket
export const UPLOAD_PATH_PATTERN = /^uploads\/\d{10,16}-[a-z0-9._-]{1,80}$/;
