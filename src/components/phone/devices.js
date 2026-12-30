// The devices the stage can show, one at a time. Admin → Theme → Phone picks
// which (`devices` in cube_config.phone); the smartphone alone is the default.

export const DEVICES = [
  { id: "phone", name: "Smartphone" },
  { id: "tablet", name: "Tablet" },
  { id: "laptop", name: "Laptop" },
];

// Always a usable list, in a fixed order, whatever was saved
export function pickDevices(wanted) {
  const list = DEVICES.map((d) => d.id).filter((id) => Array.isArray(wanted) && wanted.includes(id));
  return list.length > 0 ? list : ["phone"];
}

// Where each app is really used, best device first (in the order of PHONE_APPS;
// the last is the enquiry form, which a laptop's low screen has no room for)
const BEST = [
  ["laptop", "tablet", "phone"], // ERP
  ["laptop", "tablet", "phone"], // website
  ["phone", "tablet", "laptop"], // WhatsApp
  ["tablet", "laptop", "phone"], // product films
  ["tablet", "laptop", "phone"], // restaurant
  ["phone", "tablet", "laptop"], // field app
  ["phone", "tablet"], // enquiry form
];

export const deviceFor = (app, devices) => (BEST[app] || BEST[0]).find((id) => devices.includes(id)) || null;

export const nextDevice = (now, devices) => devices[(devices.indexOf(now) + 1) % devices.length];

// The room a device takes where it stands, turned as it is there (its own px)
const ROOM = { tablet: { w: 446, h: 726 }, laptop: { w: 684, h: 600 } };

// How large tablet and laptop are drawn compared with the phone in the same
// place: { tablet, laptop }, 1 = the phone's own scale
export function sizesBeside(phoneScale, width, height) {
  const size = (id, most) =>
    Math.max(0.2, Math.min(width / ROOM[id].w, height / ROOM[id].h, phoneScale * most)) / phoneScale;
  return { tablet: size("tablet", 1), laptop: size("laptop", 1.1) };
}

// The same in the page on phones and tablets, where a device stands almost
// straight and has the width of the screen
export const sizesInPage = (phoneScale, width, height) => ({
  tablet: sizesBeside(phoneScale, (width - 24) * 0.965, height).tablet,
  laptop: sizesBeside(phoneScale, width + 6, height).laptop,
});

// A laptop's hinge and screen, shared by its 3D body and its live HTML screen
export const LAPTOP_STANCE = {
  // Height of the keyboard deck, below the middle of the stage
  DECK_Y: 182,
  HINGE_Y: 180.5,
  HINGE_Z: -186,
  // Middle of the screen, measured from the hinge up the lid
  SCREEN_Y: -193.5,
  // Opening angle, in degrees
  OPEN: 109,
};

export const laptopScreenTransform = (lid) =>
  `translate3d(0, ${LAPTOP_STANCE.HINGE_Y}px, ${LAPTOP_STANCE.HINGE_Z}px) rotateX(${(lid - 90).toFixed(2)}deg) translateY(${LAPTOP_STANCE.SCREEN_Y}px)`;
