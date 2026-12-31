// Shared app catalogue & deep-link routing between Zevo services, case studies,
// the interactive Phone OS, and the #contact enquiry service chips.

export const PHONE_APPS = [
  {
    face: 0,
    code: "01",
    shortLabel: "ERP",
    name: "ERP",
    sectorLabel: "01 // CUSTOM ERP",
    appName: "IPS ERP & Doorbeen",
    chip: "erp",
    accent: "#1E3AFF",
    serviceSlug: "custom-erp-software",
  },
  {
    face: 1,
    code: "02",
    shortLabel: "WEB",
    name: "Website",
    sectorLabel: "02 // WEBSITES & 3D",
    appName: "Agarwal Hospital EN/HI",
    chip: "interactive",
    accent: "#1E3AFF",
    serviceSlug: "interactive-web-experiences",
  },
  {
    face: 2,
    code: "03",
    shortLabel: "WA BOT",
    name: "WhatsApp",
    sectorLabel: "03 // WHATSAPP AUTOMATION",
    appName: "WhatsApp Ops Bot",
    chip: "automation",
    accent: "#10B981",
    serviceSlug: "whatsapp-workflow-automation",
  },
  {
    face: 3,
    code: "04",
    shortLabel: "FILMS",
    name: "Films",
    sectorLabel: "04 // PRODUCT FILMS",
    appName: "Product Reel Studio",
    chip: "motion",
    accent: "#FF331F",
    serviceSlug: "motion-design",
  },
  {
    face: 4,
    code: "05",
    shortLabel: "POS",
    name: "Restaurant",
    sectorLabel: "05 // WEB APPS & SAAS",
    appName: "Restaurant QR & POS",
    chip: "webapp",
    accent: "#1E3AFF",
    serviceSlug: "web-application-development",
  },
  {
    face: 5,
    code: "06",
    shortLabel: "MOBILE",
    name: "Field app",
    sectorLabel: "06 // MOBILE APPS",
    appName: "Field App & PWA",
    chip: "mobile",
    accent: "#0D9F6E",
    serviceSlug: "mobile-app-development",
  },
];

// Home page: the app each section shows (Admin → Theme → Phone can change it).
// The contact section shows the enquiry form when the phone docks there.
export const HOME_SECTION_APPS = {
  hero: { face: 0, erpPortal: "ips" },
  about: { face: 1 },
  mission: { face: 2 },
  capabilities: { face: 3 },
  erp: { face: 0, erpPortal: "doorbeen" },
  cases: { face: 4 },
  faq: { face: 5 },
  contact: { face: 2 },
};

// Names of the home sections, for the admin
export const HOME_SECTION_NAMES = {
  hero: "Top of the page",
  about: "Who we are",
  mission: "How we work",
  capabilities: "Services",
  erp: "ERP",
  cases: "Our work",
  faq: "FAQ",
};

// Maps a /work/[slug] page directly to its matching live mini-app screen & sub-tab
export const WORK_TO_PHONE_CONTEXT = {
  "ips-erp": { face: 0, erpPortal: "ips" },
  "doorbeen-catering-erp": { face: 0, erpPortal: "doorbeen" },
  "restaurant-ordering-billing": { face: 4 },
  "agarwal-hospital-website": { face: 1 },
};

// The enquiry form sits after the six apps
export const ENQUIRY_INDEX = PHONE_APPS.length;

// Where a screen sits in the row of apps, so the phone knows whether a change
// is a swipe forwards or back. Doorbeen lives just behind IPS in the ERP app.
export function appPosition(screen, face, erpPortal) {
  if (screen === "enquiry") return ENQUIRY_INDEX;
  return face + (face === 0 && erpPortal === "doorbeen" ? 0.5 : 0);
}

// The other way round: the screen at a position
export function screenAt(position) {
  if (position === ENQUIRY_INDEX) return { screen: "enquiry", face: 0, erpPortal: "ips" };
  return { screen: "app", face: Math.floor(position), erpPortal: position === 0.5 ? "doorbeen" : "ips" };
}

// Maps a #contact chip id to the matching mini-app index
export const CHIP_TO_FACE = {
  erp: 0,
  interactive: 1,
  automation: 2,
  motion: 3,
  webapp: 4,
  mobile: 5,
};
