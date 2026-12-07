import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import {
  DEFAULT_MEDIA_ASSETS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_THEME_CONFIG,
  SECTION_TEMPLATES,
  buildDefaultSeedPages,
} from "@/lib/cms/defaults";
import { buildStarterSections } from "@/lib/cms/starterPages";
import { LOCAL_DATA_DIR, isLocalModeAllowed } from "@/lib/cms/localPaths";
import { safeFileName } from "@/lib/cms/mediaRules";

const DATA_DIR = LOCAL_DATA_DIR;
const DATA_FILE = path.join(DATA_DIR, "cms.json");
const BACKUP_FILE = `${DATA_FILE}.bak`;
const UPLOAD_DIR = path.join(/*turbopackIgnore: true*/ process.cwd(), "public", "uploads");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Writes the whole store to a temporary file, then swaps it in. On Windows the
// swap can fail for a moment while something else has the file open (an
// editor, a virus scanner, another read), so it is retried a few times.
async function writeStoreFile(store) {
  const tmp = `${DATA_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(store, null, 2), "utf8");
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(tmp, DATA_FILE);
      return;
    } catch (err) {
      if (attempt >= 5 || !["EPERM", "EBUSY", "EACCES"].includes(err.code)) {
        await fs.unlink(tmp).catch(() => {});
        throw err;
      }
      await sleep(60 * (attempt + 1));
    }
  }
}

function buildInitialStore() {
  const now = new Date().toISOString();
  const seedPages = buildDefaultSeedPages();
  const pages = [];
  const page_sections = [];

  for (const pageDef of seedPages) {
    const pageId = crypto.randomUUID();
    const { sections, ...rest } = pageDef;
    pages.push({
      id: pageId,
      ...rest,
      published_at: rest.status === "published" ? now : null,
      created_at: now,
      updated_at: now,
    });

    for (const sec of sections) {
      page_sections.push({
        id: crypto.randomUUID(),
        page_id: pageId,
        ...sec,
        created_at: now,
        updated_at: now,
      });
    }
  }

  const media_assets = DEFAULT_MEDIA_ASSETS.map((item) => ({
    id: crypto.randomUUID(),
    ...item,
    created_by: null,
    created_at: now,
  }));

  return {
    site_settings: { ...DEFAULT_SITE_SETTINGS, updated_at: now },
    theme_config: { ...DEFAULT_THEME_CONFIG, updated_at: now },
    media_assets,
    pages,
    page_sections,
    section_versions: [],
    seo_redirects: [],
  };
}

let writeQueue = Promise.resolve();

async function readJsonFile(file) {
  return JSON.parse(await fs.readFile(file, "utf8"));
}

// Reads the store. The default content is written only when there is no store
// file at all: a file that cannot be read or parsed is never overwritten (the
// last good copy is used instead), so local edits can never be wiped.
async function ensureStoreFile() {
  if (!isLocalModeAllowed()) {
    throw new Error("Local mode is off here: connect Supabase to edit the site.");
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    return await readJsonFile(DATA_FILE);
  } catch (err) {
    if (err.code !== "ENOENT") {
      // A moment's file lock on Windows: try once more before the backup
      await sleep(80);
      try {
        return await readJsonFile(DATA_FILE);
      } catch {
        try {
          return await readJsonFile(BACKUP_FILE);
        } catch {
          throw new Error(
            `Could not read ${DATA_FILE}. It has been left untouched: fix or restore it (a copy may be in cms.json.bak).`
          );
        }
      }
    }
  }
  const initial = buildInitialStore();
  await writeStoreFile(initial);
  return initial;
}

export async function readLocalCmsData() {
  return ensureStoreFile();
}

async function mutateLocalCms(mutator) {
  let result;
  const run = writeQueue.then(async () => {
    const store = await ensureStoreFile();
    result = await mutator(store);
    // Keep the last good version next to the new one
    await fs.copyFile(DATA_FILE, BACKUP_FILE).catch(() => {});
    await writeStoreFile(store);
  });
  writeQueue = run.catch(() => {});
  await run;
  return result;
}

export async function localCreatePage(data, starterKit = "blank") {
  return mutateLocalCms(async (store) => {
    if (store.pages.some((p) => p.slug === data.slug)) {
      throw new Error(`A page with URL "${data.slug}" already exists.`);
    }
    const now = new Date().toISOString();
    const pageId = crypto.randomUUID();
    let entityMeta = data.entity_meta || {};

    if (data.page_type === "service_detail") {
      const slugShort = data.slug.replace(/^\/services\//, "");
      entityMeta = {
        slug: slugShort,
        name: data.title,
        code: "07 // SERVICE",
        chip: "webapp",
        face: data.die_config?.defaultFace ?? 0,
        lead: "Custom software service by Zevo Technologies.",
      };
    } else if (data.page_type === "work_detail") {
      const slugShort = data.slug.replace(/^\/work\//, "");
      entityMeta = {
        slug: slugShort,
        name: data.title,
        client: data.title,
        industry: "Software",
        kind: "Custom System",
        status: "CLIENT PROJECT",
        tone: "client",
        cardTitle: data.title,
        summary: "Summarize the project and outcomes here.",
        facts: [],
        shot: null,
        link: null,
        chip: "webapp",
        services: [],
      };
    }

    const page = {
      id: pageId,
      ...data,
      is_system: false,
      display_order: store.pages.length + 1,
      entity_meta: entityMeta,
      published_at: data.status === "published" ? now : null,
      created_at: now,
      updated_at: now,
    };
    store.pages.push(page);

    const starterSections = buildStarterSections({ pageId, starterKit, data });
    for (const sec of starterSections) {
      store.page_sections.push({
        id: crypto.randomUUID(),
        ...sec,
        created_at: now,
        updated_at: now,
      });
    }

    return page;
  });
}

export async function localDuplicatePage(pageId) {
  return mutateLocalCms((store) => {
    const original = store.pages.find((p) => p.id === pageId);
    if (!original) throw new Error("Page not found.");
    const now = new Date().toISOString();
    const baseSlug = original.slug === "/" ? "/home" : original.slug;
    const copySlug = `${baseSlug}-copy-${Date.now().toString().slice(-4)}`;
    const newId = crypto.randomUUID();
    const cloned = {
      ...original,
      id: newId,
      slug: copySlug,
      title: `${original.title} (Copy)`,
      page_type: original.page_type === "home" ? "custom" : original.page_type,
      status: "draft",
      is_system: false,
      display_order: (original.display_order || 0) + 1,
      seo: { ...(original.seo || {}), canonicalUrl: copySlug },
      published_at: null,
      created_at: now,
      updated_at: now,
    };
    store.pages.push(cloned);

    const origSections = store.page_sections
      .filter((s) => s.page_id === pageId)
      .sort((a, b) => a.display_order - b.display_order);

    for (const s of origSections) {
      store.page_sections.push({
        ...structuredClone(s),
        id: crypto.randomUUID(),
        page_id: newId,
        created_at: now,
        updated_at: now,
      });
    }

    return cloned;
  });
}

export async function localUpdatePageMeta(pageId, updates) {
  return mutateLocalCms((store) => {
    const idx = store.pages.findIndex((p) => p.id === pageId);
    if (idx === -1) throw new Error("Page not found.");
    const existing = store.pages[idx];
    const now = new Date().toISOString();
    const next = {
      ...existing,
      ...updates,
      updated_at: now,
      published_at:
        updates.status === "published" ? existing.published_at || now : existing.published_at,
    };
    store.pages[idx] = next;
    return next;
  });
}

export async function localDeletePage(pageId) {
  return mutateLocalCms((store) => {
    const page = store.pages.find((p) => p.id === pageId);
    if (!page) throw new Error("Page not found.");
    if (page.is_system) throw new Error("System pages cannot be deleted.");
    store.pages = store.pages.filter((p) => p.id !== pageId);
    store.page_sections = store.page_sections.filter((s) => s.page_id !== pageId);
    store.section_versions = store.section_versions.filter((v) => v.page_id !== pageId);
    return page;
  });
}

export async function localAddSection(pageId, templateType, contentSide = "left") {
  return mutateLocalCms((store) => {
    const tpl = SECTION_TEMPLATES.find((t) => t.type === templateType);
    if (!tpl) throw new Error("Unknown section template.");
    const page = store.pages.find((p) => p.id === pageId);
    if (!page) throw new Error("Page not found.");
    const now = new Date().toISOString();
    const existing = store.page_sections.filter((s) => s.page_id === pageId);
    const maxOrder = existing.reduce((m, s) => Math.max(m, s.display_order), -1);
    const dieRail = contentSide === "right" ? "left" : contentSide === "full" ? "none" : "right";

    const inserted = {
      id: crypto.randomUUID(),
      page_id: pageId,
      section_key: `${templateType}-${Date.now().toString(36)}`,
      section_type: tpl.type,
      label: tpl.label,
      display_order: maxOrder + 1,
      // On a live page a new section starts hidden, so its sample text never
      // reaches visitors before it has been edited
      is_visible: page.status !== "published",
      content: structuredClone(tpl.defaultContent),
      layout_options: { contentSide, dieRail, dieFace: null },
      scroll_theme: { mode: "inherit", lightOverride: null, darkOverride: null },
      created_at: now,
      updated_at: now,
    };
    store.page_sections.push(inserted);
    store.section_versions.unshift({
      id: crypto.randomUUID(),
      page_id: pageId,
      section_id: inserted.id,
      section_key: inserted.section_key,
      section_type: inserted.section_type,
      snapshot: structuredClone(inserted),
      action: "save",
      created_at: now,
    });
    return inserted;
  });
}

export async function localUpdateSection(sectionId, patch) {
  return mutateLocalCms((store) => {
    const idx = store.page_sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) throw new Error("Section not found.");
    const current = store.page_sections[idx];
    const now = new Date().toISOString();

    store.section_versions.unshift({
      id: crypto.randomUUID(),
      page_id: current.page_id,
      section_id: current.id,
      section_key: current.section_key,
      section_type: current.section_type,
      snapshot: structuredClone(current),
      action: "save",
      created_at: now,
    });
    store.section_versions = store.section_versions.slice(0, 120);

    const updated = {
      ...current,
      ...patch,
      updated_at: now,
    };
    store.page_sections[idx] = updated;
    const page = store.pages.find((p) => p.id === current.page_id);
    if (page) page.updated_at = now;
    return { section: updated, slug: page?.slug };
  });
}

export async function localToggleSectionVisibility(sectionId, isVisible) {
  return mutateLocalCms((store) => {
    const idx = store.page_sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) throw new Error("Section not found.");
    store.page_sections[idx].is_visible = Boolean(isVisible);
    store.page_sections[idx].updated_at = new Date().toISOString();
    const page = store.pages.find((p) => p.id === store.page_sections[idx].page_id);
    return { section: store.page_sections[idx], slug: page?.slug };
  });
}

export async function localReorderSections(pageId, orderedIds) {
  return mutateLocalCms((store) => {
    const now = new Date().toISOString();
    orderedIds.forEach((id, order) => {
      const sec = store.page_sections.find((s) => s.id === id && s.page_id === pageId);
      if (sec) {
        sec.display_order = order;
        sec.updated_at = now;
      }
    });
    const page = store.pages.find((p) => p.id === pageId);
    if (page) page.updated_at = now;
    return { slug: page?.slug };
  });
}

export async function localDeleteSection(sectionId) {
  return mutateLocalCms((store) => {
    const current = store.page_sections.find((s) => s.id === sectionId);
    if (!current) throw new Error("Section not found.");
    const now = new Date().toISOString();
    store.section_versions.unshift({
      id: crypto.randomUUID(),
      page_id: current.page_id,
      section_id: current.id,
      section_key: current.section_key,
      section_type: current.section_type,
      snapshot: structuredClone(current),
      action: "delete",
      created_at: now,
    });
    store.page_sections = store.page_sections.filter((s) => s.id !== sectionId);
    const page = store.pages.find((p) => p.id === current.page_id);
    return { slug: page?.slug };
  });
}

export async function localRestoreSectionVersion(versionId) {
  return mutateLocalCms((store) => {
    const ver = store.section_versions.find((v) => v.id === versionId);
    if (!ver || !ver.snapshot) throw new Error("Version snapshot not found.");
    const snap = ver.snapshot;
    const now = new Date().toISOString();
    const existingIdx = store.page_sections.findIndex(
      (s) => s.page_id === ver.page_id && s.section_key === snap.section_key
    );

    let restored;
    if (existingIdx !== -1) {
      restored = {
        ...store.page_sections[existingIdx],
        label: snap.label,
        is_visible: snap.is_visible,
        content: structuredClone(snap.content),
        layout_options: structuredClone(snap.layout_options),
        scroll_theme: structuredClone(snap.scroll_theme),
        updated_at: now,
      };
      store.page_sections[existingIdx] = restored;
    } else {
      restored = {
        ...structuredClone(snap),
        id: crypto.randomUUID(),
        page_id: ver.page_id,
        updated_at: now,
      };
      store.page_sections.push(restored);
    }

    store.section_versions.unshift({
      id: crypto.randomUUID(),
      page_id: ver.page_id,
      section_id: restored.id,
      section_key: restored.section_key,
      section_type: restored.section_type,
      snapshot: structuredClone(restored),
      action: "restore",
      created_at: now,
    });

    const page = store.pages.find((p) => p.id === ver.page_id);
    return { section: restored, slug: page?.slug };
  });
}

export async function localUpdateSiteSettings(data) {
  return mutateLocalCms((store) => {
    store.site_settings = {
      ...store.site_settings,
      ...data,
      id: 1,
      updated_at: new Date().toISOString(),
    };
    return store.site_settings;
  });
}

export async function localUpdateThemeConfig(data) {
  return mutateLocalCms((store) => {
    store.theme_config = {
      ...store.theme_config,
      ...data,
      id: 1,
      updated_at: new Date().toISOString(),
    };
    return store.theme_config;
  });
}

export async function localResetThemeConfig() {
  return mutateLocalCms((store) => {
    store.theme_config = {
      ...DEFAULT_THEME_CONFIG,
      updated_at: new Date().toISOString(),
    };
    return store.theme_config;
  });
}

export async function localSaveUploadedMedia({ file, altText, caption, width = null, height = null }) {
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const diskName = `${Date.now()}-${safeFileName(file.name)}`;
  const diskPath = path.join(UPLOAD_DIR, diskName);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(diskPath, buffer);

  const mime = file.type || "application/octet-stream";
  const publicUrl = `/uploads/${diskName}`;

  return mutateLocalCms((store) => {
    const asset = {
      id: crypto.randomUUID(),
      storage_path: `uploads/${diskName}`,
      public_url: publicUrl,
      filename: file.name,
      mime_type: mime,
      media_kind: mime.startsWith("video/") ? "video" : "image",
      width,
      height,
      size_bytes: file.size,
      alt_text: altText,
      caption: caption || "",
      created_by: null,
      created_at: new Date().toISOString(),
    };
    store.media_assets.unshift(asset);
    return asset;
  });
}

export async function localUpdateMediaAlt(assetId, altText, caption = "") {
  return mutateLocalCms((store) => {
    const asset = store.media_assets.find((a) => a.id === assetId);
    if (!asset) throw new Error("Asset not found.");
    asset.alt_text = altText;
    asset.caption = caption || "";
    return asset;
  });
}

export async function localDeleteMediaAsset(assetId) {
  return mutateLocalCms(async (store) => {
    const asset = store.media_assets.find((a) => a.id === assetId);
    if (!asset) throw new Error("Asset not found.");
    if (asset.public_url?.startsWith("/uploads/")) {
      const diskPath = path.join(UPLOAD_DIR, path.basename(asset.public_url));
      await fs.unlink(diskPath).catch(() => {});
    }
    store.media_assets = store.media_assets.filter((a) => a.id !== assetId);
    return true;
  });
}

export async function localCreateRedirect(data) {
  return mutateLocalCms((store) => {
    if (store.seo_redirects.some((r) => r.source_path === data.source_path)) {
      throw new Error("Redirect for this source path already exists.");
    }
    const row = {
      id: crypto.randomUUID(),
      ...data,
      created_at: new Date().toISOString(),
    };
    store.seo_redirects.unshift(row);
    return row;
  });
}

export async function localToggleRedirect(id, isActive) {
  return mutateLocalCms((store) => {
    const row = store.seo_redirects.find((r) => r.id === id);
    if (!row) throw new Error("Redirect not found.");
    row.is_active = Boolean(isActive);
    return row;
  });
}

export async function localDeleteRedirect(id) {
  return mutateLocalCms((store) => {
    store.seo_redirects = store.seo_redirects.filter((r) => r.id !== id);
    return true;
  });
}
