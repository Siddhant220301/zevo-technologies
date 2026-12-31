import { HINGE, KEYBOARD, LAPTOP, TABLET, buildLaptopMesh, buildTabletMesh } from "./deviceGeometry.js";
import { LAPTOP_FRAGMENT, TABLET_FRAGMENT } from "./deviceShaders.js";

// What PhoneRenderer needs to draw the tablet and the laptop. Loaded only when
// one of them is switched on (Admin → Theme → Phone).

// The keyboard deck, drawn once at 2.5 px per unit. Red: the black bed and its
// keys. Green: what is printed on them. Blue: how light a black part is (keys
// stand a little out of their bed), or how much a part of the metal is shaded
// (speaker holes, the line round the trackpad).
const DETAIL = 2.5;

function drawDeck() {
  const { W, D } = LAPTOP;
  const canvas = document.createElement("canvas");
  canvas.width = W * DETAIL;
  canvas.height = D * DETAIL;
  const ctx = canvas.getContext("2d");
  ctx.scale(DETAIL, DETAIL);
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, W, D);
  const box = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  };

  const { UNIT, GAP, TOP, ROWS, PAD, BED, SPEAKER } = KEYBOARD;
  const wide = UNIT * 14.5 - GAP;
  const tall = ROWS.reduce((sum, row) => sum + row.h, 0) - GAP;
  const left = (W - wide) / 2;

  // The bed
  ctx.fillStyle = "rgb(255,0,26)";
  box(left - BED, TOP - BED, wide + BED * 2, tall + BED * 2, 9);
  ctx.fill();

  let y = TOP;
  ROWS.forEach((row) => {
    let x = left;
    row.keys.forEach(([units, print]) => {
      const w = units * UNIT - GAP;
      const h = row.h - GAP;
      // Each key catches a little light along its upper edge
      const cap = ctx.createLinearGradient(0, y, 0, y + h);
      cap.addColorStop(0, "rgb(255,0,150)");
      cap.addColorStop(0.12, "rgb(255,0,104)");
      cap.addColorStop(1, "rgb(255,0,84)");
      ctx.fillStyle = cap;
      box(x, y, w, h, 4.4);
      ctx.fill();
      if (print) {
        const word = print.length > 1;
        ctx.fillStyle = "rgb(255,235,84)";
        ctx.font = `400 ${word ? 5.6 : 9.4}px "Helvetica Neue", Arial, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(print, x + w / 2, y + h / 2 + 0.5);
      }
      x += units * UNIT;
    });
    y += row.h;
  });

  // Speakers: fine rows of holes, as tall as the keyboard
  ctx.fillStyle = "rgb(0,0,205)";
  [left - BED - SPEAKER.AWAY - SPEAKER.W, left + wide + BED + SPEAKER.AWAY].forEach((from) => {
    for (let sy = TOP - BED + 2; sy < TOP + tall + BED - 1; sy += 3) {
      for (let sx = from + (Math.round(sy) % 2 ? 1.5 : 0); sx < from + SPEAKER.W; sx += 3) {
        ctx.beginPath();
        ctx.arc(sx, sy, 0.86, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });

  // Trackpad: only its hairline shows
  ctx.strokeStyle = "rgb(0,0,120)";
  ctx.lineWidth = 1;
  box((W - PAD.W) / 2, D - PAD.BOTTOM - PAD.H, PAD.W, PAD.H, PAD.R);
  ctx.stroke();
  // The notch to open the lid with
  ctx.fillStyle = "rgb(0,0,120)";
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
