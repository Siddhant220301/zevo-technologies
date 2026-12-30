"use client";

import { useState } from "react";
import { Check, ClipboardList, CloudOff, CloudUpload, Home, MapPin, Navigation, Plus, User } from "lucide-react";

// Mobile apps: an offline-first field app (installable PWA) for a sales team.
// Check-ins save on the phone and sync when the visitor taps the sync pill.
// Store names are sample data.
export const STOPS = [
  { id: "shree", name: "Shree Traders", meta: "9:40 AM, order ₹18,400", x: 20, y: 72 },
  { id: "gupta", name: "Gupta Kirana Store", meta: "1.2 km, 4 min away", x: 50, y: 36 },
  { id: "metro", name: "Metro Pharma", meta: "3.8 km, 11 min away", x: 82, y: 60 },
];

// The day's visits, shared with the tablet and laptop version
export function useVisits(onNotify) {
  const [done, setDone] = useState(["shree"]);
  const [pending, setPending] = useState(1);
  const next = STOPS.find((s) => !done.includes(s.id));

  const checkIn = () => {
    if (!next) return;
    setDone((d) => [...d, next.id]);
    setPending((p) => p + 1);
    onNotify?.("Checked in, saved offline");
  };

  const sync = () => {
    if (!pending) return;
    setPending(0);
    onNotify?.("Synced to the office");
  };

  return { done, pending, next, checkIn, sync };
}

export function RouteMap({ done, next }) {
  const route = STOPS.map((s) => `${s.x},${s.y}`).join(" ");
  const me = next || STOPS[STOPS.length - 1];
  return (
    <div className="pa-map" aria-hidden="true">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polyline
          points={route}
          fill="none"
          stroke="var(--pa-accent)"
          strokeWidth="1.6"
          strokeDasharray="3 2.4"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {STOPS.map((s) => (
        <span
          key={s.id}
          className={`pa-pin ${done.includes(s.id) ? "is-done" : s.id === next?.id ? "" : "is-later"}`}
          style={{ left: `${s.x}%`, top: `${s.y}%` }}
        />
      ))}
      <span className="pa-me" style={{ left: `${me.x - 9}%`, top: `${me.y + 12}%` }} />
    </div>
  );
}

export default function MobilePwaApp({ onNotify }) {
  const { done, pending, next, checkIn, sync } = useVisits(onNotify);
  const [installed, setInstalled] = useState(false);

  const install = () => {
    setInstalled(true);
    onNotify?.("Added to Home Screen");
  };

  return (
    <div className="pa-app" data-accent="violet">
      <div className="pa-toprow">
        <button type="button" className={`pa-pill ${pending ? "is-orange" : "is-green"} pa-sync`} onClick={sync}>
          {pending ? <CloudOff size={10} /> : <CloudUpload size={10} />}
          {pending ? `Offline, ${pending} to sync` : "All synced"}
        </button>
        <span className="pa-avatar" aria-hidden="true">
          VS
        </span>
      </div>
      <div className="pa-title">
        {"Today’s visits"}
        <span className="pa-sub">3 stops, 6.4 km. Works without signal.</span>
      </div>

      <div className="pa-body">
        {!installed && (
          <div className="pa-install">
            <span className="pa-install-icon">
              <MapPin size={13} />
            </span>
            <span style={{ flex: 1 }}>
              <b style={{ display: "block", fontSize: 10 }}>Install on your Home Screen</b>
              Opens like an app, no store needed
            </span>
            <button type="button" className="pa-mini-btn" onClick={install}>
              <Plus size={10} style={{ verticalAlign: -1 }} /> Add
            </button>
          </div>
        )}

        <RouteMap done={done} next={next} />

        <div className="pa-list">
          {STOPS.map((s) => {
            const isDone = done.includes(s.id);
            const isNext = s.id === next?.id;
            return (
              <div key={s.id} className="pa-row">
                <span
                  className="pa-badge"
                  style={isDone ? { background: "var(--pa-green-soft)", color: "var(--pa-green)" } : undefined}
                >
                  {isDone ? <Check size={13} /> : <Navigation size={12} />}
                </span>
                <div className="pa-row-main">
                  <span className="pa-row-title">{s.name}</span>
                  <span className="pa-row-meta">{isDone && s.id !== "shree" ? "Checked in, place confirmed" : s.meta}</span>
                </div>
                <span className={`pa-pill ${isDone ? "is-green" : isNext ? "is-blue" : "is-grey"}`}>
                  {isDone ? "Done" : isNext ? "Next" : "Later"}
                </span>
              </div>
            );
          })}
        </div>

        <button type="button" className={`pa-btn ${next ? "" : "is-done"}`} onClick={checkIn}>
          {next ? <MapPin size={13} /> : <Check size={14} />}
          {next ? `Check in at ${next.name}` : "All visits done today"}
        </button>
      </div>

      <nav className="pa-tabbar" aria-hidden="true">
        <span className="pa-tab is-on">
          <Home size={17} />
          Today
        </span>
        <span className="pa-tab">
          <MapPin size={17} />
          Visits
        </span>
        <span className="pa-tab">
          <ClipboardList size={17} />
          Orders
        </span>
        <span className="pa-tab">
          <User size={17} />
          Me
        </span>
      </nav>
    </div>
  );
}
