import { NextResponse } from "next/server";
import { VisitorEventSchema } from "@/lib/cms/schemas";
import { isLocalModeAllowed } from "@/lib/cms/localPaths";
import { localRecordVisitorEvent } from "@/lib/cms/leadsStore";
import { allowRequest, visitorKey } from "@/lib/rateLimit";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { getSupabaseConfig } from "@/lib/supabase/config";

// The site's own visit counter (Admin → Analytics). No cookies and nothing
// personal: a random id per browser tab, the page, where the visit came from
// and the kind of device.
// Per visitor: at most 90 events a minute
const RATE = { limit: 90, windowMs: 60 * 1000 };
const MAX_META_CHARS = 1500;

export async function POST(request) {
  // Only pages of this website may count visits
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") {
    return new NextResponse(null, { status: 204 });
  }
  if (!allowRequest(`track:${await visitorKey()}`, RATE)) {
    return new NextResponse(null, { status: 204 });
  }

  let body = null;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = VisitorEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const event = parsed.data;
  const meta = JSON.stringify(event.meta || {}).length <= MAX_META_CHARS ? event.meta : {};

  try {
    if (getSupabaseConfig().isConfigured) {
      // Written with the server's secret key: the public key cannot write here
      const supabase = createAdminSupabaseClient();
      if (supabase) {
        await supabase.from("visitor_events").insert({
          session_id: event.session_id,
          event_type: event.event_type,
          path: event.path,
          referrer: event.referrer,
          utm_source: event.utm_source,
          device: event.device,
          meta,
        });
      }
    } else if (isLocalModeAllowed()) {
      await localRecordVisitorEvent({ ...event, meta });
    }
  } catch {
    // Counting visits must never break a page
  }
  return new NextResponse(null, { status: 204 });
}
