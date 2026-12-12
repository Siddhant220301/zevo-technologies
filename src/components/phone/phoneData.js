// Shared app catalogue & deep-link routing between Zevo services, case studies,
// the interactive Phone OS, and the #contact enquiry service chips.

export const PHONE_APPS = [
  {
    face: 0,
    code: "01",
    shortLabel: "ERP",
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

// Maps a #contact chip id to the matching mini-app index
export const CHIP_TO_FACE = {
  erp: 0,
  interactive: 1,
  automation: 2,
  motion: 3,
  webapp: 4,
  mobile: 5,
};
