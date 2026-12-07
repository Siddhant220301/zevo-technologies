-- ============================================================================
-- Zevo Technologies website: database setup for Supabase
--
-- HOW TO USE
--   Supabase dashboard → SQL Editor → New query → paste this whole file → Run.
--   It is safe to run again (after an update of this file, for example): it
--   only adds what is missing and never deletes your content.
--
-- WHAT IT CREATES
--   admin_users       who may use the admin panel
--   site_settings     business details, navigation, header, footer (one row)
--   theme_config      colours, the die's faces and cubes (one row)
--   pages             every page of the site
--   page_sections     the sections of each page, in order
--   section_versions  earlier versions of sections (undo / restore)
--   media_assets      images and videos in the media library
--   seo_redirects     old address → new address
--   enquiries         leads from the website (Admin → Enquiries)
--   visitor_events    the site's own visit counter (Admin → Analytics)
--   storage bucket "cms-media" for uploaded images and videos
--
-- SECURITY (row level security on every table)
--   Visitors can read what the public website shows (published pages,
--   settings, theme, media, active redirects) and nothing else. Only people
--   listed in admin_users can change anything or read enquiries and visits.
--   Enquiries and visits are written by the website's server with the secret
--   key, after it has checked them; the public key cannot write them at all.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Admins
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  display_name text NOT NULL DEFAULT 'Studio Admin',
  role text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'editor')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- True when the person signed in is on the admin list (used by every rule below)
CREATE OR REPLACE FUNCTION public.is_cms_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users WHERE id = auth.uid());
$$;

-- Puts an existing Supabase user on the admin list. Run in the SQL Editor:
--   select public.make_cms_admin('you@example.com');
-- (create the user first: Authentication → Users → Add user)
CREATE OR REPLACE FUNCTION public.make_cms_admin(admin_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  found_user auth.users%ROWTYPE;
BEGIN
  SELECT * INTO found_user FROM auth.users WHERE lower(email) = lower(trim(admin_email)) LIMIT 1;
  IF NOT FOUND THEN
    RETURN 'No user with that email. Create it first: Authentication → Users → Add user.';
  END IF;
  INSERT INTO public.admin_users (id, email, display_name, role)
  VALUES (found_user.id, found_user.email, 'Studio Admin', 'owner')
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;
  RETURN found_user.email || ' is now an admin.';
END;
$$;

-- Only the dashboard (and the server's secret key) may hand out admin rights
REVOKE ALL ON FUNCTION public.make_cms_admin(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.make_cms_admin(text) FROM anon, authenticated;

-- Keeps updated_at current on every change
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 2. Site settings (a single row, id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.site_settings (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  brand_name text NOT NULL,
  site_url text NOT NULL,
  email text NOT NULL,
  whatsapp text NOT NULL DEFAULT '',
  default_meta_title text NOT NULL,
  meta_title_template text NOT NULL DEFAULT '%s | Zevo Technologies',
  default_meta_description text NOT NULL,
  google_verification text NOT NULL DEFAULT '',
  locations jsonb NOT NULL DEFAULT '[]'::jsonb,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  other_profiles jsonb NOT NULL DEFAULT '[]'::jsonb,
  nav_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  header_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  footer_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  enquiry_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  lead_capture jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS lead_capture jsonb NOT NULL DEFAULT '{}'::jsonb;

DROP TRIGGER IF EXISTS trg_site_settings_updated_at ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated_at
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Theme, die faces and cubes (a single row, id = 1)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.theme_config (
  id int PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  active_mode text NOT NULL DEFAULT 'auto-chapter'
    CHECK (active_mode IN ('light', 'dark', 'auto-chapter')),
  light_tokens jsonb NOT NULL,
  dark_tokens jsonb NOT NULL,
  die_face_colors jsonb NOT NULL DEFAULT '[]'::jsonb,
  default_light_tokens jsonb NOT NULL,
  default_dark_tokens jsonb NOT NULL,
  default_die_face_colors jsonb NOT NULL DEFAULT '[]'::jsonb,
  cube_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  default_cube_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.theme_config ADD COLUMN IF NOT EXISTS cube_config jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.theme_config ADD COLUMN IF NOT EXISTS default_cube_config jsonb NOT NULL DEFAULT '{}'::jsonb;

DROP TRIGGER IF EXISTS trg_theme_config_updated_at ON public.theme_config;
CREATE TRIGGER trg_theme_config_updated_at
  BEFORE UPDATE ON public.theme_config
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Media library (every image or video needs alt text)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_path text NOT NULL UNIQUE,
  public_url text NOT NULL,
  filename text NOT NULL,
  mime_type text NOT NULL,
  media_kind text NOT NULL CHECK (media_kind IN ('image', 'video')),
  width int,
  height int,
  size_bytes bigint,
  alt_text text NOT NULL,
  caption text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 5. Pages and their sections
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  page_type text NOT NULL CHECK (
    page_type IN ('home', 'services_index', 'service_detail', 'work_index', 'work_detail', 'custom')
  ),
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
  is_system boolean NOT NULL DEFAULT false,
  display_order int NOT NULL DEFAULT 0,
  die_config jsonb NOT NULL DEFAULT '{"layout":"article","defaultFace":0}'::jsonb,
  entity_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  seo jsonb NOT NULL DEFAULT '{}'::jsonb,
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pages_status_slug ON public.pages(status, slug);
CREATE INDEX IF NOT EXISTS idx_pages_type_order ON public.pages(page_type, display_order);

DROP TRIGGER IF EXISTS trg_pages_updated_at ON public.pages;
CREATE TRIGGER trg_pages_updated_at
  BEFORE UPDATE ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.page_sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  section_key text NOT NULL,
  section_type text NOT NULL,
  label text NOT NULL,
  display_order int NOT NULL DEFAULT 0,
  is_visible boolean NOT NULL DEFAULT true,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  layout_options jsonb NOT NULL DEFAULT '{"contentSide":"left","dieRail":"right","dieFace":null}'::jsonb,
  scroll_theme jsonb NOT NULL DEFAULT '{"mode":"inherit","lightOverride":null,"darkOverride":null}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (page_id, section_key)
);

-- Section types: the website checks which ones exist (src/lib/cms/schemas.js),
-- so a new section type needs no database change; the database only makes
-- sure the name is a plain lower-case word. (Earlier versions of this table
-- allowed only a fixed list of types, which is removed here.)
DO $$
DECLARE
  con record;
BEGIN
  FOR con IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.page_sections'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%section_type%'
      AND conname <> 'page_sections_section_type_format'
  LOOP
    EXECUTE format('ALTER TABLE public.page_sections DROP CONSTRAINT %I', con.conname);
  END LOOP;
END $$;
ALTER TABLE public.page_sections DROP CONSTRAINT IF EXISTS page_sections_section_type_format;
ALTER TABLE public.page_sections ADD CONSTRAINT page_sections_section_type_format
  CHECK (section_type ~ '^[a-z][a-z0-9_]{1,40}$');

CREATE INDEX IF NOT EXISTS idx_sections_page_order ON public.page_sections(page_id, display_order);

DROP TRIGGER IF EXISTS trg_page_sections_updated_at ON public.page_sections;
CREATE TRIGGER trg_page_sections_updated_at
  BEFORE UPDATE ON public.page_sections
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Snapshots for undo and restoring an earlier version
CREATE TABLE IF NOT EXISTS public.section_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_id uuid NOT NULL REFERENCES public.pages(id) ON DELETE CASCADE,
  section_id uuid,
  section_key text NOT NULL,
  section_type text NOT NULL,
  snapshot jsonb NOT NULL,
  action text NOT NULL CHECK (action IN ('save', 'delete', 'restore')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_versions_page_time ON public.section_versions(page_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 6. Redirects (Admin → SEO)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seo_redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_path text NOT NULL UNIQUE,
  destination_path text NOT NULL,
  status_code int NOT NULL DEFAULT 301 CHECK (status_code IN (301, 302, 307, 308)),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 7. Enquiries (Admin → Enquiries)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source text NOT NULL DEFAULT 'contact_form',
  status text NOT NULL DEFAULT 'new',
  priority text NOT NULL DEFAULT 'normal',
  name text NOT NULL,
  contact text NOT NULL,
  email text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  services jsonb NOT NULL DEFAULT '[]'::jsonb,
  brief text NOT NULL DEFAULT '',
  estimate_meta jsonb,
  journey jsonb NOT NULL DEFAULT '{}'::jsonb,
  page_path text NOT NULL DEFAULT '/',
  admin_notes text NOT NULL DEFAULT '',
  estimated_value text NOT NULL DEFAULT '',
  follow_up_date text NOT NULL DEFAULT '',
  activity_log jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS priority text NOT NULL DEFAULT 'normal';
ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS estimated_value text NOT NULL DEFAULT '';
ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS follow_up_date text NOT NULL DEFAULT '';
ALTER TABLE public.enquiries ADD COLUMN IF NOT EXISTS activity_log jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_source_check;
ALTER TABLE public.enquiries ADD CONSTRAINT enquiries_source_check CHECK (
  source IN ('contact_form', 'whatsapp_pre', 'callback_drawer', 'cost_estimator', 'manual')
);
ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_status_check;
ALTER TABLE public.enquiries ADD CONSTRAINT enquiries_status_check CHECK (
  status IN ('new', 'contacted', 'qualified', 'won', 'archived')
);
ALTER TABLE public.enquiries DROP CONSTRAINT IF EXISTS enquiries_priority_check;
ALTER TABLE public.enquiries ADD CONSTRAINT enquiries_priority_check CHECK (
  priority IN ('normal', 'high', 'urgent')
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status_created ON public.enquiries (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_priority_created ON public.enquiries (priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiries_followup ON public.enquiries (follow_up_date, created_at DESC);

DROP TRIGGER IF EXISTS trg_enquiries_updated ON public.enquiries;
CREATE TRIGGER trg_enquiries_updated
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 8. Visit counter (Admin → Analytics); old rows are removed daily by the
--    website (keeps 180 days)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.visitor_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text NOT NULL,
  event_type text NOT NULL CHECK (event_type IN ('page_view', 'cube_spin', 'cta_click', 'lead_submit')),
  path text NOT NULL,
  referrer text NOT NULL DEFAULT '',
  utm_source text NOT NULL DEFAULT '',
  device text NOT NULL DEFAULT 'desktop',
  meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_visitor_events_created ON public.visitor_events (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitor_events_path ON public.visitor_events (path, created_at DESC);

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.theme_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.section_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seo_redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visitor_events ENABLE ROW LEVEL SECURITY;

-- Admin list: only admins can see or change it
DROP POLICY IF EXISTS "admin_users_admin_all" ON public.admin_users;
CREATE POLICY "admin_users_admin_all" ON public.admin_users
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

-- Settings, theme and media: everyone reads, admins change
DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
CREATE POLICY "site_settings_public_read" ON public.site_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "site_settings_admin_write" ON public.site_settings;
CREATE POLICY "site_settings_admin_write" ON public.site_settings
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

DROP POLICY IF EXISTS "theme_config_public_read" ON public.theme_config;
CREATE POLICY "theme_config_public_read" ON public.theme_config FOR SELECT USING (true);
DROP POLICY IF EXISTS "theme_config_admin_write" ON public.theme_config;
CREATE POLICY "theme_config_admin_write" ON public.theme_config
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

DROP POLICY IF EXISTS "media_assets_public_read" ON public.media_assets;
CREATE POLICY "media_assets_public_read" ON public.media_assets FOR SELECT USING (true);
DROP POLICY IF EXISTS "media_assets_admin_write" ON public.media_assets;
CREATE POLICY "media_assets_admin_write" ON public.media_assets
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

-- Pages: everyone reads published pages; admins read and change all
DROP POLICY IF EXISTS "pages_public_read_published" ON public.pages;
CREATE POLICY "pages_public_read_published" ON public.pages
  FOR SELECT USING (status = 'published' OR public.is_cms_admin());
DROP POLICY IF EXISTS "pages_admin_write" ON public.pages;
CREATE POLICY "pages_admin_write" ON public.pages
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

-- Sections: everyone reads visible sections of published pages; admins all
DROP POLICY IF EXISTS "sections_public_read_visible" ON public.page_sections;
CREATE POLICY "sections_public_read_visible" ON public.page_sections
  FOR SELECT USING (
    public.is_cms_admin()
    OR (
      is_visible = true
      AND EXISTS (SELECT 1 FROM public.pages p WHERE p.id = page_id AND p.status = 'published')
    )
  );
DROP POLICY IF EXISTS "sections_admin_write" ON public.page_sections;
CREATE POLICY "sections_admin_write" ON public.page_sections
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

-- Section history: admins only
DROP POLICY IF EXISTS "section_versions_admin_all" ON public.section_versions;
CREATE POLICY "section_versions_admin_all" ON public.section_versions
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

-- Redirects: everyone reads active ones (the site applies them); admins all
DROP POLICY IF EXISTS "seo_redirects_public_read" ON public.seo_redirects;
CREATE POLICY "seo_redirects_public_read" ON public.seo_redirects
  FOR SELECT USING (is_active = true OR public.is_cms_admin());
DROP POLICY IF EXISTS "seo_redirects_admin_write" ON public.seo_redirects;
CREATE POLICY "seo_redirects_admin_write" ON public.seo_redirects
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

-- Enquiries and visits: admins only. (The website's server writes new ones with
-- the secret key, which is not subject to these rules; the public key cannot
-- write them, so the form cannot be bypassed to flood them.)
DROP POLICY IF EXISTS "Public insert enquiries" ON public.enquiries;
DROP POLICY IF EXISTS "Admins manage enquiries" ON public.enquiries;
DROP POLICY IF EXISTS "enquiries_admin_all" ON public.enquiries;
CREATE POLICY "enquiries_admin_all" ON public.enquiries
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

DROP POLICY IF EXISTS "Public insert visitor events" ON public.visitor_events;
DROP POLICY IF EXISTS "Admins read analytics" ON public.visitor_events;
DROP POLICY IF EXISTS "visitor_events_admin_all" ON public.visitor_events;
CREATE POLICY "visitor_events_admin_all" ON public.visitor_events
  FOR ALL USING (public.is_cms_admin()) WITH CHECK (public.is_cms_admin());

-- ============================================================================
-- STORAGE: the "cms-media" bucket for uploaded images and videos
-- Files are public through their link, so the website can show them. Only
-- admins can upload, change, delete or list them. Supabase itself refuses
-- files over 25 MB and anything that is not one of these picture or video
-- formats.
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'cms-media', 'cms-media', true, 26214400,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- (A public bucket serves its files by link without any policy; this one
-- only decides who may list the files and look them up.)
DROP POLICY IF EXISTS "cms_media_public_read" ON storage.objects;
DROP POLICY IF EXISTS "cms_media_admin_read" ON storage.objects;
CREATE POLICY "cms_media_admin_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'cms-media' AND public.is_cms_admin());

DROP POLICY IF EXISTS "cms_media_admin_insert" ON storage.objects;
CREATE POLICY "cms_media_admin_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'cms-media' AND public.is_cms_admin());

DROP POLICY IF EXISTS "cms_media_admin_update" ON storage.objects;
CREATE POLICY "cms_media_admin_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'cms-media' AND public.is_cms_admin());

DROP POLICY IF EXISTS "cms_media_admin_delete" ON storage.objects;
CREATE POLICY "cms_media_admin_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'cms-media' AND public.is_cms_admin());

-- ============================================================================
-- LIVE UPDATES: new enquiries appear in the admin inbox without a refresh
-- ============================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'enquiries'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.enquiries;
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- Done. Next: create your admin user (Authentication → Users → Add user),
-- then run:   select public.make_cms_admin('you@example.com');
