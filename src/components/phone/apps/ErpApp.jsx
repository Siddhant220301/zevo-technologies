"use client";

import { useState } from "react";
import {
  Bell,
  CalendarCheck,
  ChefHat,
  ChevronDown,
  ClipboardList,
  GraduationCap,
  Home,
  IndianRupee,
  LineChart,
  Users,
} from "lucide-react";

// IPS ERP (live university ERP): attendance against the 75% exam rule for
// MBA, BBA and BCA classes, plus the 72-question career test.
// Doorbeen (catering ERP): one P&L per brand. Figures are sample data.
const EXAM_LINE = 75;

const CLASSES = [
  { code: "MBA", name: "Core Finance · Sec A", present: 31, total: 38 },
  { code: "BBA", name: "Business Operations", present: 22, total: 30 },
  { code: "BCA", name: "Systems Lab · Batch 2", present: 32, total: 36 },
];

const BRANDS = [
  { id: "outdoors", name: "DB Outdoors", revenue: 482000, food: 31, staff: 18, week: [52, 64, 48, 70, 88, 96, 74] },
  { id: "flatbreads", name: "Flatbreads", revenue: 136000, food: 28, staff: 21, week: [40, 46, 44, 52, 61, 72, 58] },
  { id: "rotirasta", name: "Roti Rasta Aur Jaipur", revenue: 214000, food: 33, staff: 19, week: [48, 50, 57, 55, 69, 80, 66] },
];

const EVENTS = [
  { title: "Wedding reception", meta: "DB Outdoors · 450 guests · Sat", pill: "Confirmed", tone: "is-green" },
  { title: "Corporate lunch", meta: "Flatbreads · 120 boxes · Mon", pill: "Menu sent", tone: "is-orange" },
];

const pct = (a, b) => Math.round((a / b) * 100);
const inr = (n) => (n >= 100000 ? `₹${(n / 100000).toFixed(2)} L` : `₹${(n / 1000).toFixed(1)}k`);

function Ring({ value }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <div className="pa-ring">
      <svg viewBox="0 0 62 62" aria-hidden="true">
        <circle cx="31" cy="31" r={r} fill="none" stroke="var(--pa-fill)" strokeWidth="6" />
        <circle
          cx="31"
          cy="31"
          r={r}
          fill="none"
          stroke={value >= EXAM_LINE ? "var(--pa-accent)" : "var(--pa-red)"}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${(c * value) / 100} ${c}`}
          style={{ transition: "stroke-dasharray 0.6s cubic-bezier(0.2, 0.8, 0.2, 1)" }}
        />
      </svg>
      <span>{value}%</span>
    </div>
  );
}

function IpsScreen({ onNotify }) {
  const [classes, setClasses] = useState(CLASSES);
  const present = classes.reduce((s, c) => s + c.present, 0);
  const total = classes.reduce((s, c) => s + c.total, 0);
  const campus = pct(present, total);

  const markPresent = (code) => {
    setClasses((list) =>
      list.map((c) => (c.code === code && c.present < c.total ? { ...c, present: c.present + 1 } : c))
    );
    onNotify?.(`Marked present · ${code}`);
  };

  return (
    <>
      <div className="pa-title">
        Attendance
        <span className="pa-sub">Today · 3 classes · exam rule {EXAM_LINE}%</span>
      </div>
      <div className="pa-body">
        <div className="pa-card pa-erp-summary">
          <Ring value={campus} />
          <div className="pa-erp-rule">
            <strong>Campus average</strong>
            <div className="pa-bar">
              <i style={{ width: `${campus}%` }} />
              <b style={{ left: `${EXAM_LINE}%` }} />
            </div>
            <small>
              {present} of {total} present · {EXAM_LINE}% needed to sit exams
            </small>
          </div>
        </div>

        <span className="pa-caption">Live register</span>
        <div className="pa-list">
          {classes.map((c) => {
            const p = pct(c.present, c.total);
            const low = p < EXAM_LINE;
            return (
              <div key={c.code} className="pa-row">
                <span className="pa-badge">{c.code}</span>
                <div className="pa-row-main">
                  <span className="pa-row-title">{c.name}</span>
                  <span className="pa-row-meta">
                    {c.present}/{c.total} present{low ? " · below exam rule" : ""}
                  </span>
                </div>
                <span className={`pa-row-pct ${low ? "is-low" : ""}`}>{p}%</span>
                <button type="button" className="pa-mini-btn" onClick={() => markPresent(c.code)}>
                  Mark
                </button>
              </div>
            );
          })}
        </div>

        <div className="pa-card">
          <div className="pa-pnl-head">
            <strong style={{ fontSize: 11, fontWeight: 750 }}>Career test</strong>
            <span className="pa-pill is-blue">72 questions</span>
          </div>
          <div className="pa-bar" style={{ marginTop: 8 }}>
            <i style={{ width: "64%" }} />
          </div>
          <small className="pa-row-meta" style={{ display: "block", marginTop: 5 }}>
            214 students finished · reports ready for counselling
          </small>
        </div>

        <span className="pa-caption">Notices</span>
        <div className="pa-list">
          <div className="pa-row">
            <span className="pa-badge" style={{ background: "var(--pa-orange-soft)", color: "var(--pa-orange)" }}>
              <Bell size={12} />
            </span>
            <div className="pa-row-main">
              <span className="pa-row-title">Mid-term timetable published</span>
              <span className="pa-row-meta">Sent to students and parents · 9:10 AM</span>
            </div>
          </div>
          <div className="pa-row">
            <span className="pa-badge" style={{ background: "var(--pa-green-soft)", color: "var(--pa-green)" }}>
              <IndianRupee size={12} />
            </span>
            <div className="pa-row-main">
              <span className="pa-row-title">Fee reminders delivered</span>
              <span className="pa-row-meta">42 parents · on WhatsApp and SMS</span>
            </div>
          </div>
        </div>
      </div>

      <nav className="pa-tabbar" aria-hidden="true">
        <span className="pa-tab"><Home size={17} />Home</span>
        <span className="pa-tab is-on"><CalendarCheck size={17} />Attendance</span>
        <span className="pa-tab"><GraduationCap size={17} />Marks</span>
        <span className="pa-tab"><Users size={17} />Students</span>
      </nav>
    </>
  );
}

function DoorbeenScreen({ onNotify }) {
  const [brandId, setBrandId] = useState(BRANDS[0].id);
  const brand = BRANDS.find((b) => b.id === brandId) || BRANDS[0];
  const net = 100 - brand.food - brand.staff - 27;
  const maxWeek = Math.max(...brand.week);

  return (
    <>
      <div className="pa-title">
        {"Today’s P&L"}
        <span className="pa-sub">3 brands · live from billing and kitchen</span>
      </div>
      <div className="pa-body">
        <div className="pa-brands">
          {BRANDS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`pa-brand ${b.id === brandId ? "is-on" : ""}`}
              onClick={() => {
                setBrandId(b.id);
                onNotify?.(`P&L · ${b.name}`);
              }}
            >
              {b.name}
            </button>
          ))}
        </div>

        <div className="pa-card">
          <div className="pa-pnl-head">
            <span className="pa-caption">Revenue this week</span>
            <span className="pa-pill is-green">Net {net}%</span>
          </div>
          <div className="pa-pnl-big">{inr(brand.revenue)}</div>
          <div className="pa-pnl-grid">
            <div>
              <small>Food cost</small>
              <b>{brand.food}%</b>
            </div>
            <div>
              <small>Staff</small>
              <b>{brand.staff}%</b>
            </div>
            <div>
              <small>Net profit</small>
              <b>{inr((brand.revenue * net) / 100)}</b>
            </div>
          </div>
          <div className="pa-week" aria-hidden="true">
            {brand.week.map((v, i) => (
              <span
                key={i}
                className={i === brand.week.length - 1 ? "is-today" : ""}
                style={{ height: `${Math.round((v / maxWeek) * 100)}%` }}
              />
            ))}
          </div>
        </div>

        <span className="pa-caption">Upcoming events</span>
        <div className="pa-list">
          {EVENTS.map((e) => (
            <div key={e.title} className="pa-row">
              <span className="pa-badge" style={{ background: "rgba(180, 81, 31, 0.12)", color: "#b4511f" }}>
                <ClipboardList size={13} />
              </span>
              <div className="pa-row-main">
                <span className="pa-row-title">{e.title}</span>
                <span className="pa-row-meta">{e.meta}</span>
              </div>
              <span className={`pa-pill ${e.tone}`}>{e.pill}</span>
            </div>
          ))}
        </div>
      </div>

      <nav className="pa-tabbar" aria-hidden="true">
        <span className="pa-tab"><Home size={17} />Home</span>
        <span className="pa-tab"><ClipboardList size={17} />Orders</span>
        <span className="pa-tab"><ChefHat size={17} />Kitchen</span>
        <span className="pa-tab is-on"><LineChart size={17} />P&amp;L</span>
      </nav>
    </>
  );
}

export default function ErpApp({ initialPortal = "ips", onNotify }) {
  const [portal, setPortal] = useState(initialPortal === "doorbeen" ? "doorbeen" : "ips");
  const isIps = portal === "ips";

  const switchWorkspace = () => {
    const next = isIps ? "doorbeen" : "ips";
    setPortal(next);
    onNotify?.(next === "ips" ? "Workspace · IPS ERP" : "Workspace · Doorbeen");
  };

  return (
    <div className="pa-app">
      <div className="pa-toprow">
        <button type="button" className="pa-ws" onClick={switchWorkspace} aria-label="Switch workspace">
          <span className={`pa-ws-logo ${isIps ? "" : "is-doorbeen"}`}>{isIps ? "IPS" : "DB"}</span>
          {isIps ? "IPS ERP" : "Doorbeen"}
          <ChevronDown size={12} />
        </button>
        <span className="pa-avatar" aria-hidden="true">{isIps ? "RK" : "AS"}</span>
      </div>
      {isIps ? <IpsScreen onNotify={onNotify} /> : <DoorbeenScreen onNotify={onNotify} />}
    </div>
  );
}
