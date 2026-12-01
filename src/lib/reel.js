// The product films shown in "Our work" on the home page, one per project.
// `work` is the project a film belongs to (lib/work.js); its card shows the
// film in place of the project's still.
//
// Until a film exists, the card shows `poster`, a still of the product. To
// add a film:
//   video:      { desktop: "/video/<name>.mp4" }
//               (a `mobile` cut, "/video/<name>-tall.mp4", can be added too;
//               the cards are landscape, so they play the desktop file)
//   poster:     the still shown before the film starts (an image in public/)
//   uploadDate: the day the film went up, as "YYYY-MM-DD". Once a film has a
//               video and this date, it is described to search engines, so it
//               can appear in Google's video results.
//   caption:    one line saying what the film shows (used for search engines)
//   kicker:     the label on the card, over the film
// The films live in the public/video folder.
export const REEL = [
  {
    id: "0",
    work: "ips-erp",
    kicker: "01 // EDUCATION",
    title: "IPS ERP",
    caption: "University ERP for IPS Business School: attendance, marks and placements on any phone.",
    video: null,
    poster: "/photos/work-ips-erp.jpg",
    uploadDate: "",
  },
  {
    id: "1",
    work: "doorbeen-catering-erp",
    kicker: "02 // CATERING",
    title: "Doorbeen",
    caption: "Catering ERP: events, menus, stock and payments across three branches.",
    video: null,
    poster: "/photos/work-doorbeen.jpg",
    uploadDate: "",
  },
  {
    id: "2",
    work: "restaurant-ordering-billing",
    kicker: "03 // RESTAURANTS",
    title: "Restaurant system",
    caption: "From QR menu to kitchen screen to GST bill, in one flow.",
    video: null,
    poster: "/photos/work-restaurant.jpg",
    uploadDate: "",
  },
  {
    id: "3",
    work: "agarwal-hospital-website",
    kicker: "04 // HEALTHCARE",
    title: "Agarwal Hospital",
    caption: "A website in English and Hindi, with WhatsApp booking.",
    video: null,
    poster: "/photos/work-agarwal-hospital.jpg",
    uploadDate: "",
  },
];
