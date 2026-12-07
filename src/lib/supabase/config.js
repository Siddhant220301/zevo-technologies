// The Supabase connection, read from environment variables (Vercel →
// Settings → Environment Variables, or .env.local on your computer).
//
//   NEXT_PUBLIC_SUPABASE_URL              https://<project>.supabase.co
//   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY  the "publishable" key (sb_publishable_...)
//   SUPABASE_SECRET_KEY                   the "secret" key (sb_secret_...): server only
//
// Older projects show "anon" and "service_role" keys instead; those work too
// under NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.
const first = (...names) => {
  for (const name of names) {
    const value = (process.env[name] || "").trim();
    if (value) return value;
  }
  return "";
};

export function getSupabaseConfig() {
  // NEXT_PUBLIC_ values are written into the browser bundle at build time, so
  // each one is read by its full name (a dynamic lookup would not be filled in)
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim();
  const anonKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ""
  ).trim();
  const serviceKey =
    typeof window === "undefined" ? first("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY") : "";

  return {
    url,
    anonKey,
    serviceKey,
    isConfigured: Boolean(url && anonKey),
    hasServiceRole: Boolean(url && serviceKey),
  };
}
