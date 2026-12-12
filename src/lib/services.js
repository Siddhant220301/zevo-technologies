// The six things the studio builds, one entry per service page.
//
// To add a service: add an entry here, and copy one of the small route files
// in app/services/<slug>/page.js under the new slug. The page, its title and
// description, its structured data and its sitemap entry all come from the
// entry. `face` is the matching face of the 3D die and `chip` the matching
// chip in the enquiry form. `titleLead`, `titleAccent` and `titleTail`
// together make the page heading. Real projects that use a service are listed
// on its page automatically (see `services` in lib/work.js).
//
// Promises that apply to every project (pricing, timing, ownership) live in
// PROJECT_STEPS and the home page FAQ, not in each service, so they are not
// repeated six times.
export const SERVICES_UPDATED = "2026-11-29";

export const SERVICES = [
  {
    slug: "custom-erp-software",
    chip: "erp",
    face: 0,
    code: "01 // CUSTOM ERP",
    name: "Custom ERP Software",
    titleLead: "Custom ERP software, built around how your business",
    titleAccent: "runs",
    metaTitle: "Custom ERP Software Development in India",
    metaDescription:
      "Custom ERP software for stock, GST billing, attendance and reports, built around how you work. See the ERPs we built for a business school and a caterer.",
    lead: "We build ERP software for businesses that have outgrown spreadsheets and rented tools. Stock, billing, people and reports live in one system made for the way you work.",
    body: [
      "Most ERP software is made for an average business, so your team ends up changing how it works to fit the software. A custom ERP starts from your process instead: your forms, your approvals, your reports. Your staff get screens that make sense from day one.",
      "We have built ERPs for very different businesses. IPS ERP runs attendance, marks and placements for a business school, and the Doorbeen ERP plans catering events across three branches.",
    ],
    includes: [
      {
        title: "Stock & purchasing",
        text: "Live stock across branches and warehouses, purchase orders from what is running low, and barcode scanning.",
      },
      {
        title: "Billing & GST",
        text: "Quotations, GST invoices with IRN and QR codes, e-way bills and payment tracking.",
      },
      {
        title: "People & attendance",
        text: "Attendance, shifts, leave approvals and payroll with PF and ESIC.",
      },
      {
        title: "Dashboards & reports",
        text: "The numbers that matter on one screen, and a daily summary on WhatsApp.",
      },
    ],
    fit: [
      "Stock, orders and invoices sit in spreadsheets that never agree.",
      "You pay for every user, every month, for software your team avoids.",
      "Your way of working does not fit the screens a ready-made ERP gives you.",
    ],
    faqs: [
      {
        q: "Can one ERP run several branches?",
        a: "Yes. The Doorbeen ERP runs three branches from one login, and each branch keeps its own menus, stock and accounts.",
      },
      {
        q: "Is the billing GST compliant?",
        a: "Yes. Invoices can carry IRN and QR codes, and e-way bills can be created for every dispatch.",
      },
      {
        q: "Can you bring in our existing data?",
        a: "Yes. Existing records such as stock lists, customer lists or student rosters are imported before you go live, so nobody types them in again.",
      },
    ],
  },
  {
    slug: "interactive-web-experiences",
    chip: "interactive",
    face: 1,
    code: "02 // WEBSITES",
    name: "Websites & 3D Experiences",
    titleLead: "Websites that turn visitors into",
    titleAccent: "enquiries",
    metaTitle: "Website Design & Interactive 3D Experiences",
    metaDescription:
      "Fast business websites in English and Hindi, and interactive 3D product showcases that run in the browser. See the hospital website we designed.",
    lead: "We design and build fast business websites, from a hospital's site in English and Hindi to interactive 3D and live product showcases.",
    body: [
      "A website has one job: help the right visitor take the next step, whether that is booking an appointment, sending an enquiry or buying a product. We keep pages simple, quick and easy to read on a phone.",
      "When a product needs to be seen from every side, we go further: 3D viewers and configurators that run straight in the browser, with nothing to install.",
    ],
    includes: [
      {
        title: "Business websites",
        text: "Clear pages for your services, people and prices, built to bring in calls and enquiries.",
      },
      {
        title: "English & Hindi",
        text: "Sites that switch language in one tap, like the Agarwal Hospital website.",
      },
      {
        title: "3D showcases",
        text: "Products customers can turn, zoom and configure in the browser.",
      },
      {
        title: "Ready for Google",
        text: "Fast pages, clean structure and share images, so search results and WhatsApp previews show you well.",
      },
    ],
    fit: [
      "Your website is slow, dated or hard to use on a phone.",
      "Customers ask the same questions every time before they call.",
      "Your product needs to be seen from every angle before people buy.",
    ],
    faqs: [
      {
        q: "Can the website be in Hindi as well as English?",
        a: "Yes. The Agarwal Hospital website switches between English and Hindi in one tap.",
      },
      {
        q: "Can visitors book or enquire on WhatsApp?",
        a: "Yes. A button can open WhatsApp with a ready-made message, so the visitor only has to press send.",
      },
      {
        q: "Do 3D experiences work on phones?",
        a: "Yes. They are built to stay smooth on phones as well as computers, with nothing to install.",
      },
    ],
  },
  {
    slug: "whatsapp-workflow-automation",
    chip: "automation",
    face: 2,
    code: "03 // WHATSAPP",
    name: "WhatsApp & Workflow Automation",
    titleLead: "WhatsApp automation that does the",
    titleAccent: "routine",
    titleTail: "work",
    metaTitle: "WhatsApp Automation for Business",
    metaDescription:
      "Automatic WhatsApp order updates, reminders, dispatch alerts and daily business summaries, built around how your business already works.",
    lead: "We automate the messages and paperwork your team repeats every day: order updates, reminders, dispatch alerts and the daily numbers.",
    body: [
      "A lot of time goes into telling people what just happened: the order is confirmed, the delivery has left, today's sales are in. These messages are the same every day, so they can send themselves.",
      "We build automation into new software or connect it to the system you use now, so your team stops copying information from one place to another.",
    ],
    includes: [
      {
        title: "Order & delivery updates",
        text: "Customers get every update on WhatsApp without anyone typing it.",
      },
      {
        title: "Reminders",
        text: "Payment, appointment and renewal reminders that go out on time.",
      },
      {
        title: "Daily summary",
        text: "Owners get the day's sales, pending work and low-stock alerts every evening.",
      },
      {
        title: "Paperwork",
        text: "Routine documents are read and filed automatically instead of by hand.",
      },
    ],
    fit: [
      "Your team sends the same updates by hand every day.",
      "You wait for someone to put together the day's numbers.",
      "Staff re-type information from one system into another.",
    ],
    faqs: [
      {
        q: "Can it work with our ERP?",
        a: "Yes. Alerts and summaries can come straight from your ERP, for example a low-stock alert or the evening sales summary.",
      },
      {
        q: "Do our customers need to install anything?",
        a: "No. Messages arrive in the WhatsApp they already use.",
      },
    ],
  },
  {
    slug: "motion-design",
    chip: "motion",
    face: 3,
    code: "04 // FILMS",
    name: "Product Films & Motion Design",
    // No client project yet: the proof is our own products, shown in motion
    // in "Our work" on the home page
    proofLink: { href: "/#cases", label: "SEE OUR PRODUCTS IN MOTION" },
    titleLead: "Product films that show what your product",
    titleAccent: "does",
    metaTitle: "Product Videos & Motion Design",
    metaDescription:
      "Short product films, explainer videos and motion graphics that show what your product does in seconds, for your website, ads or a launch.",
    lead: "We make short product films, explainers and motion graphics that show what your product does in seconds, not paragraphs.",
    body: [
      "Some things are easier to show than to explain. A 20-second film can walk a customer through your app, turn a list of features into a story, or give a launch the entrance it deserves.",
      "We make films for our own software too, shown with each project in Our Work on our home page. Because we also build software, our films show real screens and real workflows, not stock footage.",
    ],
    includes: [
      {
        title: "Product films",
        text: "A short, cinematic look at your product for your homepage, ads or a launch.",
      },
      {
        title: "Explainers",
        text: "Walkthroughs that show how your app or system works, step by step.",
      },
      {
        title: "Social clips",
        text: "Vertical cuts for Instagram, Reels and WhatsApp status.",
      },
      {
        title: "Website motion",
        text: "Animation built straight into your website, like the interactive device stage on our home page.",
      },
    ],
    fit: [
      "Your product is hard to explain in words alone.",
      "You need short videos for social media or ads.",
      "A launch needs more than a page of screenshots.",
    ],
    faqs: [
      {
        q: "Which formats do you deliver?",
        a: "Widescreen for websites and YouTube, and vertical versions for Instagram, Reels and WhatsApp.",
      },
      {
        q: "Can the film show our real software?",
        a: "Yes. We use real screens from your product, so customers see exactly what they will get.",
      },
    ],
  },
  {
    slug: "web-application-development",
    chip: "webapp",
    face: 4,
    code: "05 // WEB APPS",
    name: "Web Apps & SaaS",
    titleLead: "Web apps and SaaS products that are fast, simple and",
    titleAccent: "yours",
    metaTitle: "Web App & SaaS Development in India",
    metaDescription:
      "Web apps, customer portals, dashboards and complete SaaS products, fast on phones and computers. See the restaurant ordering and billing system we built.",
    lead: "We build web apps, customer portals, dashboards and complete SaaS products that open in any browser and stay quick on every device.",
    body: [
      "A web app is software your customers or staff open in a browser: an ordering system, a booking portal, a dashboard. It has to load quickly, work on a phone and keep up as you grow.",
      "Our own restaurant platform is an example. Guests order from a QR menu, the kitchen sees the order instantly and the bill is GST-ready, while each restaurant's data stays separate, so one system serves many businesses.",
    ],
    includes: [
      {
        title: "Customer portals",
        text: "Ordering, booking and account pages your customers can use on their phones.",
      },
      {
        title: "Staff tools & dashboards",
        text: "Clear screens for the people who run your business every day.",
      },
      {
        title: "SaaS products",
        text: "Platforms many businesses sign up to, with each one's data kept separate.",
      },
      {
        title: "Payments",
        text: "UPI, card and cash, recorded and reconciled in one place.",
      },
    ],
    fit: [
      "A process runs on spreadsheets, phone calls and email.",
      "Your current system is slow or only works on a desktop.",
      "You have an idea for a software product and need it built properly.",
    ],
    faqs: [
      {
        q: "Which technology do you use?",
        a: "Mostly Next.js and modern web standards, chosen for speed and simple hosting. The code is handed over in clean Git repositories.",
      },
      {
        q: "Can you build a complete SaaS product?",
        a: "Yes. Our restaurant platform is one: a restaurant signs up, loads its menu and starts taking orders, with its data kept apart from every other restaurant.",
      },
    ],
  },
  {
    slug: "mobile-app-development",
    chip: "mobile",
    face: 5,
    code: "06 // MOBILE",
    name: "Mobile Apps",
    titleLead: "Mobile apps for Android and iPhone, from",
    titleAccent: "one",
    titleTail: "build",
    metaTitle: "Mobile App Development for iOS & Android",
    metaDescription:
      "Apps for Android and iPhone from one codebase, and installable web apps that work on any phone, for field teams, students and customers.",
    lead: "We build mobile apps for Android and iPhone from a single codebase, and installable web apps that work on any phone without an app store.",
    body: [
      "One codebase means one app for both Android and iPhone, instead of two separate projects. Your field team and your customers get the same app, whichever phone they carry.",
      "Sometimes the app store is not needed at all. IPS ERP installs straight from the browser like an app, so students and staff use it on whatever phone they have.",
    ],
    includes: [
      {
        title: "Apps for field teams",
        text: "Attendance, orders and reports from the road, in step with the office.",
      },
      {
        title: "Customer apps",
        text: "Ordering, booking and account features in your customers' pockets.",
      },
      {
        title: "Installable web apps",
        text: "App-like web apps that install from the browser and run on any phone.",
      },
      {
        title: "Connected to your system",
        text: "The app and the ERP or web app behind it share the same data.",
      },
    ],
    fit: [
      "Your team works in the field and reports by phone calls or on paper.",
      "Customers ask for an app, not just a website.",
      "You do not want to pay for two separate apps.",
    ],
    faqs: [
      {
        q: "Do we have to publish on the app stores?",
        a: "Not always. An installable web app, like IPS ERP, works on any phone without the stores. When a store listing matters, we build for both Android and iPhone.",
      },
      {
        q: "Do you build for both Android and iPhone?",
        a: "Yes, from a single codebase, so both apps stay in step.",
      },
    ],
  },
];

export const getService = (slug) => SERVICES.find((service) => service.slug === slug) || null;

// The four steps every project follows. The home page and every service page
// show this one list.
export const PROJECT_STEPS = [
  {
    code: "01 // TALK",
    title: "Tell us the problem",
    text: "Share a short brief or book a call. You speak directly with the people who will build your software.",
  },
  {
    code: "02 // PLAN",
    title: "A fixed price per milestone",
    text: "We split the work into milestones. Each one has a clear scope and a fixed price in rupees, agreed before work starts.",
  },
  {
    code: "03 // BUILD",
    title: "Try it every two weeks",
    text: "A new working version reaches your test link every two weeks, so your team can use it and shape it early.",
  },
  {
    code: "04 // LAUNCH",
    title: "Go live, then it is yours",
    text: "We put it live and hand over the source code, the database and every login.",
  },
];
