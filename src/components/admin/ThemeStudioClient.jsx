"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  Box,
  Boxes,
  CheckCircle2,
  Eye,
  Moon,
  MoveHorizontal,
  RotateCcw,
  Save,
  Sparkles,
  Sun,
} from "lucide-react";
import { resetThemeConfigAction, updateThemeConfigAction } from "@/app/admin/actions";
import CubePreviewCanvas from "@/components/admin/CubePreviewCanvas";
import { DEFAULT_CUBE_CONFIG, DEFAULT_DIE_FACE_COLORS, DEFAULT_SMALL_CUBE_PALETTE } from "@/lib/cms/defaults";
import { getContrastRatio } from "@/lib/cms/themeCss";
import { FORMATIONS, RECOMMENDED_COUNTS, formationLabel, normalizeRotation } from "@/lib/formation";
import { useUnsavedWarning } from "@/lib/useUnsavedWarning";

// What Save & Publish stores; used to tell whether anything changed since
const themeSnapshot = (t) =>
  JSON.stringify([t.active_mode, t.light_tokens, t.dark_tokens, t.die_face_colors, t.cube_config]);

const CUBE_VIBE_PRESETS = [
  {
    id: "signature",
    label: "Zevo Signature (26)",
    bigCube: { movement: "auto", speed: 1.0, scale: 1.0 },
    smallCubes: { formation: "auto", count: 26, speed: 1.0, spinSpeed: 1.0, floatIntensity: 1.0, scale: 1.0 },
  },
  {
    id: "galaxy50",
    label: "Galaxy Halo (50 Cubes)",
    bigCube: { movement: "planet", speed: 1.1, scale: 0.95 },
    smallCubes: { formation: "saturn", count: 50, speed: 1.25, spinSpeed: 1.15, floatIntensity: 1.1, scale: 0.85 },
  },
  {
    id: "vortex42",
    label: "Cyber Vortex (42 Cubes)",
    bigCube: { movement: "orbit-tilt", speed: 1.25, scale: 1.0 },
    smallCubes: { formation: "vortex", count: 42, speed: 1.4, spinSpeed: 1.5, floatIntensity: 1.25, scale: 0.9 },
  },
  {
    id: "minimal8",
    label: "Minimal Precision (8)",
    bigCube: { movement: "bounce", speed: 0.9, scale: 1.1 },
    smallCubes: { formation: "constellation", count: 8, speed: 0.8, spinSpeed: 0.7, floatIntensity: 0.9, scale: 1.15 },
  },
];

const COLOR_GROUPS = [
  {
    title: "Backgrounds & Surfaces",
    fields: [
      ["bgPrimary", "Page Background"],
      ["bgSecondary", "Secondary Background"],
      ["surfaceCard", "Solid Card Surface"],
      ["surfaceGlass", "Glass Card Surface"],
      ["borderSubtle", "Subtle Border"],
    ],
  },
  {
    title: "Text Colors",
    fields: [
      ["inkPrimary", "Primary Text"],
      ["inkSecondary", "Body / Secondary Text"],
      ["inkMuted", "Muted Caption Text"],
    ],
  },
  {
    title: "Brand & Accent Colors",
    fields: [
      ["accentPrimary", "Primary Brand (Klein)"],
      ["accentSecondary", "Secondary Accent (Alert)"],
      ["accentHighlight", "Highlight Accent (Gold)"],
      ["accentSuccessBright", "Live / Success Accent"],
    ],
  },
  {
    title: "Headline Gradient & Logo",
    fields: [
      ["gradStart", "Gradient Start"],
      ["gradMid", "Gradient Middle"],
      ["gradEnd", "Gradient End"],
      ["logoInk", "Logo Letters"],
      ["logoAccent", "Logo Accent Cuts"],
      ["particleColor", "3D Particle Tint"],
    ],
  },
];

const SMALL_CUBE_PRESETS = [
  {
    label: "Zevo Signature",
    palette: DEFAULT_SMALL_CUBE_PALETTE,
  },
  {
    label: "Monochrome Ink",
    palette: [
      { id: "glass", name: "FROST", labelText: "01", color: "#F1F5F9", emissive: "#94A3B8", finish: "glass", opacity: 0.55 },
      { id: "klein", name: "SLATE", labelText: "02", color: "#334155", emissive: "#475569", finish: "ceramic", opacity: 1 },
      { id: "obsidian", name: "OBSIDIAN", labelText: "03", color: "#090A0F", emissive: "#1E293B", finish: "ceramic", opacity: 1 },
      { id: "chrome", name: "SILVER", labelText: "04", color: "#E2E8F0", emissive: "#CBD5E1", finish: "chrome", opacity: 1 },
      { id: "vermilion", name: "GRAPHITE", labelText: "05", color: "#1E293B", emissive: "#64748B", finish: "matte", opacity: 1 },
      { id: "gold", name: "PAPER WHITE", labelText: "06", color: "#FFFFFF", emissive: "#94A3B8", finish: "ceramic", opacity: 1 },
    ],
  },
  {
    label: "Electric Violet & Cyan",
    palette: [
      { id: "glass", name: "ICE GLASS", labelText: "01", color: "#E0F2FE", emissive: "#00D2EB", finish: "glass", opacity: 0.5 },
      { id: "klein", name: "HYPER BLUE", labelText: "02", color: "#2563EB", emissive: "#38BDF8", finish: "ceramic", opacity: 1 },
      { id: "obsidian", name: "VOID", labelText: "03", color: "#0F172A", emissive: "#6366F1", finish: "ceramic", opacity: 1 },
      { id: "chrome", name: "PRISM", labelText: "04", color: "#F8FAFC", emissive: "#818CF8", finish: "chrome", opacity: 1 },
      { id: "vermilion", name: "CYAN CORE", labelText: "05", color: "#06B6D4", emissive: "#22D3EE", finish: "ceramic", opacity: 1 },
      { id: "gold", name: "NEON LIME", labelText: "06", color: "#D4FF00", emissive: "#A3E635", finish: "ceramic", opacity: 1 },
    ],
  },
];

// Page spacing controls (Theme → Spacing). Empty = the site's built-in value.
const SPACING_FIELDS = [
  { key: "sidePadding", label: "Space at the left and right edges (computer)", min: 0, max: 240, step: 4, base: 44 },
  { key: "sidePaddingMobile", label: "Space at the left and right edges (phone)", min: 8, max: 48, step: 2, base: 24 },
  { key: "maxWidth", label: "Widest the content may get", min: 960, max: 2400, step: 20, base: 1460 },
  { key: "sectionSpace", label: "Space between sections (computer)", min: 24, max: 240, step: 4, base: 130 },
  { key: "sectionSpaceMobile", label: "Space between sections (phone)", min: 24, max: 160, step: 4, base: 90 },
];

function SpacingRow({ field, value, onChange }) {
  const isSet = Number.isFinite(value);
  const shown = isSet ? value : field.base;
  return (
    <div className="adm-field">
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <label className="adm-label">{field.label}</label>
        <span className="adm-row" style={{ gap: 8 }}>
          <code style={{ fontSize: 12, fontWeight: 700, color: "var(--adm-primary)" }}>
            {shown}px{isSet ? "" : " (built-in)"}
          </code>
          {isSet && (
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => onChange(null)}>
              Use built-in
            </button>
          )}
        </span>
      </div>
      <input
        type="range"
        min={field.min}
        max={field.max}
        step={field.step}
        value={shown}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

function SliderRow({ label, value, min, max, step, suffix = "", onChange }) {
  return (
    <div className="adm-field">
      <div className="adm-row" style={{ justifyContent: "space-between" }}>
        <label className="adm-label">{label}</label>
        <code style={{ fontSize: 12, fontWeight: 700, color: "var(--adm-primary)" }}>
          {value}
          {suffix}
        </code>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

export default function ThemeStudioClient({ initialTheme }) {
  const [theme, setTheme] = useState({
    ...initialTheme,
    cube_config: initialTheme.cube_config || DEFAULT_CUBE_CONFIG,
  });
  const [tab, setTab] = useState("light"); // light | dark | big-cube | small-cubes
  const [previewDark, setPreviewDark] = useState(false);
  // An animation shown in the preview only (not saved)
  const [previewFormation, setPreviewFormation] = useState(null);
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();
  const [savedSnapshot, setSavedSnapshot] = useState(() => themeSnapshot(theme));
  const isDirty = themeSnapshot(theme) !== savedSnapshot;
  useUnsavedWarning(isDirty);

  const cubeCfg = theme.cube_config || DEFAULT_CUBE_CONFIG;
  const bigCube = cubeCfg.bigCube || DEFAULT_CUBE_CONFIG.bigCube;
  const smallCubes = cubeCfg.smallCubes || DEFAULT_CUBE_CONFIG.smallCubes;
  const performance = cubeCfg.performance || DEFAULT_CUBE_CONFIG.performance;
  const rotation = normalizeRotation(smallCubes.rotation);
  const shownFormation = previewFormation || rotation[0];

  const updateCubeSection = (sectionKey, patch) => {
    setTheme((prev) => ({
      ...prev,
      cube_config: {
        ...DEFAULT_CUBE_CONFIG,
        ...(prev.cube_config || {}),
        [sectionKey]: {
          ...DEFAULT_CUBE_CONFIG[sectionKey],
          ...(prev.cube_config?.[sectionKey] || {}),
          ...patch,
        },
      },
    }));
  };

  const activeTokens = tab === "dark" ? theme.dark_tokens : theme.light_tokens;

  const setToken = (key, value) => {
    const bucket = tab === "dark" ? "dark_tokens" : "light_tokens";
    setTheme((prev) => ({
      ...prev,
      [bucket]: {
        ...prev[bucket],
        [key]: value,
      },
    }));
  };

  const bgContrast = useMemo(
    () => getContrastRatio(activeTokens.inkPrimary, activeTokens.bgPrimary),
    [activeTokens.inkPrimary, activeTokens.bgPrimary]
  );
  const cardContrast = useMemo(
    () => getContrastRatio(activeTokens.inkPrimary, activeTokens.surfaceCard),
    [activeTokens.inkPrimary, activeTokens.surfaceCard]
  );

  const hasContrastWarning =
    (bgContrast !== null && bgContrast < 4.5) || (cardContrast !== null && cardContrast < 4.5);

  const handleSave = () => {
    setToast(null);
    startTransition(async () => {
      const res = await updateThemeConfigAction({
        active_mode: theme.active_mode,
        light_tokens: theme.light_tokens,
        dark_tokens: theme.dark_tokens,
        die_face_colors: theme.die_face_colors,
        cube_config: theme.cube_config,
      });
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      const saved = { ...res.theme, cube_config: res.theme.cube_config || theme.cube_config };
      setTheme(saved);
      setSavedSnapshot(themeSnapshot(saved));
      setToast({ kind: "ok", text: "Saved. The new theme and cube settings are live on the website." });
    });
  };

  const handleResetAll = () => {
    if (!window.confirm("Reset Light Mode, Dark Mode, and both Big & Small 3D Cube settings back to defaults?")) {
      return;
    }
    setToast(null);
    startTransition(async () => {
      const res = await resetThemeConfigAction();
      if (!res.ok) {
        setToast({ kind: "error", text: res.error });
        return;
      }
      const restored = { ...res.theme, cube_config: res.theme.cube_config || DEFAULT_CUBE_CONFIG };
      setTheme(restored);
      setSavedSnapshot(themeSnapshot(restored));
      setPreviewFormation(null);
      setToast({ kind: "ok", text: "Restored and published the default Zevo theme and 3D cubes." });
    });
  };

  const handleResetCubesOnly = () => {
    setTheme((prev) => ({
      ...prev,
      die_face_colors: structuredClone(DEFAULT_DIE_FACE_COLORS),
      cube_config: structuredClone(DEFAULT_CUBE_CONFIG),
    }));
    setPreviewFormation(null);
    setToast({ kind: "ok", text: "Cube settings set back to the defaults. Press Save & Publish to put them live." });
  };

  // A preset sets sizes and speeds; its animation joins the rotation (it never
  // replaces it) and plays in the preview
  const applyCubePreset = (preset) => {
    const presetFormation = preset.smallCubes.formation !== "auto" ? preset.smallCubes.formation : null;
    setTheme((prev) => {
      const cfg = prev.cube_config || DEFAULT_CUBE_CONFIG;
      const prevRotation = normalizeRotation(cfg.smallCubes?.rotation);
      const nextRotation = presetFormation
        ? FORMATIONS.map((f) => f.id).filter((id) => id === presetFormation || prevRotation.includes(id))
        : prevRotation;
      return {
        ...prev,
        cube_config: {
          ...cfg,
          bigCube: { ...cfg.bigCube, ...preset.bigCube, movement: "auto" },
          smallCubes: { ...cfg.smallCubes, ...preset.smallCubes, formation: "auto", rotation: nextRotation },
        },
      };
    });
    setPreviewFormation(presetFormation);
    setToast({
      kind: "ok",
      text: presetFormation
        ? `Applied "${preset.label}". ${formationLabel(presetFormation)} is in the rotation and playing in the preview. Press Save & Publish to go live.`
        : `Applied "${preset.label}". Press Save & Publish to go live.`,
    });
  };

  // Best-looking settings for every animation: its own cube count, the big die
  // moving in each animation's own style, normal speeds and sizes
  const applyBestSettings = () => {
    setTheme((prev) => {
      const cfg = prev.cube_config || DEFAULT_CUBE_CONFIG;
      return {
        ...prev,
        cube_config: {
          ...cfg,
          bigCube: { ...DEFAULT_CUBE_CONFIG.bigCube, ...cfg.bigCube, movement: "auto", speed: 1, scale: 1 },
          smallCubes: {
            ...DEFAULT_CUBE_CONFIG.smallCubes,
            ...cfg.smallCubes,
            formation: "auto",
            count: 26,
            counts: { ...RECOMMENDED_COUNTS },
            speed: 1,
            spinSpeed: 1,
            floatIntensity: 1,
            scale: 1,
          },
          performance: { ...DEFAULT_CUBE_CONFIG.performance, ...cfg.performance, qualityPreset: "auto" },
        },
      };
    });
    setPreviewFormation(null);
    setToast({
      kind: "ok",
      text: "Applied the best settings to every animation (cube counts, motion, speed, quality). Press Save & Publish to go live.",
    });
  };

  // Cube count for one animation; an empty box means "use the main count"
  const setFormationCount = (id, raw) => {
    const counts = { ...(smallCubes.counts || {}) };
    if (raw === "") {
      delete counts[id];
    } else {
      counts[id] = Math.max(0, Math.min(50, Math.round(Number(raw) || 0)));
    }
    updateCubeSection("smallCubes", { counts });
    setPreviewFormation(id);
  };

  // Switch one animation in or out of the per-visit rotation (one always stays on)
  const toggleRotation = (id) => {
    const next = new Set(rotation);
    if (next.has(id)) {
      if (next.size === 1) return;
      next.delete(id);
    } else {
      next.add(id);
    }
    updateCubeSection("smallCubes", { rotation: FORMATIONS.map((f) => f.id).filter((f) => next.has(f)) });
  };

  return (
    <div className="adm-stack">
      <div className="adm-header">
        <div>
          <h1 className="adm-title">Theme &amp; 3D Cube Studio</h1>
          <p className="adm-subtitle">
            Customize Light/Dark colors, readability contrast, and every detail of both Big &amp; Small 3D Cubes.
          </p>
        </div>
        <div className="adm-row">
          {isDirty && !pending && (
            <span className="adm-pill adm-pill--unsaved" title="Press Save & Publish to put these changes live">
              Unsaved changes
            </span>
          )}
          {(tab === "big-cube" || tab === "small-cubes") && (
            <button type="button" className="adm-btn" disabled={pending} onClick={handleResetCubesOnly}>
              <RotateCcw size={14} />
              <span>Reset Cubes</span>
            </button>
          )}
          <button type="button" className="adm-btn" disabled={pending} onClick={handleResetAll}>
            <RotateCcw size={14} />
            <span>Reset All</span>
          </button>
          <button type="button" className="adm-btn adm-btn-primary" disabled={pending} onClick={handleSave}>
            <Save size={14} />
            <span>{pending ? "Saving..." : "Save & Publish"}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className={`adm-toast ${toast.kind === "error" ? "adm-toast--error" : "adm-toast--ok"}`}>
          {toast.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="adm-card adm-row" style={{ justifyContent: "space-between" }}>
        <div className="adm-segment">
          <button type="button" className={tab === "light" ? "is-active" : ""} onClick={() => setTab("light")}>
            <Sun size={13} style={{ display: "inline", marginRight: 5 }} />
            Light Colors
          </button>
          <button type="button" className={tab === "dark" ? "is-active" : ""} onClick={() => setTab("dark")}>
            <Moon size={13} style={{ display: "inline", marginRight: 5 }} />
            Dark Colors
          </button>
          <button type="button" className={tab === "big-cube" ? "is-active" : ""} onClick={() => setTab("big-cube")}>
            <Box size={13} style={{ display: "inline", marginRight: 5 }} />
            Big Cube (Faces, Speed &amp; Motion)
          </button>
          <button type="button" className={tab === "small-cubes" ? "is-active" : ""} onClick={() => setTab("small-cubes")}>
            <Boxes size={13} style={{ display: "inline", marginRight: 5 }} />
            Small Cubes &amp; Optimization
          </button>
          <button type="button" className={tab === "spacing" ? "is-active" : ""} onClick={() => setTab("spacing")}>
            <MoveHorizontal size={13} style={{ display: "inline", marginRight: 5 }} />
            Spacing
          </button>
        </div>

        <div className="adm-row">
          <label className="adm-label" style={{ whiteSpace: "nowrap" }}>Theme Behavior:</label>
          <select
            className="adm-select"
            style={{ width: "auto" }}
            value={theme.active_mode}
            onChange={(e) => setTheme((prev) => ({ ...prev, active_mode: e.target.value }))}
          >
            <option value="auto-chapter">Auto (Light → Dark Scroll Chapters)</option>
            <option value="light">Always Light Mode</option>
            <option value="dark">Always Dark Mode</option>
          </select>
        </div>
      </div>

      {(tab === "light" || tab === "dark") && (
        <div className="adm-grid-2" style={{ alignItems: "start" }}>
          <div className="adm-stack">
            {COLOR_GROUPS.map((group) => (
              <div key={group.title} className="adm-card adm-stack" style={{ gap: 12 }}>
                <h2 className="adm-card-title">{group.title}</h2>
                <div className="adm-grid-2" style={{ gap: 12 }}>
                  {group.fields.map(([key, label]) => {
                    const val = activeTokens[key] || "";
                    return (
                      <div key={key} className="adm-field">
                        <label className="adm-label" style={{ fontSize: 12 }}>{label}</label>
                        <div className="adm-color-field">
                          <input
                            type="color"
                            className="adm-color-picker"
                            value={val.startsWith("#") && val.length === 7 ? val : "#1E3AFF"}
                            onChange={(e) => setToken(key, e.target.value.toUpperCase())}
                          />
                          <input
                            type="text"
                            className="adm-input"
                            value={val}
                            onChange={(e) => setToken(key, e.target.value)}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="adm-stack" style={{ position: "sticky", top: 20 }}>
            <div className="adm-card adm-stack" style={{ gap: 12 }}>
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <h2 className="adm-card-title">Live Preview ({tab === "dark" ? "Dark Mode" : "Light Mode"})</h2>
                {hasContrastWarning ? (
                  <span className="adm-pill adm-pill--danger">
                    <AlertTriangle size={12} />
                    Low Contrast Warning
                  </span>
                ) : (
                  <span className="adm-pill adm-pill--published">
                    <CheckCircle2 size={12} />
                    WCAG AA Readable
                  </span>
                )}
              </div>

              <div className="adm-row" style={{ fontSize: 12.5, color: "var(--adm-text-muted)" }}>
                <span>Text on Page Bg: <strong>{bgContrast ? `${bgContrast}:1` : "Custom RGBA"}</strong></span>
                <span>·</span>
                <span>Text on Card: <strong>{cardContrast ? `${cardContrast}:1` : "Custom RGBA"}</strong></span>
              </div>

              {hasContrastWarning && (
                <div className="adm-toast adm-toast--error" style={{ fontSize: 12.5 }}>
                  Contrast between Primary Text and Background/Card is below 4.5:1. Visitors may struggle to read text.
                </div>
              )}

              <div
                style={{
                  background: activeTokens.bgPrimary,
                  color: activeTokens.inkPrimary,
                  border: `1px solid ${activeTokens.borderSubtle}`,
                  borderRadius: 14,
                  padding: 24,
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                }}
              >
                <span
                  style={{
                    width: "fit-content",
                    padding: "4px 10px",
                    borderRadius: 999,
                    fontSize: 11,
                    fontWeight: 700,
                    background: tab === "dark" ? "rgba(216,255,0,0.14)" : "rgba(30,58,255,0.1)",
                    color: tab === "dark" ? activeTokens.accentHighlight : activeTokens.accentPrimary,
                  }}
                >
                  {"// PREVIEW TAG"}
                </span>

                <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.1 }}>
                  Software that{" "}
                  <span
                    style={{
                      fontStyle: "italic",
                      fontWeight: 400,
                      background: `linear-gradient(135deg, ${activeTokens.gradStart}, ${activeTokens.gradMid}, ${activeTokens.gradEnd})`,
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                    }}
                  >
                    fits
                  </span>{" "}
                  your team.
                </div>

                <div
                  style={{
                    background: activeTokens.surfaceCard,
                    border: `1px solid ${activeTokens.borderSubtle}`,
                    borderRadius: 12,
                    padding: 16,
                    display: "flex",
                    flexDirection: "column",
                    gap: 10,
                  }}
                >
                  <div style={{ fontWeight: 700, fontSize: 15, color: activeTokens.inkPrimary }}>
                    Sample Glass / Card Block
                  </div>
                  <div style={{ fontSize: 13, color: activeTokens.inkMuted }}>
                    Muted description text inside cards so you can confirm contrast at a glance.
                  </div>
                  <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                    <span
                      style={{
                        background: activeTokens.accentPrimary,
                        color: "#FFFFFF",
                        padding: "8px 14px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      PRIMARY CTA →
                    </span>
                    <span
                      style={{
                        background: activeTokens.accentHighlight,
                        color: "#06070B",
                        padding: "8px 14px",
                        borderRadius: 8,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      HIGHLIGHT
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "spacing" && (
        <div className="adm-card adm-stack" style={{ gap: 16, maxWidth: 760 }}>
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <h2 className="adm-card-title">Page spacing</h2>
            <button
              type="button"
              className="adm-btn adm-btn-sm"
              onClick={() => updateCubeSection("layout", Object.fromEntries(SPACING_FIELDS.map((f) => [f.key, null])))}
            >
              <RotateCcw size={13} />
              <span>All built-in</span>
            </button>
          </div>
          <p className="adm-hint" style={{ margin: 0 }}>
            Make the empty space at the sides of every section and between sections bigger or smaller. Press Save
            &amp; Publish, then reload the website to see it. &ldquo;Built-in&rdquo; is the site&apos;s own spacing.
          </p>
          {SPACING_FIELDS.map((field) => (
            <SpacingRow
              key={field.key}
              field={field}
              value={cubeCfg.layout?.[field.key]}
              onChange={(v) => updateCubeSection("layout", { [field.key]: v })}
            />
          ))}
        </div>
      )}

      {(tab === "big-cube" || tab === "small-cubes") && (
        <div className="adm-stack" style={{ gap: 14 }}>
          <div className="adm-card adm-row" style={{ justifyContent: "space-between" }}>
            <div className="adm-row" style={{ gap: 8 }}>
              <Sparkles size={15} color="var(--adm-primary)" />
              <strong style={{ fontSize: 13 }}>1-Click Cube Vibes:</strong>
            </div>
            <div className="adm-row" style={{ gap: 8 }}>
              {CUBE_VIBE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() => applyCubePreset(preset)}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        <div className="adm-grid-2" style={{ alignItems: "start" }}>
          <div className="adm-stack">
            {tab === "big-cube" ? (
              <>
                <div className="adm-card adm-stack" style={{ gap: 12 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between" }}>
                    <h2 className="adm-card-title">Big Center Cube — Movement &amp; Behavior</h2>
                    <label className="adm-row" style={{ fontSize: 12.5, fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(bigCube.visible)}
                        onChange={(e) => updateCubeSection("bigCube", { visible: e.target.checked })}
                      />
                      Show Big Cube
                    </label>
                  </div>

                  <div className="adm-grid-2" style={{ gap: 12 }}>
                    <div className="adm-field">
                      <span className="adm-label">How the big cube moves</span>
                      <p className="adm-hint" style={{ margin: 0 }}>
                        It matches each animation: tumbles in Dice Rail, turns like a Rubik&apos;s cube in Voxel
                        Matrix, spins upright in DNA Helix, tilts like a planet in Saturn Rings, twists like a tornado
                        core in Cyber Vortex, orbits like a gyroscope in Constellation, rides the wave in Ribbon Wave
                        and pulses in Pulse Crown.
                      </p>
                    </div>

                    <div className="adm-field">
                      <label className="adm-label">Face Hold Time Before Rolling</label>
                      <select
                        className="adm-select"
                        value={bigCube.holdMs}
                        onChange={(e) => updateCubeSection("bigCube", { holdMs: Number(e.target.value) })}
                      >
                        <option value={1000}>Short (1.0s)</option>
                        <option value={2600}>Balanced (2.6s Default)</option>
                        <option value={4500}>Long Hold (4.5s)</option>
                        <option value={7500}>Extended Focus (7.5s)</option>
                      </select>
                    </div>
                  </div>

                  <SliderRow
                    label="Big Cube Rotation Speed"
                    value={bigCube.speed}
                    min={0}
                    max={3}
                    step={0.1}
                    suffix="x"
                    onChange={(v) => updateCubeSection("bigCube", { speed: v })}
                  />

                  <SliderRow
                    label="Scroll Path Follow Responsiveness"
                    value={bigCube.scrollFollowSpeed}
                    min={0.2}
                    max={2.5}
                    step={0.1}
                    suffix="x"
                    onChange={(v) => updateCubeSection("bigCube", { scrollFollowSpeed: v })}
                  />

                  <SliderRow
                    label="Big Cube Size Scale"
                    value={bigCube.scale}
                    min={0.6}
                    max={1.4}
                    step={0.05}
                    suffix="x"
                    onChange={(v) => updateCubeSection("bigCube", { scale: v })}
                  />

                  <div className="adm-grid-2" style={{ gap: 12 }}>
                    <div className="adm-field">
                      <label className="adm-label">Outer Wireframe Cage Color</label>
                      <div className="adm-color-field">
                        <input
                          type="color"
                          className="adm-color-picker"
                          value={bigCube.cageColor?.startsWith("#") ? bigCube.cageColor : "#1E3AFF"}
                          onChange={(e) => updateCubeSection("bigCube", { cageColor: e.target.value.toUpperCase() })}
                        />
                        <input
                          type="text"
                          className="adm-input"
                          value={bigCube.cageColor}
                          onChange={(e) => updateCubeSection("bigCube", { cageColor: e.target.value })}
                        />
                      </div>
                    </div>

                    <SliderRow
                      label="Cage Opacity"
                      value={bigCube.cageOpacity}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateCubeSection("bigCube", { cageOpacity: v })}
                    />
                  </div>

                  <div className="adm-row" style={{ gap: 16 }}>
                    <label className="adm-row" style={{ fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(bigCube.interactive)}
                        onChange={(e) => updateCubeSection("bigCube", { interactive: e.target.checked })}
                      />
                      Allow click/drag rotation
                    </label>
                    <label className="adm-row" style={{ fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(bigCube.showPips)}
                        onChange={(e) => updateCubeSection("bigCube", { showPips: e.target.checked })}
                      />
                      Show dice pips
                    </label>
                    <label className="adm-row" style={{ fontSize: 12.5 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(bigCube.showLiveBars)}
                        onChange={(e) => updateCubeSection("bigCube", { showLiveBars: e.target.checked })}
                      />
                      Animate live telemetry bars
                    </label>
                  </div>
                </div>

                <div className="adm-card adm-stack" style={{ gap: 12 }}>
                  <h2 className="adm-card-title">Global Big Cube Typography</h2>
                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label className="adm-label">Top Face Label Prefix</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={bigCube.facePrefix || ""}
                        onChange={(e) => updateCubeSection("bigCube", { facePrefix: e.target.value })}
                      />
                    </div>
                    <div className="adm-field">
                      <label className="adm-label">Bottom Signature Stamp</label>
                      <input
                        type="text"
                        className="adm-input"
                        value={bigCube.signatureText || ""}
                        onChange={(e) => updateCubeSection("bigCube", { signatureText: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="adm-stack" style={{ gap: 12 }}>
                  {(theme.die_face_colors || []).map((face, i) => (
                    <div key={face.id || i} className="adm-card adm-stack" style={{ gap: 10 }}>
                      <div className="adm-row" style={{ justifyContent: "space-between" }}>
                        <strong style={{ fontSize: 14 }}>Face {face.id}</strong>
                        <label className="adm-row" style={{ fontSize: 12 }}>
                          Pips:
                          <select
                            className="adm-select"
                            style={{ width: "auto", padding: "3px 8px" }}
                            value={face.pips}
                            onChange={(e) => {
                              const next = [...theme.die_face_colors];
                              next[i] = { ...next[i], pips: Number(e.target.value) };
                              setTheme((p) => ({ ...p, die_face_colors: next }));
                            }}
                          >
                            {[1, 2, 3, 4, 5, 6].map((n) => (
                              <option key={n} value={n}>{n}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="adm-grid-3">
                        <div className="adm-field">
                          <label className="adm-label">Main Text</label>
                          <input
                            type="text"
                            className="adm-input"
                            value={face.title}
                            onChange={(e) => {
                              const next = [...theme.die_face_colors];
                              next[i] = { ...next[i], title: e.target.value };
                              setTheme((p) => ({ ...p, die_face_colors: next }));
                            }}
                          />
                        </div>
                        <div className="adm-field">
                          <label className="adm-label">Subtitle</label>
                          <input
                            type="text"
                            className="adm-input"
                            value={face.sub}
                            onChange={(e) => {
                              const next = [...theme.die_face_colors];
                              next[i] = { ...next[i], sub: e.target.value };
                              setTheme((p) => ({ ...p, die_face_colors: next }));
                            }}
                          />
                        </div>
                        <div className="adm-field">
                          <label className="adm-label">Bottom Readout</label>
                          <input
                            type="text"
                            className="adm-input"
                            value={face.readoutLabel}
                            onChange={(e) => {
                              const next = [...theme.die_face_colors];
                              next[i] = { ...next[i], readoutLabel: e.target.value };
                              setTheme((p) => ({ ...p, die_face_colors: next }));
                            }}
                          />
                        </div>
                      </div>
                      <div className="adm-grid-3">
                        {[
                          ["bg1", "Grad Top"],
                          ["bg2", "Grad Bottom"],
                          ["accent", "Accent & Bars"],
                          ["line", "Inner Frame"],
                          ["textColor", "Headline Color"],
                        ].map(([k, lbl]) => (
                          <div key={k} className="adm-field">
                            <label className="adm-label" style={{ fontSize: 11.5 }}>{lbl}</label>
                            <div className="adm-color-field">
                              <input
                                type="color"
                                className="adm-color-picker"
                                value={face[k]?.startsWith("#") ? face[k] : "#FFFFFF"}
                                onChange={(e) => {
                                  const next = [...theme.die_face_colors];
                                  next[i] = { ...next[i], [k]: e.target.value.toUpperCase() };
                                  setTheme((p) => ({ ...p, die_face_colors: next }));
                                }}
                              />
                              <input
                                type="text"
                                className="adm-input"
                                value={face[k] || ""}
                                onChange={(e) => {
                                  const next = [...theme.die_face_colors];
                                  next[i] = { ...next[i], [k]: e.target.value };
                                  setTheme((p) => ({ ...p, die_face_colors: next }));
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className="adm-card adm-stack" style={{ gap: 12 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between" }}>
                    <h2 className="adm-card-title">Small Satellite Cubes — Formation &amp; Speed</h2>
                    <label className="adm-row" style={{ fontSize: 12.5, fontWeight: 700 }}>
                      <input
                        type="checkbox"
                        checked={Boolean(smallCubes.visible)}
                        onChange={(e) => updateCubeSection("smallCubes", { visible: e.target.checked })}
                      />
                      Show Small Cubes
                    </label>
                  </div>

                  <div className="adm-grid-2">
                    <SliderRow
                      label="Small Cube Count (all animations, max 50)"
                      value={smallCubes.count}
                      min={0}
                      max={50}
                      step={1}
                      onChange={(v) => updateCubeSection("smallCubes", { count: v })}
                    />
                  </div>

                  <div className="adm-grid-2">
                    <SliderRow
                      label="Orbit / Movement Speed"
                      value={smallCubes.speed}
                      min={0}
                      max={3}
                      step={0.1}
                      suffix="x"
                      onChange={(v) => updateCubeSection("smallCubes", { speed: v })}
                    />
                    <SliderRow
                      label="Individual Cube Spin Speed"
                      value={smallCubes.spinSpeed}
                      min={0}
                      max={3}
                      step={0.1}
                      suffix="x"
                      onChange={(v) => updateCubeSection("smallCubes", { spinSpeed: v })}
                    />
                  </div>

                  <div className="adm-grid-3">
                    <SliderRow
                      label="Float Bounce"
                      value={smallCubes.floatIntensity}
                      min={0}
                      max={2}
                      step={0.1}
                      suffix="x"
                      onChange={(v) => updateCubeSection("smallCubes", { floatIntensity: v })}
                    />
                    <SliderRow
                      label="Cube Size"
                      value={smallCubes.scale}
                      min={0.5}
                      max={1.6}
                      step={0.05}
                      suffix="x"
                      onChange={(v) => updateCubeSection("smallCubes", { scale: v })}
                    />
                    <SliderRow
                      label="Surface Glow"
                      value={smallCubes.glowIntensity}
                      min={0}
                      max={0.8}
                      step={0.02}
                      onChange={(v) => updateCubeSection("smallCubes", { glowIntensity: v })}
                    />
                  </div>

                  <label className="adm-row" style={{ fontSize: 12.5, fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(smallCubes.showTextOnCubes)}
                      onChange={(e) => updateCubeSection("smallCubes", { showTextOnCubes: e.target.checked })}
                    />
                    Stamp custom label text onto Small Cube faces
                  </label>
                </div>

                {/* Which animations take part in the per-visit rotation */}
                <div className="adm-card adm-stack" style={{ gap: 12 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between" }}>
                    <h2 className="adm-card-title">Animations in the rotation</h2>
                    <div className="adm-row" style={{ gap: 10 }}>
                      <span className="adm-hint">
                        {rotation.length} of {FORMATIONS.length} on
                      </span>
                      <button type="button" className="adm-btn adm-btn-sm adm-btn-primary" onClick={applyBestSettings}>
                        <Sparkles size={13} />
                        <span>Use the best settings</span>
                      </button>
                    </div>
                  </div>
                  <p className="adm-hint">
                    Each visit shows the next animation that is switched on here, so every refresh brings a different
                    one. Want just one animation? Leave only that one on. At least one always stays on. Set
                    &ldquo;Cubes&rdquo; to give an animation its own number of small cubes (empty uses the count
                    above). Press Preview to watch one in the live preview.
                  </p>

                  <ul className="adm-formation-list">
                    {FORMATIONS.map((f, i) => {
                      const on = rotation.includes(f.id);
                      const lastOne = on && rotation.length === 1;
                      const previewing = previewFormation === f.id;
                      return (
                        <li
                          key={f.id}
                          className={`adm-formation-item${on ? " is-on" : ""}${previewing ? " is-previewing" : ""}`}
                        >
                          <label className="adm-formation-toggle" title={lastOne ? "At least one animation stays on" : undefined}>
                            <input
                              type="checkbox"
                              checked={on}
                              disabled={lastOne}
                              onChange={() => toggleRotation(f.id)}
                            />
                            <span className="adm-formation-text">
                              <span className="adm-formation-name">
                                {String(i + 1).padStart(2, "0")} · {f.label}
                              </span>
                              <span className="adm-formation-hint">{f.hint}</span>
                            </span>
                          </label>
                          <label className="adm-formation-count" title="Small cubes in this animation (empty = the count above)">
                            <span>Cubes</span>
                            <input
                              type="number"
                              min={0}
                              max={50}
                              inputMode="numeric"
                              className="adm-input"
                              placeholder={String(smallCubes.count ?? 26)}
                              value={smallCubes.counts?.[f.id] ?? ""}
                              aria-label={`Number of small cubes in ${f.label}`}
                              onChange={(e) => setFormationCount(f.id, e.target.value)}
                            />
                          </label>
                          <button
                            type="button"
                            className={`adm-btn adm-btn-sm${previewing ? " adm-btn-primary" : ""}`}
                            aria-pressed={previewing}
                            onClick={() => setPreviewFormation(previewing ? null : f.id)}
                          >
                            <Eye size={13} />
                            <span>{previewing ? "Previewing" : "Preview"}</span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* Performance & FPS Engine Controls */}
                <div className="adm-card adm-stack" style={{ gap: 12 }}>
                  <h2 className="adm-card-title">WebGL Optimization &amp; GPU Performance</h2>
                  <div className="adm-grid-2">
                    <div className="adm-field">
                      <label className="adm-label">Quality &amp; GPU Budget Preset</label>
                      <select
                        className="adm-select"
                        value={performance.qualityPreset}
                        onChange={(e) => updateCubeSection("performance", { qualityPreset: e.target.value })}
                      >
                        <option value="auto">Auto Adaptive (Best for All Devices)</option>
                        <option value="ultra">Ultra High Crisp (Desktop GPU)</option>
                        <option value="balanced">Balanced Smooth 60fps</option>
                        <option value="eco">Eco / Battery Saver</option>
                      </select>
                    </div>

                    <SliderRow
                      label="Ambient Particle Count"
                      value={performance.maxParticles}
                      min={0}
                      max={300}
                      step={15}
                      onChange={(v) => updateCubeSection("performance", { maxParticles: v })}
                    />
                  </div>
                  <label className="adm-row" style={{ fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(performance.pauseOffscreen)}
                      onChange={(e) => updateCubeSection("performance", { pauseOffscreen: e.target.checked })}
                    />
                    Automatically pause 3D rendering when tab is in background (Saves CPU/Battery)
                  </label>
                </div>

                {/* 6 Color & Text Palette Slots for Small Cubes */}
                <div className="adm-card adm-stack" style={{ gap: 12 }}>
                  <div className="adm-row" style={{ justifyContent: "space-between" }}>
                    <h2 className="adm-card-title">Small Cube Colors, Finish &amp; Text (6 Slots)</h2>
                    <div className="adm-row">
                      {SMALL_CUBE_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          className="adm-btn adm-btn-sm"
                          onClick={() => updateCubeSection("smallCubes", { palette: structuredClone(preset.palette) })}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="adm-grid-2" style={{ gap: 12 }}>
                    {(smallCubes.palette || []).map((slot, idx) => {
                      const updateSlot = (patch) => {
                        const nextPalette = [...smallCubes.palette];
                        nextPalette[idx] = { ...nextPalette[idx], ...patch };
                        updateCubeSection("smallCubes", { palette: nextPalette });
                      };
                      return (
                        <div key={slot.id || idx} className="adm-card adm-stack" style={{ padding: 12, gap: 8, background: "var(--adm-bg)" }}>
                          <div className="adm-row" style={{ justifyContent: "space-between" }}>
                            <strong style={{ fontSize: 12.5 }}>Slot 0{idx + 1}</strong>
                            <select
                              className="adm-select"
                              style={{ width: "auto", padding: "3px 8px", fontSize: 11.5 }}
                              value={slot.finish || "ceramic"}
                              onChange={(e) => updateSlot({ finish: e.target.value })}
                            >
                              <option value="glass">Frosted Glass</option>
                              <option value="ceramic">Glossy Ceramic</option>
                              <option value="chrome">Polished Chrome</option>
                              <option value="matte">Matte Solid</option>
                            </select>
                          </div>
                          <div className="adm-grid-2">
                            <div className="adm-field">
                              <label className="adm-label" style={{ fontSize: 11 }}>Cursor Hover Text</label>
                              <input
                                type="text"
                                className="adm-input"
                                value={slot.name || ""}
                                onChange={(e) => updateSlot({ name: e.target.value })}
                              />
                            </div>
                            <div className="adm-field">
                              <label className="adm-label" style={{ fontSize: 11 }}>Face Stamp Text</label>
                              <input
                                type="text"
                                className="adm-input"
                                maxLength={12}
                                placeholder="e.g. AI"
                                value={slot.labelText || ""}
                                onChange={(e) => updateSlot({ labelText: e.target.value })}
                              />
                            </div>
                          </div>
                          <div className="adm-grid-2">
                            <div className="adm-field">
                              <label className="adm-label" style={{ fontSize: 11 }}>Cube Color</label>
                              <div className="adm-color-field">
                                <input
                                  type="color"
                                  className="adm-color-picker"
                                  value={slot.color?.startsWith("#") ? slot.color : "#1E3AFF"}
                                  onChange={(e) => updateSlot({ color: e.target.value.toUpperCase() })}
                                />
                                <input
                                  type="text"
                                  className="adm-input"
                                  value={slot.color || ""}
                                  onChange={(e) => updateSlot({ color: e.target.value })}
                                />
                              </div>
                            </div>
                            <div className="adm-field">
                              <label className="adm-label" style={{ fontSize: 11 }}>Glow Tint</label>
                              <div className="adm-color-field">
                                <input
                                  type="color"
                                  className="adm-color-picker"
                                  value={slot.emissive?.startsWith("#") ? slot.emissive : "#1E3AFF"}
                                  onChange={(e) => updateSlot({ emissive: e.target.value.toUpperCase() })}
                                />
                                <input
                                  type="text"
                                  className="adm-input"
                                  value={slot.emissive || ""}
                                  onChange={(e) => updateSlot({ emissive: e.target.value })}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Sticky Live Interactive 3D Cube Preview */}
          <div className="adm-stack" style={{ position: "sticky", top: 20 }}>
            <div className="adm-card adm-stack" style={{ gap: 12 }}>
              <div className="adm-row" style={{ justifyContent: "space-between" }}>
                <h2 className="adm-card-title">Live 3D Cube Preview</h2>
                <button
                  type="button"
                  className="adm-btn adm-btn-sm"
                  onClick={() => setPreviewDark((v) => !v)}
                >
                  {previewDark ? <Sun size={13} /> : <Moon size={13} />}
                  <span>{previewDark ? "Light Stage" : "Dark Stage"}</span>
                </button>
              </div>
              <p className="adm-hint">
                Every slider, preset, text edit and colour change shows here before you publish.
              </p>
              <p className="adm-preview-now">
                Showing: <strong>{formationLabel(shownFormation)}</strong>
                {previewFormation ? " (preview)" : " (first in the rotation)"}
              </p>
              <CubePreviewCanvas
                dieFaceSpecs={theme.die_face_colors}
                cubeConfig={theme.cube_config}
                darkBg={previewDark}
                previewFormation={previewFormation}
              />
            </div>
          </div>
        </div>
        </div>
      )}
    </div>
  );
}
