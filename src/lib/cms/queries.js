import { cacheLife, cacheTag } from "next/cache";
import {
  DEFAULT_SITE_SETTINGS,
  DEFAULT_THEME_CONFIG,
  buildDefaultSeedPages,
} from "@/lib/cms/defaults";
import { createPublicSupabaseClient } from "@/lib/supabase/public";
import { requireAdmin } from "@/lib/cms/auth";
import { modernizeCopy } from "@/lib/cms/legacyCopy";
import { readLocalCmsData } from "@/lib/cms/localStore";
import {
  localCountNewEnquiries,
  localListEnquiries,
  localListVisitorEvents,
  summarizeAnalytics,
} from "@/lib/cms/leadsStore";

export const CMS_TAGS = {
  site: "cms:site",
  theme: "cms:theme",
  pages: "cms:pages",
  redirects: "cms:redirects",
  page: (slug) => `cms:page:${slug}`,
};

function mergeSiteSettings(row) {
  if (!row) return DEFAULT_SITE_SETTINGS;
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...row,
    locations: Array.isArray(row.locations) ? row.locations : DEFAULT_SITE_SETTINGS.locations,
    social_links: { ...DEFAULT_SITE_SETTINGS.social_links, ...(row.social_links || {}) },
    other_profiles: Array.isArray(row.other_profiles) ? row.other_profiles : DEFAULT_SITE_SETTINGS.other_profiles,
    nav_links: Array.isArray(row.nav_links) ? row.nav_links : DEFAULT_SITE_SETTINGS.nav_links,
    header_config: {
      ...DEFAULT_SITE_SETTINGS.header_config,
      ...(row.header_config || {}),
      announcement: {
        ...DEFAULT_SITE_SETTINGS.header_config.announcement,
        ...(row.header_config?.announcement || {}),
      },
    },
    footer_config: { ...DEFAULT_SITE_SETTINGS.footer_config, ...(row.footer_config || {}) },
    enquiry_config: { ...DEFAULT_SITE_SETTINGS.enquiry_config, ...(row.enquiry_config || {}) },
    lead_capture: { ...DEFAULT_SITE_SETTINGS.lead_capture, ...(row.lead_capture || {}) },
  };
}

function mergeCubeConfig(raw) {
  const def = DEFAULT_THEME_CONFIG.cube_config;
  if (!raw || typeof raw !== "object") return def;
  return {
    bigCube: { ...def.bigCube, ...(raw.bigCube || {}) },
    smallCubes: {
      ...def.smallCubes,
      ...(raw.smallCubes || {}),
      palette:
        Array.isArray(raw.smallCubes?.palette) && raw.smallCubes.palette.length > 0
          ? raw.smallCubes.palette.map((slot, i) => ({
              ...(def.smallCubes.palette[i % def.smallCubes.palette.length] || def.smallCubes.palette[0]),
              ...(slot || {}),
            }))
          : def.smallCubes.palette,
    },
    performance: { ...def.performance, ...(raw.performance || {}) },
    layout: { ...(def.layout || {}), ...(raw.layout || {}) },
    phone: { ...(def.phone || {}), ...(raw.phone || {}) },
  };
}

function mergeThemeConfig(row) {
  if (!row) return DEFAULT_THEME_CONFIG;
  return {
    ...DEFAULT_THEME_CONFIG,
    ...row,
    light_tokens: { ...DEFAULT_THEME_CONFIG.light_tokens, ...(row.light_tokens || {}) },
    dark_tokens: { ...DEFAULT_THEME_CONFIG.dark_tokens, ...(row.dark_tokens || {}) },
    default_light_tokens: {
      ...DEFAULT_THEME_CONFIG.default_light_tokens,
      ...(row.default_light_tokens || {}),
    },
    default_dark_tokens: {
      ...DEFAULT_THEME_CONFIG.default_dark_tokens,
      ...(row.default_dark_tokens || {}),
    },
    die_face_colors:
      Array.isArray(row.die_face_colors) && row.die_face_colors.length === 6
        ? row.die_face_colors
        : DEFAULT_THEME_CONFIG.die_face_colors,
    default_die_face_colors:
      Array.isArray(row.default_die_face_colors) && row.default_die_face_colors.length === 6
        ? row.default_die_face_colors
        : DEFAULT_THEME_CONFIG.default_die_face_colors,
    cube_config: mergeCubeConfig(row.cube_config),
    default_cube_config: mergeCubeConfig(row.default_cube_config),
  };
}

export function normalizeSlug(raw) {
  if (!raw || raw === "/") return "/";
  const trimmed = String(raw).trim();
  const withLeading = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withLeading.length > 1 ? withLeading.replace(/\/+$/, "") : "/";
}

export async function getSiteSettings() {
  "use cache";
  cacheLife("days");
  cacheTag(CMS_TAGS.site);

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    try {
      const local = await readLocalCmsData();
      return mergeSiteSettings(local.site_settings);
    } catch {
      return DEFAULT_SITE_SETTINGS;
    }
  }

  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (error || !data) return DEFAULT_SITE_SETTINGS;
    return mergeSiteSettings(data);
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function getThemeConfig() {
  "use cache";
  cacheLife("days");
  cacheTag(CMS_TAGS.theme);

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    try {
      const local = await readLocalCmsData();
      return mergeThemeConfig(local.theme_config);
    } catch {
      return DEFAULT_THEME_CONFIG;
    }
  }

  try {
    const { data, error } = await supabase
      .from("theme_config")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (error || !data) return DEFAULT_THEME_CONFIG;
    return mergeThemeConfig(data);
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

export async function getAllPublishedPages() {
  "use cache";
  cacheLife("days");
  cacheTag(CMS_TAGS.pages);

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    try {
      const local = await readLocalCmsData();
      return modernizeCopy(
        (local.pages || [])
          .filter((p) => p.status === "published")
          .sort((a, b) => (a.display_order || 0) - (b.display_order || 0))
      );
    } catch {
      return buildDefaultSeedPages();
    }
  }

  try {
    const { data, error } = await supabase
      .from("pages")
      .select("*")
      .eq("status", "published")
      .order("display_order", { ascending: true });
    if (error || !data || data.length === 0) return buildDefaultSeedPages();
    return modernizeCopy(data);
  } catch {
    return buildDefaultSeedPages();
  }
}

export async function getPublishedPagesByType(pageType) {
  "use cache";
  cacheLife("days");
  cacheTag(CMS_TAGS.pages);

  const all = await getAllPublishedPages();
  return all.filter((page) => page.page_type === pageType);
}

export async function getPublishedPageBySlug(rawSlug) {
  "use cache";
  const slug = normalizeSlug(rawSlug);
  cacheLife("days");
  cacheTag(CMS_TAGS.pages, CMS_TAGS.page(slug));

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    try {
      const local = await readLocalCmsData();
      const page = (local.pages || []).find((p) => p.slug === slug && p.status === "published");
      if (!page) return null;
      const sections = (local.page_sections || [])
        .filter((s) => s.page_id === page.id && s.is_visible)
        .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
      return modernizeCopy({ ...page, sections });
    } catch {
      const fallback = buildDefaultSeedPages().find((p) => p.slug === slug);
      return fallback || null;
    }
  }

  try {
    const { data: page, error } = await supabase
      .from("pages")
      .select("*")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();

    if (error) {
      const fallback = buildDefaultSeedPages().find((p) => p.slug === slug);
      return fallback || null;
    }
    if (!page) {
      // Connected but still empty (content not copied in yet, see SETUP.md):
      // show the built-in page instead of "not found"
      const { count } = await supabase.from("pages").select("id", { count: "exact", head: true });
      if (!count) return buildDefaultSeedPages().find((p) => p.slug === slug) || null;
      return null;
    }

    const { data: sections, error: secError } = await supabase
      .from("page_sections")
      .select("*")
      .eq("page_id", page.id)
      .eq("is_visible", true)
      .order("display_order", { ascending: true });

    if (secError) {
      const fallback = buildDefaultSeedPages().find((p) => p.slug === slug);
      return fallback || { ...page, sections: [] };
    }

    return modernizeCopy({
      ...page,
      sections: sections || [],
    });
  } catch {
    const fallback = buildDefaultSeedPages().find((p) => p.slug === slug);
    return fallback || null;
  }
}

export async function getActiveRedirects() {
  "use cache";
  cacheLife("days");
  cacheTag(CMS_TAGS.redirects);

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    try {
      const local = await readLocalCmsData();
      return (local.seo_redirects || []).filter((r) => r.is_active);
    } catch {
      return [];
    }
  }

  try {
    const { data, error } = await supabase
      .from("seo_redirects")
      .select("*")
      .eq("is_active", true);
    if (error || !data) return [];
    return data;
  } catch {
    return [];
  }
}

// Preview loader (bypasses cache & checks draft pages only for authenticated admins)
export async function getPageForPreview(rawSlug) {
  const slug = normalizeSlug(rawSlug);
  const session = await requireAdmin();
  if (session.mode === "local") {
    const local = await readLocalCmsData();
    const page = (local.pages || []).find((p) => p.slug === slug);
    if (!page) return null;
    const sections = (local.page_sections || [])
      .filter((s) => s.page_id === page.id && s.is_visible)
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    return modernizeCopy({ ...page, sections });
  }

  const { supabase } = session;
  const { data: page, error } = await supabase
    .from("pages")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (error || !page) return null;

  const { data: sections } = await supabase
    .from("page_sections")
    .select("*")
    .eq("page_id", page.id)
    .eq("is_visible", true)
    .order("display_order", { ascending: true });

  return modernizeCopy({ ...page, sections: sections || [] });
}

// Admin data queries (always uncached and authenticated via RLS + requireAdmin)
export async function getAdminAllPages() {
  const session = await requireAdmin();
  if (session.mode === "local") {
    const local = await readLocalCmsData();
    return [...(local.pages || [])].sort(
      (a, b) =>
        (a.display_order || 0) - (b.display_order || 0) ||
        String(a.created_at || "").localeCompare(String(b.created_at || ""))
    );
  }

  const { supabase } = session;
  const { data, error } = await supabase
    .from("pages")
    .select("id, slug, title, page_type, status, is_system, display_order, seo, entity_meta, die_config, updated_at, published_at")
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getAdminPageWithSections(pageId) {
  const session = await requireAdmin();
  if (session.mode === "local") {
    const local = await readLocalCmsData();
    const page = (local.pages || []).find((p) => p.id === pageId);
    if (!page) return null;
    const sections = (local.page_sections || [])
      .filter((s) => s.page_id === pageId)
      .sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    const versions = (local.section_versions || [])
      .filter((v) => v.page_id === pageId)
      .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))
      .slice(0, 30);
    return {
      ...modernizeCopy({ ...page, sections }),
      versions,
    };
  }

  const { supabase } = session;
  const { data: page, error } = await supabase
    .from("pages")
    .select("*")
    .eq("id", pageId)
    .maybeSingle();
  if (error || !page) return null;

  const { data: sections, error: secError } = await supabase
    .from("page_sections")
    .select("*")
    .eq("page_id", pageId)
    .order("display_order", { ascending: true });
  if (secError) throw new Error(secError.message);

  const { data: versions } = await supabase
    .from("section_versions")
    .select("id, section_id, section_key, section_type, action, snapshot, created_at")
    .eq("page_id", pageId)
    .order("created_at", { ascending: false })
    .limit(30);

  return {
    ...modernizeCopy({ ...page, sections: sections || [] }),
    versions: versions || [],
  };
}

export async function getAdminMediaAssets() {
  const session = await requireAdmin();
  if (session.mode === "local") {
    const local = await readLocalCmsData();
    return [...(local.media_assets || [])].sort((a, b) =>
      String(b.created_at || "").localeCompare(String(a.created_at || ""))
    );
  }

  const { supabase } = session;
  const { data, error } = await supabase
    .from("media_assets")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getAdminRedirects() {
  const session = await requireAdmin();
  if (session.mode === "local") {
    const local = await readLocalCmsData();
    return [...(local.seo_redirects || [])].sort((a, b) =>
      String(b.created_at || "").localeCompare(String(a.created_at || ""))
    );
  }

  const { supabase } = session;
  const { data, error } = await supabase
    .from("seo_redirects")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return data || [];
}

export async function getAdminEnquiries() {
  const session = await requireAdmin();
  if (session.mode === "local") {
    return localListEnquiries();
  }

  const { data, error } = await session.supabase
    .from("enquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) {
    if (/does not exist|relation/i.test(error.message || "")) return [];
    throw new Error(error.message);
  }
  return data || [];
}

export async function getAdminNewEnquiryCount() {
  try {
    const session = await requireAdmin();
    if (session.mode === "local") {
      return localCountNewEnquiries();
    }
    const { count, error } = await session.supabase
      .from("enquiries")
      .select("id", { count: "exact", head: true })
      .eq("status", "new");
    if (error) return 0;
    return Number(count || 0);
  } catch {
    return 0;
  }
}

export async function getAdminAnalytics() {
  const session = await requireAdmin();
  if (session.mode === "local") {
    const [events, enquiries] = await Promise.all([localListVisitorEvents(), localListEnquiries()]);
    return summarizeAnalytics({ events, enquiries });
  }

  const [{ data: events }, { data: enquiries }] = await Promise.all([
    session.supabase
      .from("visitor_events")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(4000),
    session.supabase
      .from("enquiries")
      .select("id, created_at, source, status")
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);

  return summarizeAnalytics({
    events: Array.isArray(events) ? events : [],
    enquiries: Array.isArray(enquiries) ? enquiries : [],
  });
}
