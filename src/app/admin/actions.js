"use server";

import { redirect } from "next/navigation";
import { getAdminSession, requireAdmin } from "@/lib/cms/auth";
import { getSupabaseConfig } from "@/lib/supabase/config";
import {
  clearLocalSessionCookie,
  createFirstLocalAdmin,
  verifyLocalAdminCredentials,
} from "@/lib/cms/localAuth";
import {
  localAddSection,
  localCreatePage,
  localCreateRedirect,
  localDeleteMediaAsset,
  localDeletePage,
  localDeleteRedirect,
  localDeleteSection,
  localDuplicatePage,
  localReorderSections,
  localResetThemeConfig,
  localRestoreSectionVersion,
  localSaveUploadedMedia,
  localToggleRedirect,
  localToggleSectionVisibility,
  localUpdateMediaAlt,
  localUpdatePageMeta,
  localUpdateSection,
  localUpdateSiteSettings,
  localUpdateThemeConfig,
  readLocalCmsData,
} from "@/lib/cms/localStore";
import {
  DEFAULT_CUBE_CONFIG,
  DEFAULT_DARK_TOKENS,
  DEFAULT_DIE_FACE_COLORS,
  DEFAULT_LIGHT_TOKENS,
  SECTION_TEMPLATES,
} from "@/lib/cms/defaults";
import { buildStarterSections } from "@/lib/cms/starterPages";
import { invalidateCmsServerAction } from "@/lib/cms/revalidation";
import { MEDIA_TYPES, UPLOAD_PATH_PATTERN, checkMediaFile, safeFileName } from "@/lib/cms/mediaRules";
import { findEmail, hasPhone } from "@/lib/enquiry";
import {
  buildEnquiryTimelineMessages,
  localBulkUpdateEnquiryStatus,
  localClearVisitorEvents,
  localDeleteEnquiry,
  localSaveEnquiry,
  localUpdateEnquiry,
  stageChangeMessage,
} from "@/lib/cms/leadsStore";
import {
  EnquiryStatusEnum,
  EnquiryUpdateSchema,
  LayoutOptionsSchema,
  ManualEnquirySchema,
  MediaAssetCreateSchema,
  PageInputSchema,
  PageSeoSchema,
  RedirectInputSchema,
  ScrollThemeSchema,
  SectionUpdateSchema,
  SiteSettingsSchema,
  ThemeConfigSchema,
  validateSectionContent,
} from "@/lib/cms/schemas";

export async function localSetupAdminAction(payload) {
  if (getSupabaseConfig().isConfigured) {
    return { ok: false, error: "Supabase auth is active." };
  }
  return createFirstLocalAdmin(payload?.email, payload?.password);
}

export async function localLoginAction(payload) {
  if (getSupabaseConfig().isConfigured) {
    return { ok: false, error: "Supabase auth is active." };
  }
  return verifyLocalAdminCredentials(payload?.email, payload?.password);
}

export async function signOutAction() {
  const session = await requireAdmin();
  if (session.mode === "local") {
    await clearLocalSessionCookie();
  } else {
    await session.supabase.auth.signOut();
  }
  redirect("/admin/login");
}

// Signs out whoever is signed in, admin or not (the "not an admin" screen)
export async function signOutAnyAction() {
  const session = await getAdminSession();
  if (session.mode === "local") {
    await clearLocalSessionCookie();
  } else if (session.supabase) {
    await session.supabase.auth.signOut();
  }
  redirect("/admin/login");
}

function slugifySegment(raw) {
  return String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9/-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-]+|[-]+$/g, "");
}

export async function createPageAction(input) {
  const session = await requireAdmin();
  const starterKit = String(input?.starterKit || "blank");
  const parsed = PageInputSchema.safeParse({
    ...input,
    slug: input.slug.startsWith("/") ? slugifySegment(input.slug) || "/" : `/${slugifySegment(input.slug)}`,
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid page data." };
  }

  const data = parsed.data;

  if (session.mode === "local") {
    try {
      const created = await localCreatePage(data, starterKit);
      invalidateCmsServerAction({ slug: created.slug, allPages: true });
      return { ok: true, page: created };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not create page." };
    }
  }

  const { supabase } = session;
  const { data: created, error } = await supabase
    .from("pages")
    .insert({
      ...data,
      published_at: data.status === "published" ? new Date().toISOString() : null,
    })
    .select("*")
    .single();

  if (error) {
    return { ok: false, error: error.message };
  }

  if (data.page_type === "service_detail") {
    const slugShort = data.slug.replace(/^\/services\//, "");
    await supabase
      .from("pages")
      .update({
        entity_meta: {
          slug: slugShort,
          name: data.title,
          code: "07 // SERVICE",
          chip: "webapp",
          face: data.die_config.defaultFace,
          lead: "Custom software service by Zevo Technologies.",
        },
      })
      .eq("id", created.id);
  } else if (data.page_type === "work_detail") {
    const slugShort = data.slug.replace(/^\/work\//, "");
    await supabase
      .from("pages")
      .update({
        entity_meta: {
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
        },
      })
      .eq("id", created.id);
  }

  const starterSections = buildStarterSections({ pageId: created.id, starterKit, data });
  if (starterSections.length > 0) {
    await supabase.from("page_sections").insert(starterSections);
  }

  invalidateCmsServerAction({ slug: created.slug, allPages: true });
  return { ok: true, page: created };
}

export async function duplicatePageAction(pageId) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      const cloned = await localDuplicatePage(pageId);
      invalidateCmsServerAction({ allPages: true });
      return { ok: true, page: cloned };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not duplicate page." };
    }
  }

  const { supabase } = session;
  const { data: original, error } = await supabase
    .from("pages")
    .select("*")
    .eq("id", pageId)
    .maybeSingle();

  if (error || !original) return { ok: false, error: "Page not found." };

  const baseSlug = original.slug === "/" ? "/home" : original.slug;
  const copySlug = `${baseSlug}-copy-${Date.now().toString().slice(-4)}`;

  const { data: cloned, error: insertErr } = await supabase
    .from("pages")
    .insert({
      slug: copySlug,
      title: `${original.title} (Copy)`,
      page_type: original.page_type === "home" ? "custom" : original.page_type,
      status: "draft",
      is_system: false,
      display_order: (original.display_order || 0) + 1,
      die_config: original.die_config,
      entity_meta: original.entity_meta,
      seo: { ...(original.seo || {}), canonicalUrl: copySlug },
    })
    .select("*")
    .single();

  if (insertErr) return { ok: false, error: insertErr.message };

  const { data: origSections } = await supabase
    .from("page_sections")
    .select("*")
    .eq("page_id", pageId)
    .order("display_order", { ascending: true });

  if (Array.isArray(origSections) && origSections.length > 0) {
    const newSections = origSections.map((s) => ({
      page_id: cloned.id,
      section_key: s.section_key,
      section_type: s.section_type,
      label: s.label,
      display_order: s.display_order,
      is_visible: s.is_visible,
      content: s.content,
      layout_options: s.layout_options,
      scroll_theme: s.scroll_theme,
    }));
    await supabase.from("page_sections").insert(newSections);
  }

  invalidateCmsServerAction({ allPages: true });
  return { ok: true, page: cloned };
}

export async function updatePageMetaAction(pageId, payload) {
  const session = await requireAdmin();

  let existing;
  if (session.mode === "local") {
    const store = await readLocalCmsData();
    existing = (store.pages || []).find((p) => p.id === pageId);
  } else {
    const { data } = await session.supabase.from("pages").select("*").eq("id", pageId).maybeSingle();
    existing = data;
  }
  if (!existing) return { ok: false, error: "Page not found." };

  const seoParsed = PageSeoSchema.safeParse(payload.seo || {});
  if (!seoParsed.success) {
    return { ok: false, error: seoParsed.error.issues[0]?.message || "Invalid SEO fields." };
  }

  const nextSlug = existing.is_system
    ? existing.slug
    : payload.slug?.startsWith("/")
      ? slugifySegment(payload.slug) || existing.slug
      : `/${slugifySegment(payload.slug || existing.slug)}`;

  const nextStatus = payload.status === "published" ? "published" : "draft";

  if (session.mode === "local") {
    try {
      const updated = await localUpdatePageMeta(pageId, {
        title: String(payload.title || existing.title).trim(),
        slug: nextSlug,
        status: nextStatus,
        seo: seoParsed.data,
        die_config: payload.die_config || existing.die_config,
        entity_meta: payload.entity_meta || existing.entity_meta,
      });
      invalidateCmsServerAction({ slug: updated.slug, allPages: true });
      return { ok: true, page: updated };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not update page." };
    }
  }

  const { data: updated, error } = await session.supabase
    .from("pages")
    .update({
      title: String(payload.title || existing.title).trim(),
      slug: nextSlug,
      status: nextStatus,
      seo: seoParsed.data,
      die_config: payload.die_config || existing.die_config,
      entity_meta: payload.entity_meta || existing.entity_meta,
      published_at: nextStatus === "published" ? existing.published_at || new Date().toISOString() : existing.published_at,
    })
    .eq("id", pageId)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ slug: updated.slug, allPages: true });
  return { ok: true, page: updated };
}

export async function quickTogglePageStatusAction(pageId, status) {
  const session = await requireAdmin();
  const nextStatus = status === "published" ? "published" : "draft";

  if (session.mode === "local") {
    try {
      const updated = await localUpdatePageMeta(pageId, { status: nextStatus });
      invalidateCmsServerAction({ slug: updated.slug, allPages: true });
      return { ok: true, page: updated };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not update page status." };
    }
  }

  const { data: existing } = await session.supabase
    .from("pages")
    .select("id, slug, published_at")
    .eq("id", pageId)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Page not found." };

  const { data: updated, error } = await session.supabase
    .from("pages")
    .update({
      status: nextStatus,
      published_at:
        nextStatus === "published"
          ? existing.published_at || new Date().toISOString()
          : existing.published_at,
    })
    .eq("id", pageId)
    .select("*")
    .single();
  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ slug: updated.slug, allPages: true });
  return { ok: true, page: updated };
}

export async function deletePageAction(pageId) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      const page = await localDeletePage(pageId);
      invalidateCmsServerAction({ slug: page.slug, allPages: true });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not delete page." };
    }
  }

  const { supabase } = session;
  const { data: page } = await supabase.from("pages").select("id, slug, is_system").eq("id", pageId).maybeSingle();
  if (!page) return { ok: false, error: "Page not found." };
  if (page.is_system) return { ok: false, error: "System pages cannot be deleted (you can hide sections instead)." };

  const { error } = await supabase.from("pages").delete().eq("id", pageId);
  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ slug: page.slug, allPages: true });
  return { ok: true };
}

export async function addSectionAction(pageId, templateType, contentSide = "left") {
  const session = await requireAdmin();
  const tpl = SECTION_TEMPLATES.find((t) => t.type === templateType);
  if (!tpl) return { ok: false, error: "Unknown section template." };

  if (session.mode === "local") {
    try {
      const inserted = await localAddSection(pageId, templateType, contentSide);
      const store = await readLocalCmsData();
      const page = (store.pages || []).find((p) => p.id === pageId);
      invalidateCmsServerAction({ slug: page?.slug, allPages: true });
      return { ok: true, section: inserted };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not add section." };
    }
  }

  const { supabase, user } = session;
  const { data: page } = await supabase.from("pages").select("slug, status").eq("id", pageId).maybeSingle();
  if (!page) return { ok: false, error: "Page not found." };

  const { data: existingSections } = await supabase
    .from("page_sections")
    .select("display_order")
    .eq("page_id", pageId)
    .order("display_order", { ascending: false })
    .limit(1);

  const nextOrder = existingSections?.[0] ? existingSections[0].display_order + 1 : 0;
  const sectionKey = `${templateType}-${Date.now().toString(36)}`;
  const dieRail = contentSide === "right" ? "left" : contentSide === "full" ? "none" : "right";

  const { data: inserted, error } = await supabase
    .from("page_sections")
    .insert({
      page_id: pageId,
      section_key: sectionKey,
      section_type: tpl.type,
      label: tpl.label,
      display_order: nextOrder,
      // On a live page a new section starts hidden, so its sample text never
      // reaches visitors before it has been edited
      is_visible: page.status !== "published",
      content: tpl.defaultContent,
      layout_options: { contentSide, dieRail, dieFace: null },
      scroll_theme: { mode: "inherit", lightOverride: null, darkOverride: null },
    })
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  await supabase.from("section_versions").insert({
    page_id: pageId,
    section_id: inserted.id,
    section_key: inserted.section_key,
    section_type: inserted.section_type,
    snapshot: inserted,
    action: "save",
    created_by: user.id,
  });

  invalidateCmsServerAction({ slug: page.slug, allPages: true });
  return { ok: true, section: inserted };
}

// The newest saved versions of a page's sections (editor → History)
export async function listPageVersionsAction(pageId) {
  const session = await requireAdmin();
  if (session.mode === "local") {
    const store = await readLocalCmsData();
    const versions = (store.section_versions || [])
      .filter((v) => v.page_id === pageId)
      .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))
      .slice(0, 30);
    return { ok: true, versions };
  }

  const { data, error } = await session.supabase
    .from("section_versions")
    .select("id, section_id, section_key, section_type, action, snapshot, created_at")
    .eq("page_id", pageId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) return { ok: false, error: error.message };
  return { ok: true, versions: data || [] };
}

export async function updateSectionAction(sectionId, payload) {
  const session = await requireAdmin();

  let current;
  if (session.mode === "local") {
    const store = await readLocalCmsData();
    current = (store.page_sections || []).find((s) => s.id === sectionId);
  } else {
    const { data } = await session.supabase
      .from("page_sections")
      .select("*")
      .eq("id", sectionId)
      .maybeSingle();
    current = data;
  }
  if (!current) return { ok: false, error: "Section not found." };

  const baseParsed = SectionUpdateSchema.safeParse({
    id: current.id,
    page_id: current.page_id,
    section_key: current.section_key,
    section_type: current.section_type,
    label: payload.label ?? current.label,
    is_visible: typeof payload.is_visible === "boolean" ? payload.is_visible : current.is_visible,
    content: payload.content ?? current.content,
    layout_options: payload.layout_options ?? current.layout_options,
    scroll_theme: payload.scroll_theme ?? current.scroll_theme,
  });

  if (!baseParsed.success) {
    return { ok: false, error: baseParsed.error.issues[0]?.message || "Invalid section payload." };
  }

  const contentValidation = validateSectionContent(current.section_type, baseParsed.data.content);
  if (!contentValidation.success) {
    return {
      ok: false,
      error: contentValidation.error.issues[0]?.message || "Invalid section content fields.",
    };
  }

  const layoutParsed = LayoutOptionsSchema.parse(baseParsed.data.layout_options);
  const scrollThemeParsed = ScrollThemeSchema.parse(baseParsed.data.scroll_theme);

  // Nothing changed: keep History free of identical copies
  const sameAsBefore =
    JSON.stringify([current.label, current.is_visible, current.content, current.layout_options, current.scroll_theme]) ===
    JSON.stringify([
      baseParsed.data.label,
      baseParsed.data.is_visible,
      contentValidation.data,
      layoutParsed,
      scrollThemeParsed,
    ]);
  if (sameAsBefore) return { ok: true, section: current, unchanged: true };

  if (session.mode === "local") {
    try {
      const { section: updated, slug } = await localUpdateSection(sectionId, {
        label: baseParsed.data.label,
        is_visible: baseParsed.data.is_visible,
        content: contentValidation.data,
        layout_options: layoutParsed,
        scroll_theme: scrollThemeParsed,
      });
      invalidateCmsServerAction({ slug, allPages: true });
      return { ok: true, section: updated };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not save section." };
    }
  }

  const { supabase, user } = session;
  await supabase.from("section_versions").insert({
    page_id: current.page_id,
    section_id: current.id,
    section_key: current.section_key,
    section_type: current.section_type,
    snapshot: current,
    action: "save",
    created_by: user.id,
  });

  const { data: updated, error } = await supabase
    .from("page_sections")
    .update({
      label: baseParsed.data.label,
      is_visible: baseParsed.data.is_visible,
      content: contentValidation.data,
      layout_options: layoutParsed,
      scroll_theme: scrollThemeParsed,
    })
    .eq("id", sectionId)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  const { data: page } = await supabase.from("pages").select("slug").eq("id", current.page_id).maybeSingle();
  invalidateCmsServerAction({ slug: page?.slug, allPages: true });
  return { ok: true, section: updated };
}

export async function toggleSectionVisibilityAction(sectionId, isVisible) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      const { section, slug } = await localToggleSectionVisibility(sectionId, isVisible);
      invalidateCmsServerAction({ slug, allPages: true });
      return { ok: true, section };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not update visibility." };
    }
  }

  const { supabase } = session;
  const { data: updated, error } = await supabase
    .from("page_sections")
    .update({ is_visible: Boolean(isVisible) })
    .eq("id", sectionId)
    .select("*")
    .single();

  if (error) return { ok: false, error: error.message };

  const { data: page } = await supabase.from("pages").select("slug").eq("id", updated.page_id).maybeSingle();
  invalidateCmsServerAction({ slug: page?.slug, allPages: true });
  return { ok: true, section: updated };
}

export async function reorderSectionsAction(pageId, orderedIds) {
  const session = await requireAdmin();
  if (!Array.isArray(orderedIds) || orderedIds.length === 0) {
    return { ok: false, error: "Invalid section order." };
  }

  if (session.mode === "local") {
    try {
      const { slug } = await localReorderSections(pageId, orderedIds);
      invalidateCmsServerAction({ slug, allPages: true });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not reorder sections." };
    }
  }

  const { supabase } = session;
  // All rows at once (no unique rule on the order, so the updates cannot clash)
  const results = await Promise.all(
    orderedIds.map((id, i) =>
      supabase.from("page_sections").update({ display_order: i }).eq("id", id).eq("page_id", pageId)
    )
  );
  const failed = results.find((r) => r.error);
  if (failed) return { ok: false, error: failed.error.message };

  const { data: page } = await supabase.from("pages").select("slug").eq("id", pageId).maybeSingle();
  invalidateCmsServerAction({ slug: page?.slug, allPages: true });
  return { ok: true };
}

export async function deleteSectionAction(sectionId) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      const { slug } = await localDeleteSection(sectionId);
      invalidateCmsServerAction({ slug, allPages: true });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not delete section." };
    }
  }

  const { supabase, user } = session;
  const { data: current } = await supabase.from("page_sections").select("*").eq("id", sectionId).maybeSingle();
  if (!current) return { ok: false, error: "Section not found." };

  await supabase.from("section_versions").insert({
    page_id: current.page_id,
    section_id: current.id,
    section_key: current.section_key,
    section_type: current.section_type,
    snapshot: current,
    action: "delete",
    created_by: user.id,
  });

  const { error } = await supabase.from("page_sections").delete().eq("id", sectionId);
  if (error) return { ok: false, error: error.message };

  const { data: page } = await supabase.from("pages").select("slug").eq("id", current.page_id).maybeSingle();
  invalidateCmsServerAction({ slug: page?.slug, allPages: true });
  return { ok: true };
}

export async function restoreSectionVersionAction(versionId) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      const { section, slug } = await localRestoreSectionVersion(versionId);
      invalidateCmsServerAction({ slug, allPages: true });
      return { ok: true, section };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not restore section version." };
    }
  }

  const { supabase, user } = session;
  const { data: version } = await supabase
    .from("section_versions")
    .select("*")
    .eq("id", versionId)
    .maybeSingle();
  if (!version || !version.snapshot) return { ok: false, error: "Version snapshot not found." };

  const snap = version.snapshot;
  const { data: existing } = await supabase
    .from("page_sections")
    .select("id")
    .eq("page_id", version.page_id)
    .eq("section_key", snap.section_key)
    .maybeSingle();

  let restored;
  if (existing) {
    const { data, error } = await supabase
      .from("page_sections")
      .update({
        label: snap.label,
        is_visible: snap.is_visible,
        content: snap.content,
        layout_options: snap.layout_options,
        scroll_theme: snap.scroll_theme,
      })
      .eq("id", existing.id)
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    restored = data;
  } else {
    const { data, error } = await supabase
      .from("page_sections")
      .insert({
        page_id: version.page_id,
        section_key: snap.section_key,
        section_type: snap.section_type,
        label: snap.label,
        display_order: snap.display_order ?? 0,
        is_visible: snap.is_visible ?? true,
        content: snap.content,
        layout_options: snap.layout_options,
        scroll_theme: snap.scroll_theme,
      })
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message };
    restored = data;
  }

  await supabase.from("section_versions").insert({
    page_id: version.page_id,
    section_id: restored.id,
    section_key: restored.section_key,
    section_type: restored.section_type,
    snapshot: restored,
    action: "restore",
    created_by: user.id,
  });

  const { data: page } = await supabase.from("pages").select("slug").eq("id", version.page_id).maybeSingle();
  invalidateCmsServerAction({ slug: page?.slug, allPages: true });
  return { ok: true, section: restored };
}

export async function updateSiteSettingsAction(payload) {
  const session = await requireAdmin();
  const parsed = SiteSettingsSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid site settings." };
  }

  if (session.mode === "local") {
    const settings = await localUpdateSiteSettings(parsed.data);
    invalidateCmsServerAction({ site: true, allPages: true });
    return { ok: true, settings };
  }

  let { data, error } = await session.supabase
    .from("site_settings")
    .upsert({ id: 1, ...parsed.data }, { onConflict: "id" })
    .select("*")
    .single();
  if (error && /lead_capture/i.test(error.message || "")) {
    const { lead_capture: _unused, ...withoutLeadCapture } = parsed.data;
    const retry = await session.supabase
      .from("site_settings")
      .upsert({ id: 1, ...withoutLeadCapture }, { onConflict: "id" })
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }
  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ site: true, allPages: true });
  return { ok: true, settings: data };
}

export async function updateThemeConfigAction(payload) {
  const session = await requireAdmin();
  const parsed = ThemeConfigSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid theme tokens." };
  }

  const nextCubeConfig = parsed.data.cube_config || DEFAULT_CUBE_CONFIG;

  if (session.mode === "local") {
    const theme = await localUpdateThemeConfig({
      active_mode: parsed.data.active_mode,
      light_tokens: parsed.data.light_tokens,
      dark_tokens: parsed.data.dark_tokens,
      die_face_colors: parsed.data.die_face_colors,
      cube_config: nextCubeConfig,
    });
    invalidateCmsServerAction({ theme: true, allPages: true });
    return { ok: true, theme };
  }

  let { data, error } = await session.supabase
    .from("theme_config")
    .update({
      active_mode: parsed.data.active_mode,
      light_tokens: parsed.data.light_tokens,
      dark_tokens: parsed.data.dark_tokens,
      die_face_colors: parsed.data.die_face_colors,
      cube_config: nextCubeConfig,
    })
    .eq("id", 1)
    .select("*")
    .single();

  if (error && /cube_config/i.test(error.message || "")) {
    const fallbackRes = await session.supabase
      .from("theme_config")
      .update({
        active_mode: parsed.data.active_mode,
        light_tokens: parsed.data.light_tokens,
        dark_tokens: parsed.data.dark_tokens,
        die_face_colors: parsed.data.die_face_colors,
      })
      .eq("id", 1)
      .select("*")
      .single();
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ theme: true, allPages: true });
  return { ok: true, theme: data };
}

export async function resetThemeConfigAction() {
  const session = await requireAdmin();

  if (session.mode === "local") {
    const theme = await localResetThemeConfig();
    invalidateCmsServerAction({ theme: true, allPages: true });
    return { ok: true, theme };
  }

  const { supabase } = session;
  const { data: row } = await supabase.from("theme_config").select("*").eq("id", 1).maybeSingle();

  let { data, error } = await supabase
    .from("theme_config")
    .upsert(
      {
        id: 1,
        active_mode: "auto-chapter",
        light_tokens: row?.default_light_tokens || DEFAULT_LIGHT_TOKENS,
        dark_tokens: row?.default_dark_tokens || DEFAULT_DARK_TOKENS,
        die_face_colors: row?.default_die_face_colors || DEFAULT_DIE_FACE_COLORS,
        cube_config: row?.default_cube_config || DEFAULT_CUBE_CONFIG,
        default_light_tokens: row?.default_light_tokens || DEFAULT_LIGHT_TOKENS,
        default_dark_tokens: row?.default_dark_tokens || DEFAULT_DARK_TOKENS,
        default_die_face_colors: row?.default_die_face_colors || DEFAULT_DIE_FACE_COLORS,
        default_cube_config: row?.default_cube_config || DEFAULT_CUBE_CONFIG,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (error && /cube_config/i.test(error.message || "")) {
    const fallbackRes = await supabase
      .from("theme_config")
      .upsert(
        {
          id: 1,
          active_mode: "auto-chapter",
          light_tokens: row?.default_light_tokens || DEFAULT_LIGHT_TOKENS,
          dark_tokens: row?.default_dark_tokens || DEFAULT_DARK_TOKENS,
          die_face_colors: row?.default_die_face_colors || DEFAULT_DIE_FACE_COLORS,
          default_light_tokens: row?.default_light_tokens || DEFAULT_LIGHT_TOKENS,
          default_dark_tokens: row?.default_dark_tokens || DEFAULT_DARK_TOKENS,
          default_die_face_colors: row?.default_die_face_colors || DEFAULT_DIE_FACE_COLORS,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ theme: true, allPages: true });
  return { ok: true, theme: data };
}

// Whole pixels, or null when unknown
function pixelSize(value) {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 && n <= 100000 ? n : null;
}

// Upload through the website. The admin screens use this in local mode;
// with Supabase they send the file straight to Storage and then call
// registerMediaAssetAction (see src/lib/cms/mediaUpload.js).
export async function uploadMediaAssetAction(formData) {
  const session = await requireAdmin();
  const file = formData.get("file");
  const altText = String(formData.get("alt_text") || "").trim();
  const caption = String(formData.get("caption") || "").trim();
  const width = pixelSize(formData.get("width"));
  const height = pixelSize(formData.get("height"));

  if (!(file instanceof File)) {
    return { ok: false, error: "Choose an image or video file first." };
  }
  const problem = checkMediaFile(file);
  if (problem) return { ok: false, error: problem };
  if (altText.length < 2) {
    return { ok: false, error: "Alt text is required (at least 2 characters)." };
  }

  if (session.mode === "local") {
    try {
      const asset = await localSaveUploadedMedia({ file, altText, caption, width, height });
      return { ok: true, asset };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not save uploaded file." };
    }
  }

  const { supabase, user } = session;
  const storagePath = `uploads/${Date.now()}-${safeFileName(file.name)}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error: uploadErr } = await supabase.storage
    .from("cms-media")
    .upload(storagePath, buffer, { contentType: file.type, upsert: false, cacheControl: "31536000" });

  if (uploadErr) {
    return { ok: false, error: uploadErr.message };
  }

  const result = await saveMediaRecord(supabase, user, {
    storagePath,
    filename: file.name,
    mime: file.type,
    sizeBytes: file.size,
    width,
    height,
    altText,
    caption,
  });
  if (!result.ok) {
    await supabase.storage.from("cms-media").remove([storagePath]);
  }
  return result;
}

// Adds a file that the browser has already put in Supabase Storage to the
// media library (keeps big files off the website's own request limit)
export async function registerMediaAssetAction(input) {
  const session = await requireAdmin();
  if (session.mode === "local") {
    return { ok: false, error: "Local mode uploads go through uploadMediaAssetAction." };
  }

  const storagePath = String(input?.storage_path || "");
  if (!UPLOAD_PATH_PATTERN.test(storagePath)) {
    return { ok: false, error: "That upload could not be found." };
  }
  const { supabase, user } = session;

  // Trust what Storage says about the file, not what the browser sent
  const fileName = storagePath.slice("uploads/".length);
  const { data: listed, error: listErr } = await supabase.storage
    .from("cms-media")
    .list("uploads", { search: fileName, limit: 10 });
  if (listErr) return { ok: false, error: listErr.message };
  const stored = (listed || []).find((item) => item.name === fileName);
  if (!stored) return { ok: false, error: "That upload could not be found. Try uploading it again." };

  const mime = String(stored.metadata?.mimetype || input?.mime_type || "");
  const sizeBytes = Number(stored.metadata?.size ?? input?.size_bytes ?? 0);
  const kind = MEDIA_TYPES[mime];
  if (!kind) return { ok: false, error: "Only JPG, PNG, WebP, AVIF, GIF, MP4 and WebM files can be used." };

  return saveMediaRecord(supabase, user, {
    storagePath,
    filename: String(input?.filename || fileName),
    mime,
    sizeBytes,
    width: pixelSize(input?.width),
    height: pixelSize(input?.height),
    altText: String(input?.alt_text || "").trim(),
    caption: String(input?.caption || "").trim(),
  });
}

async function saveMediaRecord(supabase, user, file) {
  const { data: urlData } = supabase.storage.from("cms-media").getPublicUrl(file.storagePath);
  const kind = MEDIA_TYPES[file.mime];

  const validated = MediaAssetCreateSchema.safeParse({
    storage_path: file.storagePath,
    public_url: urlData?.publicUrl || "",
    filename: file.filename.slice(0, 200) || "file",
    mime_type: file.mime,
    media_kind: kind,
    width: kind === "image" ? file.width : null,
    height: kind === "image" ? file.height : null,
    size_bytes: Number.isFinite(file.sizeBytes) ? Math.max(0, Math.round(file.sizeBytes)) : null,
    alt_text: file.altText,
    caption: file.caption,
  });
  if (!validated.success) {
    return { ok: false, error: validated.error.issues[0]?.message || "Invalid media details." };
  }

  const { data: asset, error: dbErr } = await supabase
    .from("media_assets")
    .insert({ ...validated.data, created_by: user.id })
    .select("*")
    .single();

  if (dbErr) return { ok: false, error: dbErr.message };
  return { ok: true, asset };
}

export async function updateMediaAltAction(assetId, altText, caption = "") {
  const session = await requireAdmin();
  const cleanAlt = String(altText || "").trim();
  const cleanCaption = String(caption || "").trim();
  if (cleanAlt.length < 2) {
    return { ok: false, error: "Alt text must be at least 2 characters." };
  }
  if (cleanAlt.length > 300 || cleanCaption.length > 300) {
    return { ok: false, error: "Keep alt text and caption under 300 characters each." };
  }

  if (session.mode === "local") {
    try {
      const asset = await localUpdateMediaAlt(assetId, cleanAlt, cleanCaption);
      return { ok: true, asset };
    } catch (err) {
      return { ok: false, error: err?.message || "Asset not found." };
    }
  }

  const { data, error } = await session.supabase
    .from("media_assets")
    .update({ alt_text: cleanAlt, caption: cleanCaption })
    .eq("id", assetId)
    .select("*")
    .single();
  if (error) return { ok: false, error: error.message };
  return { ok: true, asset: data };
}

export async function deleteMediaAssetAction(assetId) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      await localDeleteMediaAsset(assetId);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not delete asset." };
    }
  }

  const { supabase } = session;
  const { data: asset } = await supabase
    .from("media_assets")
    .select("*")
    .eq("id", assetId)
    .maybeSingle();
  if (!asset) return { ok: false, error: "Asset not found." };

  if (asset.storage_path?.startsWith("uploads/")) {
    await supabase.storage.from("cms-media").remove([asset.storage_path]);
  }

  const { error } = await supabase.from("media_assets").delete().eq("id", assetId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function createRedirectAction(payload) {
  const session = await requireAdmin();
  const parsed = RedirectInputSchema.safeParse({
    ...payload,
    status_code: Number(payload.status_code || 301),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid redirect." };
  }

  if (session.mode === "local") {
    try {
      const created = await localCreateRedirect(parsed.data);
      invalidateCmsServerAction({ redirects: true });
      return { ok: true, redirect: created };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not add redirect." };
    }
  }

  const { data, error } = await session.supabase
    .from("seo_redirects")
    .insert(parsed.data)
    .select("*")
    .single();
  if (error) {
    return {
      ok: false,
      error:
        error.code === "23505"
          ? `There is already a redirect from ${parsed.data.source_path}. Delete that one first.`
          : error.message,
    };
  }

  invalidateCmsServerAction({ redirects: true });
  return { ok: true, redirect: data };
}

export async function toggleRedirectAction(id, isActive) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      const updated = await localToggleRedirect(id, isActive);
      invalidateCmsServerAction({ redirects: true });
      return { ok: true, redirect: updated };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not toggle redirect." };
    }
  }

  const { data, error } = await session.supabase
    .from("seo_redirects")
    .update({ is_active: Boolean(isActive) })
    .eq("id", id)
    .select("*")
    .single();
  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ redirects: true });
  return { ok: true, redirect: data };
}

export async function deleteRedirectAction(id) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      await localDeleteRedirect(id);
    } catch (err) {
      return { ok: false, error: err?.message || "Could not delete redirect." };
    }
    invalidateCmsServerAction({ redirects: true });
    return { ok: true };
  }

  const { error } = await session.supabase.from("seo_redirects").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  invalidateCmsServerAction({ redirects: true });
  return { ok: true };
}

export async function updateEnquiryAction(id, payload) {
  const session = await requireAdmin();
  const parsed = EnquiryUpdateSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid enquiry update." };
  }

  if (session.mode === "local") {
    try {
      const updated = await localUpdateEnquiry(id, parsed.data);
      return { ok: true, enquiry: updated };
    } catch (err) {
      return { ok: false, error: err?.message || "Enquiry not found." };
    }
  }

  const { data: existing } = await session.supabase
    .from("enquiries")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  const patch = { ...parsed.data };
  if (existing && "activity_log" in existing) {
    const events = buildEnquiryTimelineMessages(existing, patch);
    if (events.length > 0) {
      const nowIso = new Date().toISOString();
      const base = Array.isArray(existing.activity_log) ? existing.activity_log : [];
      patch.activity_log = [...base, ...events.map((text) => ({ at: nowIso, text }))].slice(-30);
    }
  }

  let { data, error } = await session.supabase
    .from("enquiries")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();

  // Fallback gracefully if migration 004_crm_polish.sql has not yet been applied
  if (error && /column .* does not exist/i.test(error.message || "")) {
    const basePatch = {};
    if (parsed.data.status !== undefined) basePatch.status = parsed.data.status;
    if (parsed.data.admin_notes !== undefined) basePatch.admin_notes = parsed.data.admin_notes;
    if (Object.keys(basePatch).length === 0) {
      return {
        ok: false,
        error:
          "Your Supabase tables are missing the newer enquiry columns. Run supabase/setup.sql again in the Supabase SQL Editor (it is safe to run twice), then try again.",
      };
    }
    const retry = await session.supabase
      .from("enquiries")
      .update(basePatch)
      .eq("id", id)
      .select("*")
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) return { ok: false, error: error.message };
  return { ok: true, enquiry: data };
}

export async function createManualEnquiryAction(payload) {
  const session = await requireAdmin();
  const parsed = ManualEnquirySchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message || "Invalid lead details." };
  }

  const { name, contact, brief, services, priority, estimated_value, follow_up_date } = parsed.data;
  const email = findEmail(contact) || "";
  const phone = hasPhone(contact) ? contact : "";

  if (session.mode === "local") {
    try {
      const record = await localSaveEnquiry({
        source: "manual",
        name,
        contact,
        email,
        phone,
        services,
        brief,
        priority,
        estimated_value,
        follow_up_date,
        page_path: "/admin/enquiries",
      });
      return { ok: true, enquiry: record };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not save the lead." };
    }
  }

  const nowIso = new Date().toISOString();
  const row = {
    source: "manual",
    status: "new",
    name,
    contact,
    email,
    phone,
    services,
    brief,
    priority,
    estimated_value,
    follow_up_date,
    activity_log: [{ at: nowIso, text: "Logged manually in CRM" }],
    page_path: "/admin/enquiries",
    admin_notes: "",
  };

  let { data, error } = await session.supabase.from("enquiries").insert(row).select("*").single();
  if (error && /column .* does not exist|enquiries_source_check/i.test(error.message || "")) {
    return {
      ok: false,
      error:
        "Your Supabase tables are missing the newer enquiry columns. Run supabase/setup.sql again in the Supabase SQL Editor (it is safe to run twice), then try again.",
    };
  }
  if (error) return { ok: false, error: error.message };
  return { ok: true, enquiry: data };
}

export async function bulkUpdateEnquiryStatusAction(ids, status) {
  const session = await requireAdmin();
  const statusParsed = EnquiryStatusEnum.safeParse(status);
  if (!statusParsed.success) {
    return { ok: false, error: "Invalid status value." };
  }
  const cleanIds = Array.isArray(ids)
    ? [...new Set(ids.filter((v) => typeof v === "string" && v.trim().length > 0))].slice(0, 200)
    : [];
  if (cleanIds.length === 0) {
    return { ok: false, error: "Select at least one enquiry to update." };
  }

  if (session.mode === "local") {
    try {
      const updated = await localBulkUpdateEnquiryStatus(cleanIds, statusParsed.data);
      return { ok: true, updated };
    } catch (err) {
      return { ok: false, error: err?.message || "Could not update the enquiries." };
    }
  }

  // Each enquiry keeps its own timeline entry, as in local mode
  const { data: rows, error: readError } = await session.supabase
    .from("enquiries")
    .select("id, status, activity_log")
    .in("id", cleanIds);
  if (readError) return { ok: false, error: readError.message };

  const nowIso = new Date().toISOString();
  const results = await Promise.all(
    (rows || []).map((row) => {
      const patch = { status: statusParsed.data };
      if (row.status !== statusParsed.data) {
        const base = Array.isArray(row.activity_log) ? row.activity_log : [];
        patch.activity_log = [
          ...base,
          { at: nowIso, text: stageChangeMessage(row.status, statusParsed.data, true) },
        ].slice(-30);
      }
      return session.supabase.from("enquiries").update(patch).eq("id", row.id).select("*").single();
    })
  );
  const failed = results.find((r) => r.error);
  if (failed) return { ok: false, error: failed.error.message };
  return { ok: true, updated: results.map((r) => r.data).filter(Boolean) };
}

export async function deleteEnquiryAction(id) {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      await localDeleteEnquiry(id);
    } catch (err) {
      return { ok: false, error: err?.message || "Could not delete the enquiry." };
    }
    return { ok: true };
  }

  const { error } = await session.supabase.from("enquiries").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function clearAnalyticsAction() {
  const session = await requireAdmin();

  if (session.mode === "local") {
    try {
      await localClearVisitorEvents();
    } catch (err) {
      return { ok: false, error: err?.message || "Could not clear the statistics." };
    }
    return { ok: true };
  }

  const { error } = await session.supabase.from("visitor_events").delete().neq("session_id", "");
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
