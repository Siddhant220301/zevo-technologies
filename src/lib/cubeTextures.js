import * as THREE from "three";

const SLOT_ROUGHNESS_BY_ID = {
  glass: 0.08,
  klein: 0.22,
  obsidian: 0.14,
  chrome: 0.06,
  vermilion: 0.24,
  gold: 0.26,
};

const SLOT_METALNESS_BY_ID = {
  obsidian: 0.2,
  chrome: 1,
};

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitTextSize(ctx, text, initialPx, maxWidth, fontBuilder) {
  let size = initialPx;
  ctx.font = fontBuilder(size);
  while (size > 22 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = fontBuilder(size);
  }
  return size;
}

/**
 * Creates a cached two-layer CanvasTexture controller for one face of the central 3D cube.
 * Static typography, gradients, borders, and pips are painted once into an offscreen buffer;
 * dynamic equalizer ticks blit only the small readout band instead of redrawing the whole texture.
 */
export function createBigDieFaceController(spec, opts = {}, renderer, fonts = {}) {
  const {
    texSize = 1024,
    signatureText = "ZEVO.TECH // DIGITAL STUDIO",
    facePrefix = "FACE //",
    showPips = true,
    showLiveBars = true,
  } = opts;

  const MONO = fonts.mono || "monospace";
  const SANS = fonts.sans || "sans-serif";
  const gridScale = texSize / 512;

  const baseCanvas = document.createElement("canvas");
  baseCanvas.width = texSize;
  baseCanvas.height = texSize;
  const baseCtx = baseCanvas.getContext("2d");

  const canvas = document.createElement("canvas");
  canvas.width = texSize;
  canvas.height = texSize;
  const ctx = canvas.getContext("2d");

  const isLightFace = String(spec.bg1 || "").toUpperCase() === "#FFFFFF";

  const paintStaticLayer = () => {
    baseCtx.setTransform(gridScale, 0, 0, gridScale, 0, 0);
    baseCtx.clearRect(0, 0, 512, 512);

    const grad = baseCtx.createLinearGradient(0, 0, 512, 512);
    grad.addColorStop(0, spec.bg1 || "#0A1226");
    grad.addColorStop(1, spec.bg2 || "#142852");
    baseCtx.fillStyle = grad;
    baseCtx.fillRect(0, 0, 512, 512);

    baseCtx.strokeStyle = spec.accent || "#38BDF8";
    baseCtx.lineWidth = 14;
    baseCtx.strokeRect(18, 18, 476, 476);

    baseCtx.strokeStyle = spec.line || spec.accent || "#2563EB";
    baseCtx.lineWidth = 2.5;
    baseCtx.strokeRect(34, 34, 444, 444);

    baseCtx.strokeStyle = isLightFace ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.2)";
    baseCtx.lineWidth = 2;
    baseCtx.beginPath();
    baseCtx.moveTo(34, 138);
    baseCtx.lineTo(478, 138);
    baseCtx.moveTo(34, 385);
    baseCtx.lineTo(478, 385);
    baseCtx.stroke();

    baseCtx.fillStyle = spec.accent || "#38BDF8";
    baseCtx.font = `700 30px ${MONO}`;
    baseCtx.fillText(`${facePrefix}${spec.id || "01"}`, 48, 88);

    if (showPips) {
      const pipCount = Math.min(6, Math.max(0, Number(spec.pips ?? 1)));
      for (let i = 0; i < pipCount; i += 1) {
        const px = 435 - (i % 3) * 32;
        const py = 66 + Math.floor(i / 3) * 30;
        baseCtx.beginPath();
        baseCtx.arc(px, py, 10, 0, Math.PI * 2);
        baseCtx.fillStyle = spec.accent || "#38BDF8";
        baseCtx.fill();
      }
    }

    const titleText = String(spec.title || "ZEVO");
    baseCtx.fillStyle = spec.textColor || "#FFFFFF";
    fitTextSize(baseCtx, titleText, 52, 416, (s) => `800 ${s}px ${SANS}`);
    baseCtx.fillText(titleText, 48, 255);

    const subText = String(spec.sub || "");
    baseCtx.fillStyle = spec.accent || "#38BDF8";
    fitTextSize(baseCtx, subText, 24, 416, (s) => `700 ${s}px ${MONO}`);
    baseCtx.fillText(subText, 48, 305);

    if (signatureText) {
      baseCtx.fillStyle = isLightFace ? "#475569" : "rgba(255,255,255,0.72)";
      fitTextSize(baseCtx, signatureText, 18, 416, (s) => `600 ${s}px ${MONO}`);
      baseCtx.fillText(signatureText, 48, 445);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(baseCanvas, 0, 0);
  };

  const paintBarsOnly = (time, fullRedraw = false) => {
    if (!showLiveBars) return;
    if (fullRedraw) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(baseCanvas, 0, 0);
    } else {
      // Only restore the small horizontal equalizer strip (y = 324..382, x = 40..330 in 512 grid)
      const sx = Math.floor(40 * gridScale);
      const sy = Math.floor(324 * gridScale);
      const sw = Math.ceil(296 * gridScale);
      const sh = Math.ceil(58 * gridScale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(baseCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
    }

    ctx.setTransform(gridScale, 0, 0, gridScale, 0, 0);
    const t = time === undefined ? 0.8 : time;
    ctx.fillStyle = spec.accent || "#38BDF8";
    const pips = Number(spec.pips ?? 1);

    if (pips % 2 === 1) {
      for (let i = 0; i < 9; i += 1) {
        const h = 10 + 26 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 0.9));
        ctx.globalAlpha = 0.55 + 0.45 * (h / 36);
        ctx.fillRect(48 + i * 22, 372 - h, 13, h);
      }
    } else {
      for (let i = 0; i < 12; i += 1) {
        const pulse = Math.max(0, 1 - Math.abs(((t * 5) % 14) - i) / 2.5);
        ctx.globalAlpha = 0.25 + 0.75 * pulse;
        ctx.beginPath();
        ctx.arc(56 + i * 20, 352, 4 + 4 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  };

  paintStaticLayer();
  paintBarsOnly(0.8, true);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  return {
    spec,
    tex,
    repaintStaticAndBars: (time = 0.8) => {
      paintStaticLayer();
      paintBarsOnly(time, true);
      tex.needsUpdate = true;
    },
    tickBars: (time) => {
      if (!showLiveBars) return;
      paintBarsOnly(time, false);
      tex.needsUpdate = true;
    },
    dispose: () => {
      tex.dispose();
    },
  };
}

/**
 * Generates shared cached CanvasTextures for small satellite cubes when `showTextOnCubes` is enabled.
 */
export function createSmallCubeTextureCache(palette = [], showText = false, fonts = {}) {
  const cache = new Map();
  if (!showText) return { getForSlot: () => null, disposeAll: () => {} };

  const MONO = fonts.mono || "monospace";

  const getForSlot = (slot) => {
    const label = String(slot?.labelText || "").trim();
    if (!label) return null;
    const key = `${slot.color}|${slot.emissive}|${slot.finish}|${label}`;
    if (cache.has(key)) return cache.get(key);

    const size = 256;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    ctx.fillStyle = slot.color || "#1E3AFF";
    ctx.fillRect(0, 0, size, size);

    const lumHex = String(slot.color || "#1E3AFF").replace("#", "");
    const r = parseInt(lumHex.slice(0, 2) || "30", 16);
    const g = parseInt(lumHex.slice(2, 4) || "58", 16);
    const b = parseInt(lumHex.slice(4, 6) || "255", 16);
    const bright = (r * 299 + g * 587 + b * 114) / 1000 > 155;
    const fg = bright ? "#090A0F" : "#FFFFFF";

    ctx.strokeStyle = bright ? "rgba(9,10,15,0.22)" : "rgba(255,255,255,0.28)";
    ctx.lineWidth = 6;
    drawRoundedRect(ctx, 18, 18, 220, 220, 22);
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let fontSize = label.length <= 2 ? 96 : label.length <= 4 ? 64 : 44;
    ctx.font = `800 ${fontSize}px ${MONO}`;
    while (fontSize > 24 && ctx.measureText(label).width > 188) {
      fontSize -= 4;
      ctx.font = `800 ${fontSize}px ${MONO}`;
    }
    ctx.fillText(label, 128, 132);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    cache.set(key, tex);
    return tex;
  };

  const disposeAll = () => {
    cache.forEach((tex) => tex.dispose());
    cache.clear();
  };

  return { getForSlot, disposeAll };
}

export function createSmallCubeMaterial(slot, glowIntensity = 0.06, mapTex = null, lightweight = false) {
  const finish = slot?.finish || "ceramic";
  const roughness =
    SLOT_ROUGHNESS_BY_ID[slot?.id] ??
    (finish === "chrome" ? 0.06 : finish === "glass" ? 0.08 : finish === "matte" ? 0.72 : 0.22);
  const metalness =
    SLOT_METALNESS_BY_ID[slot?.id] ?? (finish === "chrome" ? 1 : finish === "matte" ? 0.05 : 0);
  const opacity = finish === "glass" ? Number(slot?.opacity ?? 0.5) : 1;
  const transparent = opacity < 0.99;

  if (lightweight) {
    return new THREE.MeshStandardMaterial({
      color: mapTex ? "#FFFFFF" : slot?.color || "#1E3AFF",
      map: mapTex || null,
      roughness,
      metalness,
      emissive: new THREE.Color(slot?.emissive || slot?.color || "#1E3AFF"),
      emissiveIntensity: glowIntensity,
      transparent,
      opacity,
    });
  }

  return new THREE.MeshPhysicalMaterial({
    color: mapTex ? "#FFFFFF" : slot?.color || "#1E3AFF",
    map: mapTex || null,
    roughness,
    metalness,
    clearcoat: metalness >= 0.95 || finish === "matte" ? 0 : 1,
    clearcoatRoughness: 0.08,
    emissive: new THREE.Color(slot?.emissive || slot?.color || "#1E3AFF"),
    emissiveIntensity: glowIntensity,
    transparent,
    opacity,
  });
}
