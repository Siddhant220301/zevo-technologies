import { HINGE, KEYBOARD, LAPTOP, TABLET, buildLaptopMesh, buildTabletMesh } from "./deviceGeometry.js";
import { LAPTOP_FRAGMENT, TABLET_FRAGMENT } from "./deviceShaders.js";

// What PhoneRenderer needs to draw the tablet and the laptop. Loaded only when
// one of them is switched on (Admin → Theme → Phone).

// The keyboard deck, drawn once at 2 px per unit. Red: keys. Green: what is
// printed on them. Blue: shading (the dip round each key, the trackpad edge).
function drawDeck() {
  const { W, D } = LAPTOP;
  const canvas = document.createElement("canvas");
  canvas.width = W * 2;
  canvas.height = D * 2;
  const ctx = canvas.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, D);
  ctx.globalCompositeOperation = "lighter";
  const box = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };

  const { UNIT, GAP, TOP, ROWS, PAD } = KEYBOARD;
  const left = (W - UNIT * 14.5) / 2;
  const tall = ROWS.reduce((sum, row) => sum + row.h, 0);
  // The keyboard sits a little lower than the deck
  ctx.filter = "blur(2.5px)";
  ctx.fillStyle = "rgb(0,0,120)";
  box(left - 3, TOP - 3, UNIT * 14.5 + 6 - GAP, tall + 6 - GAP, 8);
  ctx.fill();
  ctx.filter = "none";

  let y = TOP;
  ROWS.forEach((row) => {
    let x = left;
    row.keys.forEach(([units, print]) => {
      const w = units * UNIT - GAP;
      const h = row.h - GAP;
      ctx.fillStyle = "rgb(0,0,150)";
      box(x - 1.1, y - 1.1, w + 2.2, h + 2.2, 5.6);
      ctx.fill();
      // Keys cover their own dip
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = "rgb(255,0,0)";
      box(x, y, w, h, 4.6);
      ctx.fill();
      if (print) {
        const word = print.length > 1;
        ctx.fillStyle = "rgb(255,255,0)";
        ctx.font = `500 ${word ? 7 : 11.5}px "Helvetica Neue", Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(print, x + w / 2, y + h / 2 + 0.5);
      }
      ctx.globalCompositeOperation = "lighter";
      x += units * UNIT;
    });
    y += row.h;
  });

  // Trackpad: only its hairline shows
  ctx.strokeStyle = "rgb(0,0,150)";
  ctx.lineWidth = 1.2;
  box((W - PAD.W) / 2, D - PAD.BOTTOM - PAD.H, PAD.W, PAD.H, PAD.R);
  ctx.stroke();
  // The notch to open the lid with
  ctx.fillStyle = "rgb(0,0,110)";
  box(W / 2 - 42, D - 3.4, 84, 8, 4);
  ctx.fill();
  return canvas;
}

export const KITS = {
  tablet: {
    build: buildTabletMesh,
    fragment: TABLET_FRAGMENT,
    size: { W: TABLET.W, H: TABLET.H, T: TABLET.T },
  },
  laptop: {
    build: buildLaptopMesh,
    fragment: LAPTOP_FRAGMENT,
    art: drawDeck,
    size: { W: LAPTOP.W, H: LAPTOP.D, T: LAPTOP.BASE_T },
    hinge: HINGE,
    // Corners its shadow is worked out from, each in its own part's space
    base: [-1, 1].flatMap((sx) => [-1, 1].map((sz) => [(sx * LAPTOP.W) / 2, LAPTOP.DECK_Y + 6, (sz * LAPTOP.D) / 2])),
    lid: [-1, 1].flatMap((sx) => [-LAPTOP.D, 0].map((y) => [(sx * LAPTOP.W) / 2, y, 0])),
  },
};
