import { connection } from "next/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { createPublicSupabaseClient } from "@/lib/supabase/public";

// Called once a day by Vercel (vercel.json → crons). It does two things:
//   1. reads from Supabase, so a free project never counts as inactive (free
//      projects are paused after 7 days without activity)
//   2. removes visit-counter records older than 180 days, so the free
//      database stays small
// Vercel sends "Authorization: Bearer <CRON_SECRET>" when CRON_SECRET is set
// in its environment variables; anyone else is turned away.
const KEEP_EVENTS_DAYS = 180;

export async function GET(request) {
  await connection();

  const secret = (process.env.CRON_SECRET || "").trim();
  const auth = request.headers.get("authorization") || "";
  if (secret && auth !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createPublicSupabaseClient();
  if (!supabase) {
    return Response.json({ ok: true, mode: "no-supabase" });
  }

  try {
    const { error } = await supabase.from("site_settings").select("id").eq("id", 1).maybeSingle();
    if (error) {
      return Response.json({ ok: false, error: error.message }, { status: 500 });
    }

    let removed = null;
    const admin = createAdminSupabaseClient();
    if (admin) {
      const cutoff = new Date(Date.now() - KEEP_EVENTS_DAYS * 24 * 60 * 60 * 1000).toISOString();
      const { count } = await admin
        .from("visitor_events")
        .delete({ count: "exact" })
        .lt("created_at", cutoff);
      removed = count ?? 0;
    }

    return Response.json({ ok: true, pingedAt: new Date().toISOString(), oldVisitsRemoved: removed });
  } catch (err) {
    return Response.json({ ok: false, error: err?.message || "Ping failed" }, { status: 500 });
  }
}
