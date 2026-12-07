import { DEFAULT_DARK_TOKENS, DEFAULT_LIGHT_TOKENS } from "@/lib/cms/defaults";

// The theme CSS is written into a <style> tag on every page, so a value may
// only hold what a colour or gradient can contain. Anything else is replaced
// by the built-in value.
const SAFE_CSS_VALUE = /^[A-Za-z0-9#%(),.\s/+-]{1,240}$/;
const isSafeCssValue = (value) => typeof value === "string" && SAFE_CSS_VALUE.test(value.trim());

export function parseColorToRgba(input) {
  if (!input || typeof input !== "string") return null;
  const trimmed = input.trim();

  if (trimmed.startsWith("#")) {
    let hex = trimmed.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split("")
        .map((c) => c + c)
        .join("");
    }
    if (hex.length === 6 || hex.length === 8) {
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
      if ([r, g, b, a].every((n) => Number.isFinite(n))) {
        return { r, g, b, a };
      }
    }
    return null;
  }

  const match = trimmed.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i
  );
  if (match) {
    const r = Math.min(255, Math.max(0, Number(match[1])));
    const g = Math.min(255, Math.max(0, Number(match[2])));
    const b = Math.min(255, Math.max(0, Number(match[3])));
    const a = match[4] !== undefined ? Math.min(1, Math.max(0, Number(match[4]))) : 1;
    return { r, g, b, a };
  }
  return null;
}

export function withAlpha(color, alpha, fallback) {
  const parsed = parseColorToRgba(color);
  if (!parsed) return fallback || color;
  return `rgba(${Math.round(parsed.r)}, ${Math.round(parsed.g)}, ${Math.round(parsed.b)}, ${alpha})`;
}

export function lerpColorString(fromColor, toColor, t) {
  const clamped = Math.min(1, Math.max(0, t));
  const a = parseColorToRgba(fromColor);
  const b = parseColorToRgba(toColor);
  if (!a || !b) return clamped < 0.5 ? fromColor : toColor;
  const r = Math.round(a.r + (b.r - a.r) * clamped);
  const g = Math.round(a.g + (b.g - a.g) * clamped);
  const bl = Math.round(a.b + (b.b - a.b) * clamped);
  const al = Number((a.a + (b.a - a.a) * clamped).toFixed(3));
  if (al >= 0.999) {
    const toHex = (n) => n.toString(16).padStart(2, "0").toUpperCase();
    return `#${toHex(r)}${toHex(g)}${toHex(bl)}`;
  }
  return `rgba(${r}, ${g}, ${bl}, ${al})`;
}

function relativeLuminance({ r, g, b }) {
  const channel = (v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function getContrastRatio(fgColor, bgColor) {
  const fg = parseColorToRgba(fgColor);
  const bg = parseColorToRgba(bgColor);
  if (!fg || !bg) return null;
  // Blend translucent foreground over opaque background if needed
  const blend = (c, base, alpha) => Math.round(c * alpha + base * (1 - alpha));
  const effectiveFg =
    fg.a < 1
      ? { r: blend(fg.r, bg.r, fg.a), g: blend(fg.g, bg.g, fg.a), b: blend(fg.b, bg.b, fg.a) }
      : fg;
  const l1 = relativeLuminance(effectiveFg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

export function tokensToCssVarMap(tokens, isDark = false) {
  const base = isDark ? DEFAULT_DARK_TOKENS : DEFAULT_LIGHT_TOKENS;
  const t = Object.fromEntries(
    Object.entries({ ...base, ...(tokens || {}) }).map(([key, value]) => [
      key,
      isSafeCssValue(value) ? value.trim() : base[key],
    ])
  );

  return {
    "--bg-primary": t.bgPrimary,
    "--bg-secondary": t.bgSecondary,
    "--bg-tertiary": t.bgTertiary,
    "--bg-elevated": t.bgElevated,
    "--bg-glass": t.bgGlass,
    "--bg-glass-heavy": t.bgGlassHeavy,
    "--bg-glass-subtle": t.bgGlassSubtle,
    "--ink": t.inkPrimary,
    "--ink-secondary": t.inkSecondary,
    "--ink-muted": t.inkMuted,
    "--ink-light": t.inkLight,
    "--ink-subtle": t.inkSubtle,
    "--ink-border": t.borderSubtle,
    "--ink-border-heavy": t.borderHeavy,
    "--klein-blue": t.accentPrimary,
    "--klein-blue-light": t.accentPrimaryLight,
    "--klein-blue-dark": t.accentPrimaryDark,
    "--klein-glow": withAlpha(t.accentPrimary, isDark ? 0.44 : 0.28),
    "--klein-glow-subtle": withAlpha(t.accentPrimary, isDark ? 0.18 : 0.1),
    "--klein-glow-heavy": withAlpha(t.accentPrimary, isDark ? 0.72 : 0.52),
    "--vermilion": t.accentSecondary,
    "--vermilion-light": t.accentSecondaryLight,
    "--vermilion-glow": withAlpha(t.accentSecondary, isDark ? 0.45 : 0.28),
    "--vermilion-subtle": withAlpha(t.accentSecondary, isDark ? 0.16 : 0.1),
    "--acid-gold": t.accentHighlight,
    "--acid-gold-light": t.accentHighlightLight,
    "--acid-gold-glow": withAlpha(t.accentHighlight, isDark ? 0.42 : 0.38),
    "--acid-gold-subtle": withAlpha(t.accentHighlight, isDark ? 0.14 : 0.15),
    "--emerald": t.accentSuccess,
    "--emerald-bright": t.accentSuccessBright,
    "--emerald-glow": withAlpha(t.accentSuccessBright, isDark ? 0.4 : 0.32),
    "--emerald-subtle": withAlpha(t.accentSuccessBright, isDark ? 0.14 : 0.11),
    "--cyan-telemetry": t.accentInfo,
    "--cyan-glow": withAlpha(t.accentInfo, 0.3),
    "--surface-glass": t.surfaceGlass,
    "--surface-card": t.surfaceCard,
    "--card-border": t.cardBorder,
    "--card-border-hover": t.cardBorderHover,
    "--grad-start": t.gradStart,
    "--grad-mid": t.gradMid,
    "--grad-end": t.gradEnd,
    "--underlay-bg": t.underlayGradient,
    "--logo-ink": t.logoInk,
    "--logo-accent": t.logoAccent,
    "--logo-sub": t.logoSub,
    "--webgl-particle": t.particleColor,
    "--webgl-shadow": t.shadowTint,
    "--hero-ink": isDark ? t.inkPrimary : t.inkPrimary,
  };
}

// Last guard: a value that is still unsafe is left out
function serializeVars(varMap) {
  return Object.entries(varMap)
    .filter(([, value]) => isSafeCssValue(value))
    .map(([key, value]) => `  ${key}: ${value.trim()};`)
    .join("\n");
}

// Page spacing from Admin → Theme → Spacing. Only values that were set are
// written; anything left empty keeps the site's built-in spacing.
const px = (value, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) && value !== null && value !== "" ? `${Math.round(Math.min(max, Math.max(min, n)))}px` : null;
};

export function buildSpacingCss(layout) {
  if (!layout || typeof layout !== "object") return "";
  const side = px(layout.sidePadding, 0, 240);
  const sideMobile = px(layout.sidePaddingMobile, 8, 48);
  const width = px(layout.maxWidth, 960, 2400);
  const gap = px(layout.sectionSpace, 24, 240);
  const gapMobile = px(layout.sectionSpaceMobile, 24, 160);
  const rules = [];
  if (side) {
    rules.push(`@media (min-width: 1025px) { .content-grid, .top-rail, footer { padding-left: ${side} !important; padding-right: ${side} !important; } }`);
  }
  if (sideMobile) {
    rules.push(`@media (max-width: 1024px) { .content-grid, .top-rail, footer { padding-left: ${sideMobile} !important; padding-right: ${sideMobile} !important; } }`);
  }
  if (width) rules.push(`.content-grid { max-width: ${width} !important; }`);
  if (gap) rules.push(`@media (min-width: 769px) { .section-wrap { padding-top: ${gap} !important; padding-bottom: ${gap} !important; } }`);
  if (gapMobile) {
    rules.push(`@media (max-width: 768px) { .section-wrap { padding-top: ${gapMobile} !important; padding-bottom: ${gapMobile} !important; } }`);
  }
  return rules.join("\n");
}

export function buildThemeCss(themeConfig) {
  const lightTokens = themeConfig?.light_tokens || DEFAULT_LIGHT_TOKENS;
  const darkTokens = themeConfig?.dark_tokens || DEFAULT_DARK_TOKENS;
  const activeMode = themeConfig?.active_mode || "auto-chapter";

  const rootVars = tokensToCssVarMap(activeMode === "dark" ? darkTokens : lightTokens, activeMode === "dark");
  const darkVars = tokensToCssVarMap(darkTokens, true);
  const lightVars = tokensToCssVarMap(lightTokens, false);

  const spacing = buildSpacingCss(themeConfig?.cube_config?.layout);
  return `${spacing ? `${spacing}\n\n` : ""}:root {\n${serializeVars(rootVars)}\n}\n\n:root.light-forced,\nhtml.light-forced,\nbody.light-forced {\n${serializeVars(lightVars)}\n}\n\n:root.dark-chapter,\nhtml.dark-chapter,\nbody.dark-chapter {\n${serializeVars(darkVars)}\n}`;
}

export const INTERPOLATED_OVERRIDE_KEYS = [
  "bgPrimary",
  "bgSecondary",
  "surfaceCard",
  "surfaceGlass",
  "inkPrimary",
  "inkSecondary",
  "inkMuted",
  "cardBorder",
  "accentPrimary",
  "accentSecondary",
  "accentHighlight",
  "gradStart",
  "gradMid",
  "gradEnd",
  "logoInk",
  "logoAccent",
  "particleColor",
];

export function overrideKeyToCssVars(key, value, isDark) {
  switch (key) {
    case "bgPrimary":
      return { "--bg-primary": value };
    case "bgSecondary":
      return { "--bg-secondary": value };
    case "surfaceCard":
      return { "--surface-card": value };
    case "surfaceGlass":
      return { "--surface-glass": value };
    case "inkPrimary":
      return { "--ink": value, "--hero-ink": value };
    case "inkSecondary":
      return { "--ink-secondary": value };
    case "inkMuted":
      return { "--ink-muted": value };
    case "cardBorder":
      return { "--card-border": value, "--ink-border": value };
    case "accentPrimary":
      return {
        "--klein-blue": value,
        "--klein-blue-light": value,
        "--klein-glow": withAlpha(value, isDark ? 0.44 : 0.28),
        "--klein-glow-subtle": withAlpha(value, isDark ? 0.18 : 0.1),
        "--klein-glow-heavy": withAlpha(value, isDark ? 0.72 : 0.52),
      };
    case "accentSecondary":
      return {
        "--vermilion": value,
        "--vermilion-light": value,
        "--vermilion-glow": withAlpha(value, isDark ? 0.45 : 0.28),
        "--vermilion-subtle": withAlpha(value, isDark ? 0.16 : 0.1),
      };
    case "accentHighlight":
      return {
        "--acid-gold": value,
        "--acid-gold-light": value,
        "--acid-gold-glow": withAlpha(value, isDark ? 0.42 : 0.38),
        "--acid-gold-subtle": withAlpha(value, isDark ? 0.14 : 0.15),
      };
    case "gradStart":
      return { "--grad-start": value };
    case "gradMid":
      return { "--grad-mid": value };
    case "gradEnd":
      return { "--grad-end": value };
    case "logoInk":
      return { "--logo-ink": value };
    case "logoAccent":
      return { "--logo-accent": value };
    case "particleColor":
      return { "--webgl-particle": value };
    default:
      return {};
  }
}
