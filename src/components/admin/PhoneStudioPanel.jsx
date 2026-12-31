"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Laptop, Moon, RotateCcw, Smartphone, Sun, Tablet } from "lucide-react";
import "@/components/phone/phone.css";
import PhoneChassis from "@/components/phone/PhoneChassis";
import PhoneDock from "@/components/phone/PhoneDock";
import PhoneOS, { PhoneDynamicIsland } from "@/components/phone/PhoneOS";
import { DEVICES, LAPTOP_STANCE, deviceFor, pickDevices } from "@/components/phone/devices.js";
import WideScreen from "@/components/phone/screens/WideScreen";
import { VIEW_H, VIEW_W } from "@/components/phone/motion/usePhoneMotion.js";
import { ENQUIRY_INDEX, HOME_SECTION_APPS, HOME_SECTION_NAMES, PHONE_APPS } from "@/components/phone/phoneData";
import { DEFAULT_DIE_FACE_COLORS, DEFAULT_PHONE_CONFIG } from "@/lib/cms/defaults";

// Admin → Theme → 3D Devices: which devices the website shows, and everything
// about them, with a live preview built from the same parts as the site's.
const DEVICE_CARDS = {
  phone: { Icon: Smartphone, hint: "Apps in the hand, WhatsApp, field work" },
  tablet: { Icon: Tablet, hint: "Product films, restaurant orders" },
  laptop: { Icon: Laptop, hint: "ERP dashboards, websites" },
};
const TURNS = [
  { value: 0, label: "Only while visitors scroll" },
  { value: 5, label: "Scrolling, and every 5 seconds" },
  { value: 7, label: "Scrolling, and every 7 seconds" },
  { value: 10, label: "Scrolling, and every 10 seconds" },
  { value: 15, label: "Scrolling, and every 15 seconds" },
];
const FINISHES = [
  { id: "auto", label: "Automatic", hint: "Dark metal on light sections, light metal on dark ones; the laptop is always silver" },
  { id: "black", label: "Space Black", hint: "Always the dark metal" },
  { id: "natural", label: "Natural Titanium", hint: "Always the light metal (silver on tablet and laptop)" },
];
const LEANS = [
  { id: "off", label: "Still" },
  { id: "gentle", label: "Gentle" },
  { id: "normal", label: "Lively" },
];

function PhonePreview({ phone, devices, device, onDevice, previewApp, onPreviewApp, previewDark, yaw, showCue }) {
  const chassisRef = useRef(null);
  const rendererRef = useRef(null);
  const fallbackRef = useRef(null);
  const [body, setBody] = useState(null);

  // The site's stage normally sets the pose; here a slider does
  useEffect(() => {
    const laptop = device === "laptop";
    const pose = { device, yaw, pitch: laptop ? -13 : 4, roll: 0, lid: LAPTOP_STANCE.OPEN };
    if (chassisRef.current) chassisRef.current.style.transform = `rotateY(${yaw}deg) rotateX(${pose.pitch}deg)`;
    const natural = phone.finish === "natural" || (phone.finish !== "black" && (previewDark || laptop));
    let waiting = 0;
    const draw = () => {
      const renderer = rendererRef.current;
      if (!renderer?.ready) {
        fallbackRef.current?.update(pose);
        return;
      }
      renderer.prepare(device);
      // Another device's body needs a moment the first time
      if (!renderer.has(device)) {
        waiting = requestAnimationFrame(draw);
        return;
      }
      renderer.resize(VIEW_W, VIEW_H, Math.min(window.devicePixelRatio || 1, 2) * 1.2);
      renderer.draw({ ...pose, finish: natural ? 1 : 0, night: previewDark ? 1 : 0, screenOn: 1, glass: 0.08 });
    };
    draw();
    return () => cancelAnimationFrame(waiting);
  }, [device, yaw, body, previewDark, phone.finish]);

  const isEnquiry = previewApp === ENQUIRY_INDEX;
  const wide = (id) =>
    device === id ? (
      <WideScreen device={id} faceIndex={isEnquiry ? 0 : previewApp} screen={isEnquiry ? "enquiry" : "app"} isDark={previewDark} />
    ) : null;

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
          : "radial-gradient(60% 50% at 50% 42%, #ffffff 0%, #dfdafb 80%)",
      }}
    >
      <div
        style={{
          transform: `scale(${device === "laptop" ? 0.66 : 0.76})`,
          transformOrigin: "top center",
          marginTop: device === "laptop" ? 62 : 26,
        }}
      >
        <div className={`phone-stage-rig ${previewDark ? "is-dark" : "is-light"}`} data-arrived="" style={{ opacity: 1 }}>
          <PhoneChassis
            isDark={previewDark}
            finish={phone.finish}
            devices={devices}
            device={device}
            tablet={wide("tablet")}
            laptop={wide("laptop")}
            chassisRef={chassisRef}
            rendererRef={rendererRef}
            fallbackRef={fallbackRef}
            onBody={setBody}
            islandContent={<PhoneDynamicIsland cueDismissed={!showCue} islandToast={null} cueText={phone.cueText} />}
          >
            <PhoneOS faceIndex={isEnquiry ? 0 : previewApp} screen={isEnquiry ? "enquiry" : "app"} isDark={previewDark} />
          </PhoneChassis>

          {phone.showSwitcher && (
            <PhoneDock
              active={previewApp}
              labels={phone.appLabels}
              onApp={onPreviewApp}
              onEnquiry={device === "laptop" ? undefined : () => onPreviewApp(ENQUIRY_INDEX)}
              devices={devices}
              device={device}
              onDevice={onDevice}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="adm-row" style={{ gap: 10, alignItems: "flex-start", flexWrap: "nowrap", cursor: "pointer" }}>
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
  const devices = pickDevices(phone.devices);
  const [previewDevice, setPreviewDevice] = useState(devices[0]);
  const shownDevice = devices.includes(previewDevice) ? previewDevice : devices[0];
  const faceList = Array.isArray(faces) && faces.length === 6 ? faces : DEFAULT_DIE_FACE_COLORS;

  const showOn = (id) => {
    setPreviewDevice(id);
    if (id === "laptop" && previewApp === ENQUIRY_INDEX) setPreviewApp(0);
  };

  const toggleDevice = (id) => {
    const on = devices.includes(id);
    if (on && devices.length === 1) return;
    onChange({ devices: pickDevices(on ? devices.filter((d) => d !== id) : [...devices, id]) });
    showOn(on ? devices.find((d) => d !== id) : id);
  };

  const setSectionApp = (key, value) => {
    const next = { ...(phone.sectionApps || {}) };
    if (value === "") delete next[key];
    else next[key] = Number(value);
    onChange({ sectionApps: next });
  };

  const setAppLabel = (i, value) => {
    const next = Array.from({ length: 6 }, (_, k) => phone.appLabels?.[k] || "");
    next[i] = value.slice(0, 10);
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
        <div className="adm-card adm-stack" style={{ gap: 14 }}>
          <div className="adm-row" style={{ justifyContent: "space-between" }}>
            <h2 className="adm-card-title">Devices on the website</h2>
            <button type="button" className="adm-btn adm-btn-sm" onClick={onReset}>
              <RotateCcw size={13} />
              <span>All defaults</span>
            </button>
          </div>
          <div className="adm-devices" role="group" aria-label="Devices on the website">
            {DEVICES.map(({ id, name }) => {
              const { Icon, hint } = DEVICE_CARDS[id];
              const on = devices.includes(id);
              const last = on && devices.length === 1;
              return (
                <button
                  key={id}
                  type="button"
                  className={`adm-device ${on ? "is-on" : ""}`}
                  aria-pressed={on}
                  aria-disabled={last}
                  title={last ? "At least one device stays on" : undefined}
                  onClick={() => toggleDevice(id)}
                >
                  <span className="adm-device-tick" aria-hidden="true">
                    {on && <Check size={11} strokeWidth={3.4} />}
                  </span>
                  <Icon size={30} strokeWidth={1.4} />
                  <strong>{name}</strong>
                  <span>{hint}</span>
                </button>
              );
            })}
          </div>
          <p className="adm-hint" style={{ margin: 0 }}>
            {devices.length === 1
              ? `Only the ${DEVICES.find((d) => d.id === devices[0]).name.toLowerCase()} is shown, everywhere on the site. Tick more to have them take turns.`
              : "One device at a time. Each product opens on the device it is used on, and the devices turn into each other as visitors scroll. Visitors can also switch with the small icons under the device."}
            {deviceFor(ENQUIRY_INDEX, devices) ? "" : " A laptop cannot hold the enquiry form, so the contact section shows the page's own form."}
          </p>
          {devices.length > 1 && (
            <div className="adm-field">
              <span className="adm-label">When they change</span>
              <select
                className="adm-select"
                value={String(phone.deviceSeconds)}
                onChange={(e) => onChange({ deviceSeconds: Number(e.target.value) })}
              >
                {TURNS.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                    {t.value ? ", on the first screen" : ""}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <h2 className="adm-card-title">Finish</h2>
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
            label="The device holds the enquiry form on computers"
            hint="The smartphone (or the tablet, if the smartphone is off) takes the form's place, holds still and sends real enquiries (they arrive in Enquiries). Visitors on phones and tablets always get the page form. Off: the page form shows and the device steps aside."
          />
        </div>

        <div className="adm-card adm-stack" style={{ gap: 12 }}>
          <h2 className="adm-card-title">Apps and labels</h2>
          <Toggle
            checked={phone.showSwitcher}
            onChange={(v) => onChange({ showSwitcher: v })}
            label="Show the app icons under the phone"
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
                placeholder={app.name}
                value={phone.appLabels?.[i] || ""}
                maxLength={10}
                title="Name shown over the app's icon"
                onFocus={() => setPreviewApp(i)}
                onChange={(e) => setAppLabel(i, e.target.value)}
              />
              <input
                className="adm-input"
                style={{ flex: 1 }}
                value={faceList[i]?.readoutLabel || ""}
                placeholder={app.sectorLabel}
                maxLength={40}
                title="Name of this app in Analytics"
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
            devices={devices}
            device={shownDevice}
            onDevice={showOn}
            previewApp={previewApp}
            onPreviewApp={setPreviewApp}
            previewDark={previewDark}
            yaw={yaw}
            showCue={showCue}
          />
          <div className="adm-field">
            <span className="adm-label">Turn it round ({yaw}°)</span>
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
            The preview uses the same devices as the website. Tap the icons or the apps to try them.
          </p>
        </div>
      </div>
    </div>
  );
}
