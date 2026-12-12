"use client";

import { useEffect, useRef, useState } from "react";
import { Moon, RotateCcw, Sun } from "lucide-react";
import "@/components/phone/phone.css";
import PhoneChassis from "@/components/phone/PhoneChassis";
import PhoneOS, { PhoneDynamicIsland } from "@/components/phone/PhoneOS";
import { HOME_SECTION_APPS, HOME_SECTION_NAMES, PHONE_APPS } from "@/components/phone/phoneData";
import { DEFAULT_DIE_FACE_COLORS, DEFAULT_PHONE_CONFIG } from "@/lib/cms/defaults";

// Admin → Theme → Phone: everything about the 3D phone on the website, with
// a live preview built from the same parts as the site's phone.
const FINISHES = [
  { id: "auto", label: "Automatic", hint: "Space Black on light sections, Natural Titanium on dark ones" },
  { id: "black", label: "Space Black", hint: "Always the dark titanium" },
  { id: "natural", label: "Natural Titanium", hint: "Always the light titanium" },
];
const LEANS = [
  { id: "off", label: "Still" },
  { id: "gentle", label: "Gentle" },
  { id: "normal", label: "Lively" },
];
const ENQUIRY_PREVIEW = 6;

function PhonePreview({ phone, previewApp, onPreviewApp, previewDark, yaw, showCue }) {
  const chassisRef = useRef(null);
  const lightRef = useRef(null);

  // The site's stage normally sets the pose; here a slider does
  useEffect(() => {
    const el = chassisRef.current;
    if (el) el.style.transform = `rotateY(${yaw}deg) rotateX(4deg)`;
    lightRef.current?.update(yaw, 4, 0);
  }, [yaw]);

  const isEnquiry = previewApp === ENQUIRY_PREVIEW;
  const activeApp = isEnquiry ? { code: "07" } : PHONE_APPS[previewApp];

  return (
    <div
      style={{
        height: 600,
        display: "flex",
        justifyContent: "center",
        overflow: "hidden",
        borderRadius: 14,
        background: previewDark
          ? "radial-gradient(60% 50% at 50% 42%, #1b2142 0%, #0b0d14 70%)"
          : "radial-gradient(60% 50% at 50% 42%, #ffffff 0%, #ddd6c8 75%)",
      }}
    >
      <div style={{ transform: "scale(0.76)", transformOrigin: "top center", marginTop: 26 }}>
        <div className={`phone-stage-rig ${previewDark ? "is-dark" : "is-light"} ${phone.float ? "" : "no-float"}`}>
          <PhoneChassis
            isDark={previewDark}
            finish={phone.finish}
            chassisRef={chassisRef}
            lightRef={lightRef}
            islandContent={
              <PhoneDynamicIsland
                cueDismissed={!showCue}
                islandToast={null}
                activeApp={activeApp}
                cueText={phone.cueText}
              />
            }
          >
            <PhoneOS faceIndex={isEnquiry ? 0 : previewApp} screen={isEnquiry ? "enquiry" : "app"} isDark={previewDark} />
          </PhoneChassis>

          {phone.showSwitcher && (
            <div className="zevo-phone-dock" role="toolbar" aria-label="Preview app">
              <div className="zevo-phone-dock-apps">
                {PHONE_APPS.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    className={`zevo-dock-btn ${previewApp === item.face ? "is-active" : ""}`}
                    onClick={() => onPreviewApp(item.face)}
                  >
                    <span className="zevo-dock-num">{item.code}</span>
                    <span className="zevo-dock-lbl">{phone.appLabels?.[item.face] || item.shortLabel}</span>
                  </button>
                ))}
                <button
                  type="button"
                  className={`zevo-dock-btn ${isEnquiry ? "is-active" : ""}`}
                  onClick={() => onPreviewApp(ENQUIRY_PREVIEW)}
                >
                  <span className="zevo-dock-num">07</span>
                  <span className="zevo-dock-lbl">ENQUIRE</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="adm-row" style={{ gap: 10, alignItems: "flex-start", cursor: "pointer" }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} style={{ marginTop: 3 }} />
      <span>
        <strong style={{ fontSize: 13 }}>{label}</strong>
        {hint && (
          <span className="adm-hint" style={{ display: "block", margin: "2px 0 0" }}>
            {hint}
          </span>
        )}
      </span>
    </label>
  );
}

export default function PhoneStudioPanel({ phone: rawPhone, faces, onChange, onFacesChange, onReset }) {
  const phone = { ...DEFAULT_PHONE_CONFIG, ...(rawPhone || {}) };
  const [previewApp, setPreviewApp] = useState(0);
  const [previewDark, setPreviewDark] = useState(false);
  const [yaw, setYaw] = useState(-18);
  const [showCue, setShowCue] = useState(false);
  const faceList = Array.isArray(faces) && faces.length === 6 ? faces : DEFAULT_DIE_FACE_COLORS;

  const setSectionApp = (key, value) => {
    const next = { ...(phone.sectionApps || {}) };
    if (value === "") delete next[key];
    else next[key] = Number(value);
    onChange({ sectionApps: next });
  };

  const setAppLabel = (i, value) => {
    const next = Array.from({ length: 6 }, (_, k) => phone.appLabels?.[k] || "");
    next[i] = value.toUpperCase().slice(0, 10);
    onChange({ appLabels: next.some(Boolean) ? next : [] });
  };

  const setReadout = (i, value) => {
    const next = faceList.map((f) => ({ ...f }));
    next[i].readoutLabel = value.slice(0, 40) || DEFAULT_DIE_FACE_COLORS[i].readoutLabel;
    onFacesChange(next);
  };

  return (
    <div className="adm-grid-2" style={{ alignItems: "start" }}>
      <div className="adm-stack" style={{ gap: 14 }}>
        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <h2 className="adm-card-title">Finish</h2>
            <button type="button" className="adm-btn adm-btn-sm" onClick={onReset}>
              <RotateCcw size={13} />
              <span>Phone defaults</span>
            </button>
          </div>
          <div className="adm-segment">
            {FINISHES.map((f) => (
              <button key={f.id} type="button" className={phone.finish === f.id ? "is-active" : ""} onClick={() => onChange({ finish: f.id })}>
                {f.label}
              </button>
            ))}
          </div>
          <p className="adm-hint" style={{ margin: 0 }}>
            {FINISHES.find((f) => f.id === phone.finish)?.hint}
          </p>
        </div>

        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <h2 className="adm-card-title">Movement</h2>
          <div className="adm-field">
            <span className="adm-label">How much it leans after the cursor</span>
            <div className="adm-segment">
              {LEANS.map((l) => (
                <button key={l.id} type="button" className={phone.hoverLean === l.id ? "is-active" : ""} onClick={() => onChange({ hoverLean: l.id })}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <Toggle
            checked={phone.float}
            onChange={(v) => onChange({ float: v })}
            label="Slow idle float"
            hint="A calm hover in place while the visitor reads. It always stops at the contact form."
          />
        </div>

        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <h2 className="adm-card-title">Contact section</h2>
          <Toggle
            checked={phone.contactDock}
            onChange={(v) => onChange({ contactDock: v })}
            label="The phone holds the enquiry form on computers"
            hint="The phone takes the form's place, holds still and sends real enquiries (they arrive in Enquiries). Phones and tablets always get the page form. Off: the page form shows and the phone rests below it."
          />
        </div>

        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <h2 className="adm-card-title">Apps and labels</h2>
          <Toggle
            checked={phone.showSwitcher}
            onChange={(v) => onChange({ showSwitcher: v })}
            label="Show the 01–07 app switcher under the phone"
          />
          <div className="adm-field">
            <span className="adm-label">First-visit message in the Dynamic Island</span>
            <input
              className="adm-input"
              value={phone.cueText}
              maxLength={40}
              onFocus={() => setShowCue(true)}
              onBlur={() => setShowCue(false)}
              onChange={(e) => onChange({ cueText: e.target.value })}
            />
          </div>
          {PHONE_APPS.map((app, i) => (
            <div key={app.code} className="adm-row" style={{ gap: 8 }}>
              <strong style={{ width: 26, fontSize: 12 }}>{app.code}</strong>
              <input
                className="adm-input"
                style={{ width: 110 }}
                placeholder={app.shortLabel}
                value={phone.appLabels?.[i] || ""}
                maxLength={10}
                title="Name in the app switcher"
                onFocus={() => setPreviewApp(i)}
                onChange={(e) => setAppLabel(i, e.target.value)}
              />
              <input
                className="adm-input"
                style={{ flex: 1 }}
                value={faceList[i]?.readoutLabel || ""}
                placeholder={app.sectorLabel}
                maxLength={40}
                title="Shown on the page as LIVE SCREEN"
                onFocus={() => setPreviewApp(i)}
                onChange={(e) => setReadout(i, e.target.value)}
              />
            </div>
          ))}
          <p className="adm-hint" style={{ margin: 0 }}>
            Left: the name in the switcher. Right: the &ldquo;LIVE SCREEN&rdquo; line shown on the page.
          </p>
        </div>

        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <h2 className="adm-card-title">Which app each home section shows</h2>
          {Object.entries(HOME_SECTION_NAMES).map(([key, name]) => {
            const builtIn = HOME_SECTION_APPS[key]?.face ?? 0;
            const chosen = phone.sectionApps?.[key];
            return (
              <div key={key} className="adm-row" style={{ justifyContent: "space-between", gap: 10 }}>
                <span style={{ fontSize: 13 }}>{name}</span>
                <select
                  className="adm-select"
                  style={{ width: 230 }}
                  value={typeof chosen === "number" ? String(chosen) : ""}
                  onChange={(e) => {
                    setSectionApp(key, e.target.value);
                    setPreviewApp(e.target.value === "" ? builtIn : Number(e.target.value));
                  }}
                >
                  <option value="">Built-in ({PHONE_APPS[builtIn].code} {PHONE_APPS[builtIn].appName})</option>
                  {PHONE_APPS.map((app) => (
                    <option key={app.code} value={app.face}>
                      {app.code} {app.appName}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
          <p className="adm-hint" style={{ margin: 0 }}>
            Other pages use the app chosen in each section&apos;s Layout settings. Press Save &amp; Publish, then reload
            the website.
          </p>
        </div>
      </div>

      <div className="adm-stack" style={{ position: "sticky", top: 20 }}>
        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <h2 className="adm-card-title">Live preview</h2>
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => setPreviewDark((v) => !v)}>
              {previewDark ? <Sun size={13} /> : <Moon size={13} />}
              <span>{previewDark ? "Light section" : "Dark section"}</span>
            </button>
          </div>
          <PhonePreview
            phone={phone}
            previewApp={previewApp}
            onPreviewApp={setPreviewApp}
            previewDark={previewDark}
            yaw={yaw}
            showCue={showCue}
          />
          <div className="adm-field">
            <span className="adm-label">Turn the phone ({yaw}°)</span>
            <input type="range" min={-180} max={180} step={1} value={yaw} onChange={(e) => setYaw(Number(e.target.value))} />
          </div>
          <div className="adm-row" style={{ gap: 8 }}>
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => setYaw(-18)}>
              Front
            </button>
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => setYaw(-90)}>
              Side
            </button>
            <button type="button" className="adm-btn adm-btn-sm" onClick={() => setYaw(160)}>
              Back
            </button>
          </div>
          <p className="adm-hint" style={{ margin: 0 }}>
            The preview uses the same phone as the website. Tap the switcher or the apps to try them.
          </p>
        </div>
      </div>
    </div>
  );
}
