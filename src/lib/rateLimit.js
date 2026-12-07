import { headers } from "next/headers";

// A light limit on how often one visitor may call the public endpoints (the
// enquiry form, the visit counter), so a script cannot flood the database.
// It is kept in memory per server instance: enough to stop simple abuse
// without any extra service.
const buckets = new Map();
const MAX_KEYS = 5000;

export function allowRequest(key, { limit, windowMs }) {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || now - entry.start >= windowMs) {
    if (buckets.size >= MAX_KEYS) {
      // Forget the oldest visitors first
      const oldest = buckets.keys().next().value;
      buckets.delete(oldest);
    }
    buckets.set(key, { start: now, count: 1 });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

// The visitor's address as Vercel passes it on
export async function visitorKey() {
  const h = await headers();
  const forwarded = (h.get("x-forwarded-for") || "").split(",")[0].trim();
  return forwarded || h.get("x-real-ip") || "unknown";
}
