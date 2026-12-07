import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { registerMediaAssetAction, uploadMediaAssetAction } from "@/app/admin/actions";
import { MEDIA_TYPES, checkMediaFile, safeFileName } from "@/lib/cms/mediaRules";

export { IMAGE_ACCEPT, MEDIA_ACCEPT, VIDEO_ACCEPT, checkMediaFile } from "@/lib/cms/mediaRules";

// Uploading a picture or video from the admin panel (Media library and the
// media picker inside the page editor).
//   With Supabase: the browser sends the file straight to Supabase Storage
//   (a request through the website may carry at most 4.5 MB on Vercel), then
//   the website records it in the media library.
//   In local mode: the file goes through the website to public/uploads.

async function imageSize(file) {
  if (MEDIA_TYPES[file.type] !== "image" || typeof createImageBitmap !== "function") {
    return { width: null, height: null };
  }
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    if (bitmap.close) bitmap.close();
    return size;
  } catch {
    return { width: null, height: null };
  }
}

// Uploads one file. Returns { ok: true, asset } or { ok: false, error }.
export async function uploadMedia({ file, altText, caption = "", onlyKind }) {
  const problem = checkMediaFile(file, onlyKind);
  if (problem) return { ok: false, error: problem };
  const alt = String(altText || "").trim();
  if (alt.length < 2) {
    return { ok: false, error: "Add a short description (alt text): it is read by search engines and screen readers." };
  }
  const note = String(caption || "").trim();
  const size = await imageSize(file);

  const supabase = createBrowserSupabaseClient();
  if (!supabase) {
    const form = new FormData();
    form.append("file", file);
    form.append("alt_text", alt);
    form.append("caption", note);
    if (size.width && size.height) {
      form.append("width", String(size.width));
      form.append("height", String(size.height));
    }
    try {
      return await uploadMediaAssetAction(form);
    } catch {
      return { ok: false, error: "The upload did not reach the server. Try a smaller file or try again." };
    }
  }

  const storagePath = `uploads/${Date.now()}-${safeFileName(file.name)}`;
  const { error: uploadError } = await supabase.storage
    .from("cms-media")
    .upload(storagePath, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (uploadError) {
    return { ok: false, error: `Upload failed: ${uploadError.message}` };
  }

  let result;
  try {
    result = await registerMediaAssetAction({
      storage_path: storagePath,
      filename: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      width: size.width,
      height: size.height,
      alt_text: alt,
      caption: note,
    });
  } catch {
    result = { ok: false, error: "The file was uploaded but could not be added to the library. Try again." };
  }
  if (!result || !result.ok) {
    // Leave no stray file behind when it could not be recorded
    await supabase.storage.from("cms-media").remove([storagePath]).catch(() => {});
    return result || { ok: false, error: "The file could not be added to the library. Try again." };
  }
  return result;
}
