// Wording saved while the site still had the 3D die, mapped to the phone
// stage's wording. Content is updated as it is read (local files and
// Supabase alike), so nothing has to be edited by hand; saving a page in the
// admin then stores the new text. Only these exact sentences are touched.
const LEGACY_COPY = new Map([
  [
    "Hover or tap a service to turn the die to its face. The arrow opens the full page, with examples of our work.",
    "Open a service to see what it includes, with examples of our work.",
  ],
  [
    "Hover or tap a service to switch the live app screen. The arrow opens the full page, with examples of our work.",
    "Open a service to see what it includes, with examples of our work.",
  ],
  [
    "We design and build fast business websites, from a hospital's site in English and Hindi to interactive 3D showcases like the die on our home page.",
    "We design and build fast business websites, from a hospital's site in English and Hindi to interactive 3D and live product showcases.",
  ],
  [
    "Animation built straight into your website, like the die on our home page.",
    "Animation built straight into your website, like the interactive device stage on our home page.",
  ],
  // Saved with its end cut off
  [
    "We design and build ERP systems, web apps and websites for growing businesses, like the university ERP.",
    "We design and build ERP systems, web apps and websites for growing businesses, from a university ERP to a hospital website.",
  ],
  // The studios are in Jaipur and Gurgaon now
  ["Do you work with businesses outside Bengaluru and Mumbai?", "Do you work with businesses outside Jaipur and Gurgaon?"],
]);

// Returns a copy with any legacy sentence replaced (other values unchanged)
export function modernizeCopy(value) {
  if (typeof value === "string") return LEGACY_COPY.get(value) ?? value;
  if (Array.isArray(value)) return value.map(modernizeCopy);
  if (value && typeof value === "object") {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = modernizeCopy(item);
    return out;
  }
  return value;
}
