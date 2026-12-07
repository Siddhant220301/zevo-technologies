import { getSupabaseConfig } from "@/lib/supabase/config";
import { isLocalModeAllowed } from "@/lib/cms/localPaths";

// Can the website itself take an enquiry? It can when it can save it
// (Supabase with the secret key, or local mode on your computer) or email it
// (RESEND_API_KEY). When it cannot, the contact form hands the finished brief
// straight to WhatsApp or the visitor's email app instead, so no enquiry is
// ever lost or falsely reported as sent.
export function canSendEnquiriesFromSite() {
  const config = getSupabaseConfig();
  const canEmail = Boolean((process.env.RESEND_API_KEY || "").trim());
  if (config.isConfigured) return config.hasServiceRole || canEmail;
  return isLocalModeAllowed() || canEmail;
}
