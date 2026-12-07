import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { LOCAL_SESSION_COOKIE, verifyLocalTokenString } from "@/lib/cms/localAuth";
import { isLocalModeAllowed } from "@/lib/cms/localPaths";
import { readLocalCmsData } from "@/lib/cms/localStore";

// Runs before every page request:
//   1. keeps the admin panel (/admin, /preview, /api/admin) for signed-in people
//   2. applies the redirects set in Admin → SEO

const REDIRECT_CACHE_MS = 60_000;
const LOCAL_REDIRECT_CACHE_MS = 5_000;
let cachedRedirects = { at: 0, map: new Map() };
let refreshing = null;

// Same form as the admin panel saves: no repeated or trailing slashes
function normalizePath(value) {
  let path = String(value || "").trim().replace(/\/{2,}/g, "/");
  if (path.length > 1) path = path.replace(/\/+$/, "");
  return path || "/";
}

async function fetchRedirectMap(url, anonKey) {
  const next = new Map();
  if (!url || !anonKey) {
    const local = await readLocalCmsData();
    (local.seo_redirects || [])
      .filter((r) => r.is_active && r.source_path && r.destination_path)
      .forEach((row) => next.set(normalizePath(row.source_path), row));
    return next;
  }
  const supabase = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase
    .from("seo_redirects")
    .select("source_path, destination_path, status_code")
    .eq("is_active", true);
  if (error || !Array.isArray(data)) throw new Error(error ? error.message : "no redirects");
  data.forEach((row) => {
    if (row.source_path && row.destination_path) next.set(normalizePath(row.source_path), row);
  });
  return next;
}

// The list is kept for a minute. After that the old list answers at once and
// a fresh copy is fetched alongside, so no visitor waits for the database.
async function loadActiveRedirectMap(url, anonKey) {
  const maxAge = url && anonKey ? REDIRECT_CACHE_MS : LOCAL_REDIRECT_CACHE_MS;
  const now = Date.now();
  if (now - cachedRedirects.at < maxAge) return cachedRedirects.map;
  if (!url && !anonKey && !isLocalModeAllowed()) return cachedRedirects.map;

  if (!refreshing) {
    refreshing = fetchRedirectMap(url, anonKey)
      .then((map) => {
        cachedRedirects = { at: Date.now(), map };
      })
      .catch(() => {
        // Keep the previous list; try again after the cache time
        cachedRedirects = { at: Date.now(), map: cachedRedirects.map };
      })
      .finally(() => {
        refreshing = null;
      });
  }
  // Only the very first load is waited for
  if (cachedRedirects.at === 0) await refreshing;
  return cachedRedirects.map;
}

function toLogin(request, pathname) {
  const loginUrl = new URL("/admin/login", request.url);
  if (pathname !== "/admin") loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const { url: supabaseUrl, anonKey: supabaseAnon, isConfigured } = getSupabaseConfig();

  const isAdminPage = pathname === "/admin" || pathname.startsWith("/admin/") || pathname === "/preview";
  const isAdminApi = pathname.startsWith("/api/admin");
  const isLogin = pathname === "/admin/login";

  // 1. The admin panel
  if (isAdminPage || isAdminApi) {
    if (!isConfigured) {
      // No Supabase on Vercel: the panel's pages explain how to connect it
      if (!isLocalModeAllowed()) {
        return isAdminApi
          ? NextResponse.json({ error: "Connect Supabase to use the admin panel." }, { status: 503 })
          : NextResponse.next();
      }

      // Local mode on your own computer
      const localToken = request.cookies.get(LOCAL_SESSION_COOKIE)?.value;
      const localUser = await verifyLocalTokenString(localToken);
      if (isLogin) {
        return localUser ? NextResponse.redirect(new URL("/admin", request.url)) : NextResponse.next();
      }
      if (!localUser) {
        return isAdminApi
          ? NextResponse.json({ error: "Unauthorized" }, { status: 401 })
          : toLogin(request, pathname);
      }
      return NextResponse.next();
    }

    // Supabase: refresh the login session cookie on the way through
    let response = NextResponse.next({ request });
    const supabase = createServerClient(supabaseUrl, supabaseAnon, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });

    let user = null;
    try {
      ({
        data: { user },
      } = await supabase.auth.getUser());
    } catch {
      user = null;
    }

    // The sign-in page decides for itself: it sends admins on to the panel and
    // tells a signed-in non-admin why they cannot get in (no redirect loop)
    if (isLogin) return response;

    if (!user) {
      return isAdminApi ? NextResponse.json({ error: "Unauthorized" }, { status: 401 }) : toLogin(request, pathname);
    }
    return response;
  }

  // 2. Redirects from Admin → SEO
  if (!pathname.startsWith("/api/") && pathname !== "/sitemap.xml" && pathname !== "/robots.txt") {
    const map = await loadActiveRedirectMap(supabaseUrl, supabaseAnon);
    if (map.size > 0) {
      const match = map.get(normalizePath(pathname));
      if (match) {
        try {
          const target = new URL(match.destination_path, request.url);
          // Keep the visitor's ?utm_source=... (unless the new address sets its own)
          if (!target.search && request.nextUrl.search) target.search = request.nextUrl.search;
          if (target.protocol === "http:" || target.protocol === "https:") {
            return NextResponse.redirect(target, match.status_code || 301);
          }
        } catch {
          // A broken destination is skipped; the page opens normally
        }
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|mp4|webm|ico|txt|xml|webmanifest)$).*)",
  ],
};
