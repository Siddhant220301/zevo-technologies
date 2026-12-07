// Checks your Supabase connection and setup, step by step, and says exactly
// what to fix. Safe to run any time; it changes nothing.
//
//   npm run check:supabase
//
// Reads .env.local (the same values you put in Vercel).
import { createClient } from "@supabase/supabase-js";

const env = (...names) => names.map((n) => (process.env[n] || "").trim()).find(Boolean) || "";
const url = env("NEXT_PUBLIC_SUPABASE_URL");
const publishable = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY");
const secret = env("SUPABASE_SECRET_KEY", "SUPABASE_SERVICE_ROLE_KEY");

let problems = 0;
let warnings = 0;
const ok = (msg) => console.log(`  ✔ ${msg}`);
const bad = (msg, fix) => {
  problems++;
  console.log(`  ✖ ${msg}`);
  if (fix) console.log(`    → ${fix}`);
};
const warn = (msg, fix) => {
  warnings++;
  console.log(`  ! ${msg}`);
  if (fix) console.log(`    → ${fix}`);
};
const heading = (text) => console.log(`\n${text}`);
const missingTable = (error) => /does not exist|schema cache|relation/i.test(error?.message || "");

heading("1. Settings in .env.local");
if (!url) bad("NEXT_PUBLIC_SUPABASE_URL is missing", "Supabase → Project Settings → Data API → Project URL");
else if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(url)) warn(`NEXT_PUBLIC_SUPABASE_URL looks unusual: ${url}`, "It should look like https://abcdefgh.supabase.co");
else ok(`Project URL: ${url}`);

if (!publishable) bad("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing", "Supabase → Project Settings → API Keys → Publishable key");
else if (publishable.startsWith("sb_secret_")) bad("The SECRET key was put in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. That would publish it to every visitor!", "Swap them: the publishable key (sb_publishable_…) goes there, the secret key in SUPABASE_SECRET_KEY");
else ok("Publishable key is set");

if (!secret) bad("SUPABASE_SECRET_KEY is missing (needed to save enquiries)", "Supabase → Project Settings → API Keys → Secret keys");
else if (secret.startsWith("sb_publishable_")) bad("SUPABASE_SECRET_KEY holds the publishable key", "Use the secret key (it starts with sb_secret_)");
else ok("Secret key is set");

if (!url || !publishable || !secret) {
  console.log(`\nFix the settings above, then run this check again.\n`);
  process.exit(1);
}

const anon = createClient(url, publishable, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

heading("2. Connection and tables");
try {
  const { error } = await anon.from("site_settings").select("id").limit(1);
  if (missingTable(error)) bad("The tables do not exist yet", "Supabase → SQL Editor → paste supabase/setup.sql → Run");
  else if (error) bad(`Could not reach the database: ${error.message}`, "Check the URL and the publishable key; is the project paused? (Supabase dashboard → Restore)");
  else ok("Connected; the tables exist");
} catch (err) {
  bad(`Could not connect: ${err.message}`, "Check NEXT_PUBLIC_SUPABASE_URL and your internet connection");
}

const { error: secretError } = await admin.from("pages").select("id", { count: "exact", head: true });
if (secretError && !missingTable(secretError)) {
  bad(`The secret key was refused: ${secretError.message}`, "Copy the secret key again (Project Settings → API Keys)");
}

heading("3. Content");
const { count: pageCount, error: pagesError } = await admin.from("pages").select("id", { count: "exact", head: true });
const { count: sectionCount } = await admin.from("page_sections").select("id", { count: "exact", head: true });
const { data: settingsRow } = await admin.from("site_settings").select("brand_name").eq("id", 1).maybeSingle();
if (pagesError) bad("Could not read pages", "Run supabase/setup.sql first");
else if (!pageCount) warn("No pages yet: the website shows its built-in content until you copy it in", "npm run seed");
else ok(`${pageCount} pages, ${sectionCount ?? 0} sections`);
if (!pagesError && !settingsRow) warn("No site settings row yet", "npm run seed");

heading("4. Admin login");
const { data: admins, error: adminsError } = await admin.from("admin_users").select("email");
if (adminsError) bad("Could not read the admin list", "Run supabase/setup.sql first");
else if (!admins || admins.length === 0) bad("Nobody is an admin yet", "Authentication → Users → Add user, then SQL Editor: select public.make_cms_admin('you@example.com');");
else ok(`Admins: ${admins.map((a) => a.email).join(", ")}`);

heading("5. Media storage");
const { data: bucket, error: bucketError } = await admin.storage.getBucket("cms-media");
if (bucketError || !bucket) bad('The "cms-media" storage bucket is missing', "Run supabase/setup.sql again");
else if (!bucket.public) bad('The "cms-media" bucket is not public, so pictures would not show', "Run supabase/setup.sql again");
else ok('Bucket "cms-media" is ready');

heading("6. Security");
const probe = { name: "Security check", contact: "check@example.invalid", source: "contact_form" };
const { error: insertError } = await anon.from("enquiries").insert(probe);
if (!insertError) {
  bad("The public key could write an enquiry directly. Run supabase/setup.sql again to remove the old rule.");
  await admin.from("enquiries").delete().eq("contact", probe.contact);
} else if (missingTable(insertError)) {
  bad("The enquiries table is missing", "Run supabase/setup.sql");
} else {
  ok("Visitors cannot write enquiries directly (only through the website)");
}
const { data: leaked } = await anon.from("enquiries").select("id").limit(1);
if (leaked && leaked.length > 0) bad("Visitors can READ enquiries", "Run supabase/setup.sql again");
else ok("Visitors cannot read enquiries");

try {
  const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, { headers: { apikey: publishable } });
  const settings = res.ok ? await res.json() : null;
  if (settings && settings.disable_signup === false) {
    warn(
      "Anyone can create an account in your project (they still cannot edit anything)",
      "Authentication → Sign In / Providers → turn off \"Allow new users to sign up\""
    );
  } else if (settings) {
    ok("New sign-ups are switched off");
  }
} catch {
  // Not essential
}

heading("7. Optional extras");
if (env("RESEND_API_KEY")) ok("RESEND_API_KEY is set: enquiries are also emailed to you");
else console.log("  · RESEND_API_KEY not set: enquiries are saved in Admin → Enquiries only");
if (env("CRON_SECRET")) ok("CRON_SECRET is set: the daily keep-alive is protected");
else console.log("  · CRON_SECRET not set (recommended in Vercel)");

console.log(
  problems
    ? `\n✖ ${problems} problem${problems > 1 ? "s" : ""} to fix${warnings ? `, ${warnings} suggestion${warnings > 1 ? "s" : ""}` : ""}.\n`
    : `\n✔ Supabase is ready${warnings ? ` (${warnings} suggestion${warnings > 1 ? "s" : ""} above)` : ""}.\n`
);
process.exit(problems ? 1 : 0);
