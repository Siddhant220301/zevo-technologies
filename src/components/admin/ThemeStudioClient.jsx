"use client";

import { useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Moon,
  MoveHorizontal,
  RotateCcw,
  Save,
  Smartphone,
  Sun,
} from "lucide-react";
import { resetThemeConfigAction, updateThemeConfigAction } from "@/app/admin/actions";
import PhoneStudioPanel from "@/components/admin/PhoneStudioPanel";
import { DEFAULT_CUBE_CONFIG, DEFAULT_DIE_FACE_COLORS, DEFAULT_PHONE_CONFIG } from "@/lib/cms/defaults";
import { getContrastRatio } from "@/lib/cms/themeCss";
import { useUnsavedWarning } from "@/lib/useUnsavedWarning";

// What Save & Publish stores; used to tell whether anything changed since
const themeSnapshot = (t) =>
  JSON.stringify([t.active_mode, t.light_tokens, t.dark_tokens, t.die_face_colors, t.cube_config]);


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


export default function ThemeStudioClient({ initialTheme }) {
  const [theme, setTheme] = useState({
    ...initialTheme,
    cube_config: initialTheme.cube_config || DEFAULT_CUBE_CONFIG,
  });
  const [tab, setTab] = useState("light"); // light | dark | phone | spacing
  const [toast, setToast] = useState(null);
  const [pending, startTransition] = useTransition();
  const [savedSnapshot, setSavedSnapshot] = useState(() => themeSnapshot(theme));
  const isDirty = themeSnapshot(theme) !== savedSnapshot;
  useUnsavedWarning(isDirty);

  const cubeCfg = theme.cube_config || DEFAULT_CUBE_CONFIG;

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
      setToast({ kind: "ok", text: "Saved. The new theme and phone settings are live on the website." });
    });
  };

  const handleResetAll = () => {
    if (!window.confirm("Reset the light and dark colours, spacing and the phone settings back to the defaults?")) {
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
      setToast({ kind: "ok", text: "Restored and published the default Zevo theme and phone settings." });
    });
  };


  return (
    <div className="adm-stack">
      <div className="adm-header">
        <div>
          <h1 className="adm-title">Theme &amp; Device Studio</h1>
          <p className="adm-subtitle">
            Light and dark colours, readable contrast, page spacing, and the 3D devices on the website: smartphone, tablet and laptop.
          </p>
        </div>
        <div className="adm-row">
          {isDirty && !pending && (
            <span className="adm-pill adm-pill--unsaved" title="Press Save & Publish to put these changes live">
              Unsaved changes
            </span>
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
          <button type="button" className={tab === "phone" ? "is-active" : ""} onClick={() => setTab("phone")}>
            <Smartphone size={13} style={{ display: "inline", marginRight: 5 }} />
            3D Devices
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

      {tab === "phone" && (
        <PhoneStudioPanel
          phone={cubeCfg.phone}
          faces={theme.die_face_colors}
          onChange={(patch) => updateCubeSection("phone", patch)}
          onFacesChange={(next) => setTheme((prev) => ({ ...prev, die_face_colors: next }))}
          onReset={() => {
            setTheme((prev) => ({
              ...prev,
              die_face_colors: structuredClone(DEFAULT_DIE_FACE_COLORS),
              cube_config: { ...(prev.cube_config || DEFAULT_CUBE_CONFIG), phone: structuredClone(DEFAULT_PHONE_CONFIG) },
            }));
            setToast({ kind: "ok", text: "Phone settings set back to the defaults. Press Save & Publish to put them live." });
          }}
        />
      )}
    </div>
  );
}
