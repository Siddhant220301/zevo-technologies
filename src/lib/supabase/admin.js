import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";

// Server-only privileged client (never import in client components).
export function createAdminSupabaseClient() {
  const { url, serviceKey, hasServiceRole } = getSupabaseConfig();
  if (!hasServiceRole) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
