// Real projects. They fill the "Our work" section of the home page, the /work
// pages, the proof on each service page and the sitemap.
//
// Everything here is true and checkable: no invented clients and no invented
// numbers. Before adding a client's name or a figure, make sure the client is
// happy to see it published.
//
// Fields:
//   tone      colour of the card's top edge: "live", "client", "product" or "website"
//   facts     two or three short, true figures shown as tiles
//   shot      screenshot in public/photos (new file name for a new picture:
//             resized copies are cached for a few hours)
//   link      the public address of the project, or null for a private system
//   chip      the enquiry-form choice for "start a similar project"
//   services  the service pages this project is proof for (lib/services.js)
//   modules   what the software does, for the project page
//   built     how it is built, for the project page
export const WORK_UPDATED = "2026-11-29";

export const WORK = [
  {
    slug: "ips-erp",
    name: "IPS ERP",
    client: "IPS Business School",
    industry: "Education",
    kind: "University ERP",
    status: "LIVE · IN DAILY USE",
    tone: "live",
    cardTitle: "IPS ERP: the university ERP for IPS Business School",
    summary:
      "Attendance, marks, placements and career guidance for MBA, BBA and BCA students, in one system that works on any phone.",
    facts: [
      { value: "3", label: "Programmes, one system" },
      { value: "75%", label: "Attendance warning line" },
      { value: "72", label: "Question career test" },
    ],
    shot: {
      src: "/photos/work-ips-erp.jpg",
      alt: "IPS ERP home screen: one platform for attendance, academics and career trajectory",
    },
    link: { href: "https://www.ips-erp.app/", label: "Open the live app" },
    chip: "erp",
    services: ["custom-erp-software", "mobile-app-development", "web-application-development"],
    metaTitle: "IPS ERP: University ERP for a Business School",
    metaDescription:
      "How we built IPS ERP for IPS Business School: attendance with 75% alerts, marks, placements and a career test, in one app that works on any phone.",
    titleLead: "A university ERP for",
    titleAccent: "IPS Business School",
    lead: "IPS ERP runs the everyday academic work of IPS Business School: attendance, marks, placements and career guidance for its MBA, BBA and BCA programmes. Students, faculty and the placement cell each have their own portal.",
    modules: [
      {
        title: "Student portal",
        text: "Daily attendance, published semester marks, placement drives, a resume builder and the academic calendar.",
      },
      {
        title: "Faculty & staff portal",
        text: "A one-tap lecture register, marks publishing, a lecture planner and leave approvals.",
      },
      {
        title: "Placement cell",
        text: "Every company drive in one pipeline: registration, shortlisting, group discussion and technical panel scores, through to the offer.",
      },
      {
        title: "Career assessment",
        text: "A 72-question test that matches each student to one of 16 personality types, with guidance notes for counsellors.",
      },
      {
        title: "Fair attendance",
        text: "Approved leave and national holidays are left out of the count, and students see a warning before they drop below 75%.",
      },
      {
        title: "Marks you can trust",
        text: "Marks stay in draft until they are published, and transcripts, print-outs and student screens all use the same figures.",
      },
    ],
    built: [
      "Installs like an app on any phone, straight from the browser.",
      "Large, easy tap targets and pages that do not jump while they load.",
      "Each institute's data is kept separate, and every session is protected.",
    ],
  },
  {
    slug: "doorbeen-catering-erp",
    name: "Doorbeen",
    client: "Doorbeen",
    industry: "Catering",
    kind: "Catering ERP",
    status: "CLIENT PROJECT · 2026",
    tone: "client",
    cardTitle: "Doorbeen: a catering ERP for three branches",
    summary:
      "Plans every event from the first enquiry to the last plate: menus, recipes, quotations, purchasing, stock and payments for each branch.",
    facts: [
      { value: "3", label: "Branches, one login" },
      { value: "P&L", label: "Money in and out, per branch" },
      { value: "Photos", label: "Of every completed event" },
    ],
    shot: {
      src: "/photos/work-doorbeen.jpg",
      alt: "Doorbeen sign-in screen listing the DB Outdoors, Flatbreads and Roti Rasta Aur Jaipur branches",
    },
    link: null,
    chip: "erp",
    services: ["custom-erp-software", "web-application-development"],
    metaTitle: "Doorbeen: Catering ERP for Three Branches",
    metaDescription:
      "The catering ERP we built for Doorbeen: events, menus, recipes, quotations, purchasing, stock and payments for three branches, all from one login.",
    titleLead: "A catering ERP for",
    titleAccent: "Doorbeen",
    lead: "Doorbeen caters under three names: DB Outdoors, Flatbreads and Roti Rasta Aur Jaipur. We built one system that plans every event, from the first enquiry to the last plate, while each branch keeps its own menus, stock and accounts.",
    modules: [
      {
        title: "Events & orders",
        text: "Every event and order in one place, from the first enquiry to the final payment.",
      },
      {
        title: "Menus & recipes",
        text: "Menus for each branch and a recipe book for the kitchen.",
      },
      {
        title: "Quotations",
        text: "Quotations prepared and kept in the same system as everything else.",
      },
      {
        title: "Purchasing & stock",
        text: "Purchasing and inventory for each branch, with every vendor on record.",
      },
      {
        title: "People & vehicles",
        text: "The staff, vehicles and event setups each branch works with.",
      },
      {
        title: "Checklists",
        text: "Checklists, so nothing is forgotten on the day.",
      },
      {
        title: "Dashboard",
        text: "Completed and upcoming events, money received and spent, and photos and videos from every completed event.",
      },
      {
        title: "Branches & access",
        text: "Staff choose their branch after signing in, and only an administrator can create accounts.",
      },
    ],
    built: [
      "One login for all three branches, with each branch's records kept apart.",
      "No public sign-up: accounts are created by Doorbeen's administrator.",
      "Branded for Doorbeen and built by Zevo Technologies.",
    ],
  },
  {
    slug: "restaurant-ordering-billing",
    name: "Restaurant ordering & billing",
    client: "Our own product",
    industry: "Restaurants",
    kind: "Restaurant SaaS",
    status: "OUR PRODUCT · READY TO USE",
    tone: "product",
    cardTitle: "Restaurant ordering & billing: our own SaaS",
    summary:
      "Guests order from a QR menu, the kitchen sees each order instantly, and the bill is GST-ready, on any phone, tablet or PC.",
    facts: [
      { value: "<5 s", label: "Order to kitchen" },
      { value: "~10 min", label: "To set up a restaurant" },
      { value: "3", label: "Ways to pay: UPI, card, cash" },
    ],
    shot: {
      src: "/photos/work-restaurant.jpg",
      alt: "Restaurant platform home screen: run your whole restaurant from one screen",
    },
    link: null,
    chip: "webapp",
    services: ["web-application-development"],
    metaTitle: "Restaurant QR Ordering & GST Billing System",
    metaDescription:
      "Our restaurant SaaS: QR menu and self-ordering, a live kitchen screen, GST billing, UPI, card and cash payments, and day-end reports on any device.",
    titleLead: "A restaurant system that runs on",
    titleAccent: "one screen",
    lead: "Our own restaurant platform replaces the POS, the kitchen printer chaos and the spreadsheets with one simple system. Guests order from their table, the kitchen sees it live, and billing is GST-ready.",
    modules: [
      {
        title: "QR menu & self-ordering",
        text: "Guests scan, browse and order from their seat, with no app to install.",
      },
      {
        title: "Live kitchen board",
        text: "Every order appears on the kitchen screen in real time and prints a kitchen ticket.",
      },
      {
        title: "GST billing",
        text: "Tax-compliant invoices with split payments, discounts and round-off.",
      },
      {
        title: "UPI, card & cash",
        text: "Every payment recorded and reconciled in one place.",
      },
      {
        title: "Sales & reports",
        text: "A day-end Z-report, best-selling items and revenue trends.",
      },
      {
        title: "Any device",
        text: "Runs on a phone, a tablet or the counter PC your staff already use.",
      },
    ],
    built: [
      "A new restaurant can load a sample menu in one tap and print its table QR codes.",
      "Each restaurant's data is kept apart from every other.",
      "Ready for restaurants today: ask us for a demo.",
    ],
  },
  {
    slug: "agarwal-hospital-website",
    name: "Agarwal Hospital",
    client: "Agarwal Hospital, Hanumangarh",
    industry: "Healthcare",
    kind: "Hospital website",
    status: "WEBSITE · HEALTHCARE",
    tone: "website",
    cardTitle: "Agarwal Hospital: a website in English and Hindi",
    summary:
      "A bilingual website for an acupuncture and dental hospital: doctor profiles, treatments, a clear care journey and one-tap WhatsApp booking.",
    facts: [
      { value: "2", label: "Languages: English & Hindi" },
      { value: "1 tap", label: "To book on WhatsApp" },
      { value: "2", label: "Specialists profiled" },
    ],
    shot: {
      src: "/photos/work-agarwal-hospital.jpg",
      alt: "Agarwal Hospital website home page with its Book an Appointment button",
    },
    link: { href: "https://agarwalhospital.vercel.app/", label: "Visit the website" },
    chip: "interactive",
    services: ["interactive-web-experiences"],
    metaTitle: "Agarwal Hospital: Bilingual Hospital Website",
    metaDescription:
      "The website we designed for Agarwal Hospital in Hanumangarh: English and Hindi, doctor profiles, acupuncture and dental care, and WhatsApp booking.",
    titleLead: "A bilingual website for",
    titleAccent: "Agarwal Hospital",
    lead: "Agarwal Hospital in Hanumangarh offers acupuncture and dental care. Its website explains both clearly, in English and Hindi, and turns a visit into a booked appointment with one tap on WhatsApp.",
    modules: [
      {
        title: "English & Hindi",
        text: "Every page switches language in one tap.",
      },
      {
        title: "Doctor profiles",
        text: "Each specialist with their qualifications and the care they provide.",
      },
      {
        title: "Treatments explained",
        text: "Conditions treated with acupuncture, and dental care from prevention to surgery.",
      },
      {
        title: "Care journey",
        text: "Four simple steps, from the first consultation to follow-up.",
      },
      {
        title: "Book in one tap",
        text: "A WhatsApp button opens a ready-made appointment message, with the phone number, timings and address always in view.",
      },
      {
        title: "Questions answered",
        text: "A clear FAQ for what patients ask most.",
      },
    ],
    built: [
      "Designed for phones first.",
      "A skip link and clear headings, so it works with screen readers.",
      "Address, timings and a map link at the top of the page.",
    ],
  },
];

export const getWork = (slug) => WORK.find((project) => project.slug === slug) || null;

// The projects that serve as proof for one service page
export const workFor = (serviceSlug) => WORK.filter((project) => project.services.includes(serviceSlug));
