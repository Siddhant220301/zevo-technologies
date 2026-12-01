// Business details. Every link, button, page title and search-engine record on
// the site reads them from here, so there is one place to change them.
export const SITE = {
  name: "Zevo Technologies",
  url: "https://www.zevotechnologies.com",
  email: "info@zevotechnologies.com",

  // WhatsApp number in international format: digits only, no "+", no spaces
  // (for example "919876543210"). While this is empty, the WhatsApp buttons on
  // the site are hidden and the WhatsApp icon in the footer does not link yet.
  whatsapp: "917976058703",

  // Shown in search results and link previews
  title: "Custom Software, ERP & Web App Development",
  description:
    "Zevo Technologies builds custom ERP software, web apps, websites and mobile apps for growing businesses across India. Fixed milestones, no per-user fees.",

  // The cities the studio works from
  locations: [
    { city: "Bengaluru", region: "Karnataka" },
    { city: "Mumbai", region: "Maharashtra" },
  ],

  // The social icons in the footer, in this order. Paste the full address of
  // each profile, for example "https://www.instagram.com/yourpage" (the
  // profile's own address, not a share link). An icon without an address still
  // shows but does not link anywhere, and only the filled-in addresses are
  // given to search engines. The WhatsApp icon uses the number above.
  social: {
    facebook: "https://www.facebook.com/people/Zevotechnologies/61597191325286/",
    instagram: "https://www.instagram.com/zevotechnologies/",
    x: "https://x.com/zevotechnology",
    linkedin: "",
    pinterest: "https://www.pinterest.com/02agvribtuue74j0gpy92l2s60k53m/",
  },

  // Other public profiles (Clutch, Google Business Profile ...).
  // Full addresses, one per entry. Like the social addresses above, they tell
  // search engines these pages belong to the same business.
  profiles: [],

  // The code Google Search Console gives for the "HTML tag" method (only the
  // content value). While empty, no verification tag is added.
  googleVerification: "",
};

// Every public profile address that has been filled in, for search engines
export const PROFILE_LINKS = [...Object.values(SITE.social), ...SITE.profiles].filter(Boolean);
