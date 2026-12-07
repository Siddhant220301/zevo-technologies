// Copies the website's content into your Supabase project and creates your
// admin login. Run it once, after supabase/setup.sql:
//
//   npm run seed                 your local edits (.cms-data/cms.json) if you
//                                have any, otherwise the built-in content
//   npm run seed -- --defaults   the built-in content, even with local edits
//   npm run seed -- --force      also when Supabase already has pages
//                                (pages with the same address are replaced)
//
// Needs in .env.local: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY, and
// for the admin login ADMIN_EMAIL and ADMIN_PASSWORD.
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  DEFAULT_MEDIA_ASSETS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_THEME_CONFIG,
  buildDefaultSeedPages,
} from "../src/lib/cms/defaults.js";

const args = new Set(process.argv.slice(2));
const env = (...names) => names.map((n) => (process.env[n] || "").trim()).find(Boolean) || "";

const url = env("NEXT_PUBLIC_SUPABASE_URL");
const secretKey = env("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY");
const adminEmail = env("ADMIN_EMAIL");
const adminPassword = env("ADMIN_PASSWORD");

const fail = (message) => {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
};

if (!url || !secretKey) {
  fail("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY must be set in .env.local (see .env.example).");
}
if (secretKey.startsWith("sb_publishable_")) {
  fail("SUPABASE_SECRET_KEY holds the publishable key. Use the secret key (it starts with sb_secret_).");
}

const supabase = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

// Only these columns exist in the database (supabase/setup.sql)
const COLUMNS = {
  site_settings: ["id", "brand_name", "site_url", "email", "whatsapp", "default_meta_title", "meta_title_template", "default_meta_description", "google_verification", "locations", "social_links", "other_profiles", "nav_links", "header_config", "footer_config", "enquiry_config", "lead_capture"],
  theme_config: ["id", "active_mode", "light_tokens", "dark_tokens", "die_face_colors", "default_light_tokens", "default_dark_tokens", "default_die_face_colors", "cube_config", "default_cube_config"],
  media_assets: ["storage_path", "public_url", "filename", "mime_type", "media_kind", "width", "height", "size_bytes", "alt_text", "caption"],
  pages: ["slug", "title", "page_type", "status", "is_system", "display_order", "die_config", "entity_meta", "seo", "published_at"],
  page_sections: ["section_key", "section_type", "label", "display_order", "is_visible", "content", "layout_options", "scroll_theme"],
  seo_redirects: ["source_path", "destination_path", "status_code", "is_active"],
};
const pick = (row, table) =>
  Object.fromEntries(COLUMNS[table].filter((key) => row[key] !== undefined).map((key) => [key, row[key]]));

// The content to copy: local edits, or the built-in content
function loadContent() {
  const localFile = path.join(process.cwd(), process.env.CMS_DATA_DIR || ".cms-data", "cms.json");
  if (!args.has("--defaults") && fs.existsSync(localFile)) {
    const local = JSON.parse(fs.readFileSync(localFile, "utf8"));
    const sectionsByPage = new Map();
    for (const section of local.page_sections || []) {
      if (!sectionsByPage.has(section.page_id)) sectionsByPage.set(section.page_id, []);
      sectionsByPage.get(section.page_id).push(section);
    }
    return {
      from: `your local edits (${path.relative(process.cwd(), localFile)})`,
      site: { ...DEFAULT_SITE_SETTINGS, ...(local.site_settings || {}), id: 1 },
      theme: { ...DEFAULT_THEME_CONFIG, ...(local.theme_config || {}), id: 1 },
      media: local.media_assets || [],
      pages: (local.pages || []).map((page) => ({ page, sections: sectionsByPage.get(page.id) || [] })),
      redirects: local.seo_redirects || [],
    };
  }
  return {
    from: "the built-in content",
    site: { ...DEFAULT_SITE_SETTINGS, id: 1 },
    theme: { ...DEFAULT_THEME_CONFIG, id: 1 },
    media: DEFAULT_MEDIA_ASSETS,
    pages: buildDefaultSeedPages().map(({ sections, ...page }) => ({ page, sections: sections || [] })),
    redirects: [],
  };
}

async function findUserByEmail(email) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
    if (found || data.users.length < 200) return found || null;
  }
  return null;
}

async function seedAdmin() {
  if (!adminEmail || !adminPassword) {
    console.log("• Admin login: skipped (ADMIN_EMAIL / ADMIN_PASSWORD not set).");
    console.log("  Make one in Supabase instead: Authentication → Users → Add user, then in the SQL Editor:");
    console.log("  select public.make_cms_admin('you@example.com');");
    return;
  }
  if (adminPassword.length < 8) fail("ADMIN_PASSWORD must be at least 8 characters.");
  let user = await findUserByEmail(adminEmail);
  if (!user) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
    });
    if (error) throw error;
    user = data.user;
    console.log(`• Admin login created: ${adminEmail}`);
  } else {
    console.log(`• Admin login already exists: ${adminEmail} (its password is unchanged)`);
  }
  const { error } = await supabase
    .from("admin_users")
    .upsert({ id: user.id, email: user.email, display_name: "Studio Admin", role: "owner" }, { onConflict: "id" });
  if (error) throw error;
  console.log("• On the admin list: yes");
}

async function seedContent() {
  const { count, error: countError } = await supabase.from("pages").select("id", { count: "exact", head: true });
  if (countError) {
    if (/does not exist|schema cache/i.test(countError.message)) {
      fail("The tables are missing. Run supabase/setup.sql in the Supabase SQL Editor first.");
    }
    throw countError;
  }
  if (count > 0 && !args.has("--force")) {
    console.log(`• Content: Supabase already has ${count} pages, so nothing was copied.`);
    console.log("  (npm run seed -- --force copies again and replaces pages with the same address.)");
    return;
  }

  const content = loadContent();
  console.log(`• Copying ${content.from}…`);

  let { error } = await supabase.from("site_settings").upsert(pick(content.site, "site_settings"), { onConflict: "id" });
  if (error) throw error;
  ({ error } = await supabase.from("theme_config").upsert(pick(content.theme, "theme_config"), { onConflict: "id" }));
  if (error) throw error;
  console.log("  settings and theme ✓");

  // Pictures uploaded in local mode live on your computer, not in Supabase:
  // upload them again in Admin → Media
  const media = content.media.filter((m) => !String(m.public_url || "").startsWith("/uploads/"));
  const skipped = content.media.length - media.length;
  if (media.length > 0) {
    ({ error } = await supabase
      .from("media_assets")
      .upsert(media.map((m) => pick(m, "media_assets")), { onConflict: "storage_path" }));
    if (error) throw error;
  }
  console.log(`  ${media.length} media items ✓${skipped ? ` (${skipped} local uploads skipped: upload them again in Admin → Media)` : ""}`);

  let sectionCount = 0;
  for (const { page, sections } of content.pages) {
    const row = pick(page, "pages");
    if (row.status === "published" && !row.published_at) row.published_at = new Date().toISOString();
    const { data: saved, error: pageError } = await supabase
      .from("pages")
      .upsert(row, { onConflict: "slug" })
      .select("id, slug")
      .single();
    if (pageError) throw new Error(`page ${page.slug}: ${pageError.message}`);
    if (sections.length > 0) {
      const rows = sections.map((s, i) => ({
        ...pick(s, "page_sections"),
        display_order: typeof s.display_order === "number" ? s.display_order : i,
        page_id: saved.id,
      }));
      const { error: sectionError } = await supabase
        .from("page_sections")
        .upsert(rows, { onConflict: "page_id,section_key" });
      if (sectionError) throw new Error(`sections of ${page.slug}: ${sectionError.message}`);
      sectionCount += rows.length;
    }
  }
  console.log(`  ${content.pages.length} pages and ${sectionCount} sections ✓`);

  if (content.redirects.length > 0) {
    ({ error } = await supabase
      .from("seo_redirects")
      .upsert(content.redirects.map((r) => pick(r, "seo_redirects")), { onConflict: "source_path" }));
    if (error) throw error;
    console.log(`  ${content.redirects.length} redirects ✓`);
  }
}

console.log(`\nSeeding Supabase (${url})\n`);
try {
  await seedAdmin();
  await seedContent();
  console.log("\n✔ Done. Start the site (npm run dev) and open /admin to sign in.\n");
} catch (err) {
  fail(`Seed failed: ${err?.message || err}`);
}
