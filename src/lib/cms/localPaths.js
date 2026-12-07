import path from "node:path";

// Local mode: when Supabase is not connected, the admin panel keeps the site's
// content in plain files on your own computer, so you can work without a
// database. It is for development only.
//
//   CMS_DATA_DIR    moves the data folder (default ".cms-data"), for example so
//                   tests never touch your real content
//   CMS_LOCAL_MODE  set to "off" to switch local mode off completely
//
// Local mode never runs on Vercel: its disk is read-only, so nothing could be
// saved there. On Vercel the admin panel needs Supabase.
export const LOCAL_DATA_DIR = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.CMS_DATA_DIR || ".cms-data"
);

export function isLocalModeAllowed() {
  return !process.env.VERCEL && process.env.CMS_LOCAL_MODE !== "off";
}
