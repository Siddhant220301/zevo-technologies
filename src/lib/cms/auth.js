import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getLocalAdminFromCookies } from "@/lib/cms/localAuth";
import { isLocalModeAllowed } from "@/lib/cms/localPaths";

export const DRAFT_COOKIE_NAME = "zevo-draft-preview";

// Who is signed in to the admin panel.
//   mode "supabase"  Supabase is connected: Supabase login, and only people
//                    listed in the admin_users table are admins
//   mode "local"     no Supabase, on your own computer: one local admin
//   mode "none"      no Supabase on Vercel: the panel asks for Supabase
// `user` is whoever is signed in; `admin` is set only when they may edit.
export async function getAdminSession() {
  // Always decided per request, never during prerendering (the local session
  // check reads the clock to see whether the sign-in has expired)
  await connection();
  const config = getSupabaseConfig();
  if (!config.isConfigured) {
    if (!isLocalModeAllowed()) {
      return { mode: "none", configured: false, user: null, admin: null, supabase: null };
    }
    const localAdmin = await getLocalAdminFromCookies();
    return {
      mode: "local",
      configured: true,
      user: localAdmin,
      admin: localAdmin,
      supabase: null,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return { mode: "supabase", configured: false, user: null, admin: null, supabase: null };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return { mode: "supabase", configured: true, user: null, admin: null, supabase };
  }

  const { data: admin, error: adminError } = await supabase
    .from("admin_users")
    .select("id, email, display_name, role")
    .eq("id", user.id)
    .maybeSingle();

  if (adminError || !admin) {
    return { mode: "supabase", configured: true, user, admin: null, supabase };
  }

  return { mode: "supabase", configured: true, user, admin, supabase };
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session.configured) {
    throw new Error("CMS backend is not configured.");
  }
  if (!session.user || !session.admin) {
    throw new Error("Unauthorized: valid admin session required.");
  }
  return session;
}

// For admin pages: not signed in, or signed in without admin rights, goes to
// the sign-in page, which explains which of the two it is
export async function requireAdminOrRedirect() {
  const session = await getAdminSession();
  if (!session.configured) {
    return { mode: session.mode, configured: false, user: null, admin: null, supabase: null };
  }
  if (!session.user || !session.admin) {
    redirect("/admin/login");
  }
  return session;
}

export async function isAuthorizedDraftPreview() {
  try {
    const cookieStore = await cookies();
    const hasDraftCookie = cookieStore.get(DRAFT_COOKIE_NAME)?.value === "1";
    if (!hasDraftCookie) return false;
    const session = await getAdminSession();
    return Boolean(session.user && session.admin);
  } catch {
    return false;
  }
}
