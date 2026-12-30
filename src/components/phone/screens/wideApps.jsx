"use client";

import Image from "next/image";
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  CalendarCheck,
  CalendarDays,
  ChefHat,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CloudOff,
  CloudUpload,
  Copy,
  GraduationCap,
  Home,
  IndianRupee,
  LayoutGrid,
  Leaf,
  LineChart,
  Lock,
  MapPin,
  MessageCircle,
  Minus,
  Navigation,
  Package,
  Pause,
  Play,
  Plus,
  ReceiptText,
  Search,
  Share,
  Smile,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { BRANDS, EVENTS, EXAM_LINE, Ring, WEEK_DAYS, inr, pct, useRegister } from "@/components/phone/apps/ErpApp";
import { useSite } from "@/components/phone/apps/WebsiteApp";
import { ChatLog, useBooking } from "@/components/phone/apps/WhatsAppBotApp";
import { CHAPTERS, CHAPTER_SECONDS, TOTAL, fmt, useFilm } from "@/components/phone/apps/FilmReelApp";
import { MENU, OTHER_TICKETS, PAY, clock, money, useTable } from "@/components/phone/apps/RestaurantPosApp";
import { RouteMap, STOPS, useVisits } from "@/components/phone/apps/MobilePwaApp";
import { useState } from "react";

// The six products as they look on a tablet and on a laptop. Data and
// behaviour come from the phone apps; every figure is sample data, as there.

/* ------------------------------ Frames ------------------------------ */
// The top of a browser window on the laptop
function WindowBar({ title, dark = false }) {
  return (
    <div className={`dx-bar ${dark ? "is-black" : ""}`} aria-hidden="true">
      <span className="dx-lights">
        <i />
        <i />
        <i />
      </span>
      <ChevronLeft size={12} />
      <ChevronRight size={12} style={{ opacity: 0.4 }} />
      <span className="dx-address">
        <Lock size={7.5} />
        {title}
      </span>
      <Share size={10} />
      <Plus size={12} />
      <Copy size={10} />
    </div>
  );
}

// A business app: a sidebar on the laptop, tabs along the bottom on the tablet
function Workspace({ device, accent, logo, name, user, nav, at, title, sub, actions, children }) {
  const head = (
    <header className="dx-head">
      <div>
        <b>{title}</b>
        <span>{sub}</span>
      </div>
      {actions}
    </header>
  );

  if (device === "laptop") {
    return (
      <div className="pa-app pa-app--bare dx-win" data-accent={accent}>
        <WindowBar title={name} />
        <div className="dx-work">
          <aside className="dx-side" aria-hidden="true">
            <span className="dx-brand">
              {logo}
              {name}
            </span>
            {nav.map(([Icon, label], i) => (
              <span key={label} className={`dx-nav ${i === at ? "is-on" : ""}`}>
                <Icon size={11} strokeWidth={2.1} />
                {label}
              </span>
            ))}
            <span className="dx-user">
              <span className="pa-avatar">{user[0]}</span>
              {user[1]}
            </span>
          </aside>
          <section className="dx-main">
            {head}
            {children}
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="pa-app dx-pad" data-accent={accent}>
      <div className="pa-toprow">
        <span className="pa-ws">
          {logo}
          {name}
        </span>
        <span className="pa-avatar" aria-hidden="true">
          {user[0]}
        </span>
      </div>
      {head}
      <section className="dx-main">{children}</section>
      <nav className="pa-tabbar" aria-hidden="true">
        {nav.slice(0, 5).map(([Icon, label], i) => (
          <span key={label} className={`pa-tab ${i === at ? "is-on" : ""}`}>
            <Icon size={18} />
            {label}
          </span>
        ))}
      </nav>
    </div>
  );
}

function Kpi({ label, value, note, tone = "" }) {
  return (
    <div className="dx-kpi">
      <small>{label}</small>
      <b>{value}</b>
      {note && <span className={tone}>{note}</span>}
    </div>
  );
}

function Bars({ values, labels, top, bottom = 0, line, unit = "" }) {
  const height = (v) => `${Math.round(((v - bottom) / (top - bottom)) * 100)}%`;
  return (
    <div className="dx-bars" aria-hidden="true">
      <div className="dx-bars-plot">
        {line !== undefined && <i className="dx-bars-line" style={{ bottom: height(line) }} />}
        {values.map((v, i) => (
          <span key={i} className={i === values.length - 1 ? "is-now" : ""} style={{ height: height(v) }}>
            {unit && <em>{`${v}${unit}`}</em>}
          </span>
        ))}
      </div>
      <div className="dx-bars-days">
        {labels.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
    </div>
  );
}

function Panel({ title, side, className = "", children }) {
  return (
    <div className={`dx-panel ${className}`}>
      <div className="dx-panel-head">
        <b>{title}</b>
        {side}
      </div>
      {children}
    </div>
  );
}

function Line({ badge, tone, title, meta, children }) {
  return (
    <div className="pa-row">
      <span className="pa-badge" style={tone ? { background: `var(--pa-${tone}-soft)`, color: `var(--pa-${tone})` } : undefined}>
        {badge}
      </span>
      <div className="pa-row-main">
        <span className="pa-row-title">{title}</span>
        <span className="pa-row-meta">{meta}</span>
      </div>
      {children}
    </div>
  );
}

/* ------------------------------ 01 ERP ------------------------------ */
const NEAR_LINE = [
  ["AV", "Aman V.", "BBA, Business Operations", 71],
  ["SK", "Sneha K.", "MBA, Core Finance", 74],
];
const CAMPUS_WEEK = [79, 84, 81, 86, 80, 82];
const CAMPUS_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function IpsWide({ device, onNotify }) {
  const { classes, present, total, campus, markPresent } = useRegister(onNotify);
  const low = classes.filter((c) => pct(c.present, c.total) < EXAM_LINE).length;

  return (
    <Workspace
      device={device}
      logo={<span className="pa-ws-logo">IPS</span>}
      name="IPS ERP"
      user={["RK", "Faculty"]}
      nav={[
        [Home, "Home"],
        [CalendarCheck, "Attendance"],
        [GraduationCap, "Marks"],
        [Sparkles, "Placements"],
        [Users, "Students"],
        [IndianRupee, "Fees"],
        [CalendarDays, "Timetable"],
      ]}
      at={1}
      title="Attendance"
      sub="Today, 3 classes"
      actions={<span className="pa-pill is-green">Registers open</span>}
    >
      <div className="dx-kpis">
        <Kpi label="Present today" value={`${present} of ${total}`} note="All programmes" />
        <Kpi label="Average" value={`${campus}%`} note={`${EXAM_LINE}% needed`} />
        <Kpi label="Below the rule" value={`${low} class${low === 1 ? "" : "es"}`} note="Parents told" tone="is-red" />
        <Kpi label="Career test" value="214 done" note="72 questions" />
      </div>
      <div className="dx-cols">
        <Panel title="Live register" className="dx-wide">
          {classes.map((c) => {
            const p = pct(c.present, c.total);
            const isLow = p < EXAM_LINE;
            const meter = (
              <span className={`pa-bar dx-meter ${isLow ? "is-low" : ""}`}>
                <i style={{ width: `${p}%` }} />
                <b style={{ left: `${EXAM_LINE}%` }} />
              </span>
            );
            const count = isLow ? "Below the exam rule" : `${c.present} of ${c.total} present`;
            return (
              <Line key={c.code} badge={c.code} title={c.name} meta={device === "laptop" ? meter : count}>
                {device === "tablet" && meter}
                <span className={`pa-row-pct ${isLow ? "is-low" : ""}`}>{p}%</span>
                <button type="button" className="pa-mini-btn" onClick={() => markPresent(c.code)}>
                  Mark
                </button>
              </Line>
            );
          })}
          {device === "laptop" && (
            <>
              <b className="dx-sub">Students near the line</b>
              {NEAR_LINE.map(([initials, name, meta, p]) => (
                <Line key={name} badge={initials} tone="orange" title={name} meta={meta}>
                  <span className="pa-row-pct is-low">{p}%</span>
                  <span className="pa-pill is-orange">Reminded</span>
                </Line>
              ))}
            </>
          )}
        </Panel>
        <Panel title="This week" side={<span className="pa-pill is-blue">{campus}% today</span>}>
          <Bars values={[...CAMPUS_WEEK.slice(0, 5), campus]} labels={CAMPUS_DAYS} top={92} bottom={60} line={EXAM_LINE} />
        </Panel>
        <Panel title="Notices" className="dx-last">
          <Line badge={<Bell size={11} />} tone="orange" title="Mid-term timetable published" meta="Sent to students and parents" />
          <Line badge={<IndianRupee size={11} />} tone="green" title="Fee reminders delivered" meta="42 parents, on WhatsApp and SMS" />
        </Panel>
        {device === "tablet" && (
          <Panel title="Campus today" className="dx-ring">
            <Ring value={campus} />
          </Panel>
        )}
      </div>
    </Workspace>
  );
}

const MORE_EVENT = { title: "Birthday dinner", meta: "Roti Rasta, 60 guests, Tue", pill: "Quoted", tone: "is-blue" };

export function DoorbeenWide({ device, onNotify }) {
  const [brandId, setBrandId] = useState(BRANDS[0].id);
  const brand = BRANDS.find((b) => b.id === brandId) || BRANDS[0];
  const net = 100 - brand.food - brand.staff - 27;

  return (
    <Workspace
      device={device}
      accent="green"
      logo={<span className="pa-ws-logo is-doorbeen">D</span>}
      name="Doorbeen"
      user={["AS", "Owner"]}
      nav={[
        [Home, "Home"],
        [ClipboardList, "Events"],
        [ChefHat, "Kitchen"],
        [LineChart, "P&L"],
        [Boxes, "Stock"],
        [ReceiptText, "Purchases"],
        [Users, "Staff"],
      ]}
      at={3}
      title={"Today’s P&L"}
      sub="Live from billing and kitchen"
      actions={
        <div className="pa-brands">
          {BRANDS.map((b) => (
            <button
              key={b.id}
              type="button"
              className={`pa-brand ${b.id === brandId ? "is-on" : ""}`}
              onClick={() => {
                setBrandId(b.id);
                onNotify?.(b.name);
              }}
            >
              {b.name}
            </button>
          ))}
        </div>
      }
    >
      <div className="dx-kpis">
        <Kpi label="Revenue" value={inr(brand.revenue)} note={`Net ${net}%`} tone="is-green" />
        <Kpi label="Net profit" value={inr((brand.revenue * net) / 100)} note="After all costs" />
        <Kpi label="Food cost" value={`${brand.food}%`} note="Of revenue" />
        <Kpi label="Staff" value={`${brand.staff}%`} note="Of revenue" />
      </div>
      <div className="dx-cols">
        <Panel title="Revenue by day" side={<span className="pa-pill is-green">{brand.name}</span>} className="dx-wide">
          <Bars values={brand.week} labels={WEEK_DAYS} top={Math.max(...brand.week)} />
        </Panel>
        <Panel title="Upcoming events">
          {(device === "laptop" ? [...EVENTS, MORE_EVENT] : EVENTS).map((e) => (
            <Line key={e.title} badge={<ClipboardList size={11} />} title={e.title} meta={e.meta}>
              <span className={`pa-pill ${e.tone}`}>{e.pill}</span>
            </Line>
          ))}
        </Panel>
        <Panel title="Stock to order" className="dx-last">
          <Line badge={<Package size={11} />} title="Paneer and basmati rice" meta="Enough until Friday">
            <span className="pa-pill is-red">Low</span>
          </Line>
          {device === "tablet" && (
            <Line badge={<Package size={11} />} title="Serving trays, 120" meta="Arriving Thursday">
              <span className="pa-pill is-green">Ordered</span>
            </Line>
          )}
        </Panel>
      </div>
    </Workspace>
  );
}

/* ------------------------------ 02 Website ------------------------------ */
const SITE_LINKS = {
  en: ["Home", "About", "Acupuncture", "Dental care", "Doctors", "Contact"],
  hi: ["होम", "परिचय", "एक्यूपंक्चर", "दंत चिकित्सा", "डॉक्टर", "संपर्क"],
};

export function HospitalWide({ device, onNotify }) {
  const { lang, booked, t, pickLang, book } = useSite(onNotify);

  return (
    <div className="pa-app pa-app--bare dx-win">
      <WindowBar title="Agarwal Hospital" />
      <div className="dx-site" lang={lang}>
        <div className="pa-site-nav">
          <span className="pa-site-brand">
            <span className="pa-site-cross">
              <Activity size={11} strokeWidth={2.8} />
            </span>
            Agarwal Hospital
          </span>
          <span className="dx-site-links" aria-hidden="true">
            {SITE_LINKS[lang].map((label, i) => (
              <span key={label} className={i === 0 ? "is-on" : ""}>
                {label}
              </span>
            ))}
          </span>
          <div className="pa-lang" role="group" aria-label="Language">
            <button type="button" className={lang === "en" ? "is-on" : ""} onClick={() => pickLang("en")}>
              EN
            </button>
            <button type="button" className={lang === "hi" ? "is-on" : ""} onClick={() => pickLang("hi")}>
              हिन्दी
            </button>
          </div>
        </div>

        <div className="dx-site-hero">
          <span className="dx-site-photo">
            <Image src="/photos/device-hospital.webp" alt="" fill sizes="320px" />
          </span>
          <div className="dx-site-words">
            <h4>
              {t.title.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h4>
            <p>{t.body}</p>
            <button type="button" className={`pa-btn ${booked ? "is-booked" : ""}`} onClick={book}>
              {booked ? <Check size={12} /> : <MessageCircle size={12} />}
              {booked ? t.booked : t.book}
            </button>
          </div>
        </div>

        <div className="dx-site-row">
          <div className="pa-site-service">
            <i>
              <Leaf size={13} />
            </i>
            <b>{t.acu}</b>
            <small>{t.acuNote}</small>
          </div>
          <div className="pa-site-service">
            <i>
              <Smile size={13} />
            </i>
            <b>{t.dental}</b>
            <small>{t.dentalNote}</small>
          </div>
          <div className="dx-site-visit">
            <b>{t.visit}</b>
            <ol className="pa-site-steps">
              {t.steps.map((step, i) => (
                <li key={step}>
                  <i>{i + 1}</i>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ 03 WhatsApp ------------------------------ */
// The same booking, seen from the business: the assistant answers by itself
const CHATS = [
  ["PS", "Priya S.", "Dental check-up", "10:42"],
  ["AM", "Arjun M.", "Invoice for March sent", "10:20"],
  ["RK", "Ritu K.", "Reminder: tomorrow, 4 PM", "9:58"],
  ["DV", "Dev V.", "Your report is ready", "9:31"],
  ["NS", "Neha S.", "Thanks, see you then", "Mon"],
  ["KJ", "Karan J.", "Moved to Friday, 11 AM", "Mon"],
  ["IT", "Isha T.", "Payment received", "Sun"],
];

export function WhatsAppWide({ device, active, onNotify }) {
  const chat = useBooking({ active, onNotify });
  const done = chat.step >= 5;

  return (
    <div className="pa-app pa-app--bare dx-win">
      {device === "laptop" && <WindowBar title="Smile Dental Studio, inbox" />}
      <div className="dx-inbox">
        <aside className="dx-chats" aria-hidden="true">
          <b>Chats</b>
          <span className="dx-search">
            <Search size={9} />
            Search
          </span>
          {CHATS.map(([initials, name, last, time], i) => (
            <span key={name} className={`dx-chat-row ${i === 0 ? "is-on" : ""}`}>
              <i data-tone={i % 4}>{initials}</i>
              <span>
                <b>{name}</b>
                <small>{last}</small>
              </span>
              <time>{time}</time>
            </span>
          ))}
        </aside>

        <div className="pa-chat">
          <div className="pa-chat-head">
            <span className="pa-chat-avatar">PS</span>
            <div className="pa-chat-name">
              <b>Priya S.</b>
              <small>Answered by the booking assistant</small>
            </div>
            <span className="pa-pill is-green">Automatic</span>
          </div>
          <ChatLog {...chat} />
          {device === "tablet" && (
            <div className="pa-chat-input" aria-hidden="true">
              <Plus size={16} color="#027eb5" />
              <span>Take over and reply</span>
            </div>
          )}
        </div>

        {device === "laptop" && (
          <aside className="dx-booking" aria-hidden="true">
            <b>Booking</b>
            <dl>
              <dt>Patient</dt>
              <dd>Priya S.</dd>
              <dt>For</dt>
              <dd>Dental check-up</dd>
              <dt>Slot</dt>
              <dd>{chat.step >= 3 ? chat.slot : "Choosing…"}</dd>
            </dl>
            <span className={`dx-tick ${chat.step >= 2 ? "is-on" : ""}`}>
              <Check size={9} strokeWidth={3} /> Slots offered
            </span>
            <span className={`dx-tick ${done ? "is-on" : ""}`}>
              <Check size={9} strokeWidth={3} /> Token 14 sent
            </span>
            <span className={`dx-tick ${done ? "is-on" : ""}`}>
              <Check size={9} strokeWidth={3} /> Reminder set
            </span>
          </aside>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ 04 Product films ------------------------------ */
export function FilmsWide({ device, active, onNotify }) {
  const { playing, aspect, time, index, chapter, progress, togglePlay, seek, jump, pickAspect } = useFilm({ active, onNotify });

  const player = (
    <div className={`pa-player ${aspect === "wide" ? "is-wide" : "is-tall"} ${playing && active ? "" : "is-paused"}`}>
      <div key={chapter.id} className={`pa-scene is-${chapter.id}`}>
        <Image src={chapter.src} alt="" fill sizes="420px" />
        <span className="pa-scene-caption">{chapter.line}</span>
      </div>
    </div>
  );
  const controls = (
    <div className="pa-controls">
      <button type="button" className="pa-play" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
      </button>
      <span className="pa-time">
        {fmt(time)} / {fmt(TOTAL)}
      </span>
      <div className="pa-seg" role="group" aria-label="Format">
        <button type="button" className={aspect === "wide" ? "is-on" : ""} onClick={() => pickAspect("wide")}>
          16:9
        </button>
        <button type="button" className={aspect === "tall" ? "is-on" : ""} onClick={() => pickAspect("tall")}>
          9:16
        </button>
      </div>
    </div>
  );
  // Every chapter as a strip of its own frames, with the playhead over it
  const timeline = (
    <button type="button" className="dx-timeline" onClick={seek} aria-label="Seek">
      {CHAPTERS.map((c, i) => (
        <span key={c.id} className={i === index ? "is-on" : ""}>
          {[0, 1, 2].map((n) => (
            <i key={n}>
              <Image src={c.src} alt="" fill sizes="96px" />
            </i>
          ))}
          <em>{c.title}</em>
        </span>
      ))}
      <b style={{ left: `${progress}%` }} />
    </button>
  );
  const list = (
    <div className="pa-chapters">
      {CHAPTERS.map((c, i) => (
        <button key={c.id} type="button" className={`pa-chapter ${i === index ? "is-on" : ""}`} onClick={() => jump(i)}>
          <span className="pa-chapter-thumb">
            <Image src={c.src} alt="" fill sizes="128px" />
          </span>
          <span className="pa-chapter-text">
            <b>{c.title}</b>
            <small>0:{CHAPTER_SECONDS}</small>
          </span>
        </button>
      ))}
    </div>
  );

  return (
    <div className="pa-app pa-app--bare dx-win dx-films">
      {device === "laptop" && <WindowBar title="Product films" dark />}
      <div className="dx-studio">
        {device === "tablet" && <b className="dx-films-title">Product films</b>}
        <div className="dx-view">{player}</div>
        <div className="dx-film-side">
          <div className="pa-now">
            <b>{chapter.title}</b>
            <span>{chapter.caption}</span>
          </div>
          {list}
        </div>
        <div className="dx-deck">
          {controls}
          {timeline}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ 05 Restaurant ------------------------------ */
const MORE_TICKETS = {
  fresh: { table: "T2", time: "0:38", items: ["2 × Masala Dosa", "2 × Filter Coffee"] },
  cooking: { table: "T11", time: "1:55", items: ["1 × Paneer Tikka", "3 × Butter Naan"] },
  ready: { table: "T4", time: "8:20", items: ["2 × Veg Biryani", "2 × Raita"] },
};
const RESTAURANT_NAV = [
  [ClipboardList, "Orders"],
  [ChefHat, "Kitchen"],
  [LayoutGrid, "Tables"],
  [UtensilsCrossed, "Menu"],
  [ReceiptText, "Bills"],
  [BarChart3, "Reports"],
];

function Ticket({ table, time, items, tone, isNew }) {
  return (
    <div className={`pa-ticket ${isNew ? "is-new" : ""} ${tone === "is-green" ? "is-ready" : ""}`}>
      <div className="pa-ticket-head">
        {table}
        <time>{time}</time>
      </div>
      <ul>
        {items.map((it) => (
          <li key={it}>{it}</li>
        ))}
      </ul>
    </div>
  );
}

export function RestaurantWide({ device, active, onNotify }) {
  const { qty, lines, subtotal, cgst, total, sent, elapsed, pay, paid, change, send, collect, choosePay } = useTable({
    active,
    onNotify,
  });
  const logo = (
    <span className="pa-ws-logo dx-logo-orange">
      <UtensilsCrossed size={10} strokeWidth={2.4} />
    </span>
  );

  if (device === "laptop") {
    const board = [
      ["New", "is-blue", [{ table: "T7", time: clock(elapsed), items: lines.map((d) => `${qty[d.id]} × ${d.name}`), isNew: true }, MORE_TICKETS.fresh]],
      ["Cooking", "is-orange", [...OTHER_TICKETS.filter((t) => !t.ready), MORE_TICKETS.cooking]],
      ["Ready", "is-green", [...OTHER_TICKETS.filter((t) => t.ready), MORE_TICKETS.ready]],
    ];
    return (
      <Workspace
        device={device}
        accent="orange"
        logo={logo}
        name="Restaurant"
        user={["FM", "Floor"]}
        nav={RESTAURANT_NAV}
        at={1}
        title="Kitchen screen"
        sub="Every order from the table QR, in seconds"
        actions={<span className="pa-pill is-green">3.2 s from table to kitchen</span>}
      >
        <div className="dx-board">
          {board.map(([name, tone, tickets]) => (
            <div key={name} className="dx-lane">
              <div className="dx-lane-head">
                <b>{name}</b>
                <span className={`pa-pill ${tone}`}>{tickets.length}</span>
              </div>
              {tickets.map((ticket) => (
                <Ticket key={ticket.table} table={ticket.table} time={ticket.time} items={ticket.items} isNew={ticket.isNew} tone={tone} />
              ))}
            </div>
          ))}
        </div>
      </Workspace>
    );
  }

  return (
    <Workspace
      device={device}
      accent="orange"
      logo={logo}
      name="Restaurant"
      user={["FM", "Floor"]}
      nav={RESTAURANT_NAV}
      at={0}
      title="Table 7"
      sub="Ordered from the table QR"
      actions={<span className="pa-pill is-grey">12 tables live</span>}
    >
      <div className="dx-pos">
        <div className="pa-list">
          {MENU.map((d) => (
            <div key={d.id} className="pa-dish">
              <span className="pa-veg" aria-label="Veg" />
              <div className="pa-row-main">
                <span className="pa-row-title">{d.name}</span>
                <span className="pa-row-meta">₹{d.price}</span>
              </div>
              <div className={`pa-stepper ${qty[d.id] ? "" : "is-empty"}`}>
                <button type="button" aria-label={`Remove ${d.name}`} onClick={() => change(d.id, -1)}>
                  <Minus size={11} />
                </button>
                <span>{qty[d.id]}</span>
                <button type="button" aria-label={`Add ${d.name}`} onClick={() => change(d.id, 1)}>
                  <Plus size={11} />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="dx-panel dx-bill">
          <div className="dx-panel-head">
            <b>Bill</b>
            <span className="pa-pill is-orange">Open</span>
          </div>
          {lines.map((d) => (
            <div key={d.id} className="pa-bill-row">
              <span>
                {qty[d.id]} × {d.name}
              </span>
              <span>{money(d.price * qty[d.id])}</span>
            </div>
          ))}
          <div className="pa-bill-row dx-bill-sum">
            <span>Dishes</span>
            <span>{money(subtotal)}</span>
          </div>
          <div className="pa-bill-row">
            <span>GST 5%</span>
            <span>{money(cgst * 2)}</span>
          </div>
          <div className="pa-bill-row is-total">
            <span>Total</span>
            <span>{money(total)}</span>
          </div>
        </div>

        <div className="pa-seg" role="group" aria-label="Payment">
          {PAY.map(({ id, label, Icon }) => (
            <button key={id} type="button" className={pay === id ? "is-on" : ""} onClick={() => choosePay(id)}>
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>
        <div className="dx-pos-end">
          <button type="button" className={`pa-btn dx-btn-soft ${sent ? "is-done" : ""}`} onClick={send}>
            {sent ? <Check size={13} /> : <ChefHat size={13} />}
            {sent ? "In the kitchen" : "Send to the kitchen"}
          </button>
          <button type="button" className={`pa-btn ${paid ? "is-done" : ""}`} onClick={collect}>
            {paid ? <Check size={13} /> : null}
            {paid ? "Paid" : `Collect ${money(total)}`}
          </button>
        </div>
      </div>
    </Workspace>
  );
}

/* ------------------------------ 06 Field app ------------------------------ */
const TEAM = [
  ["AP", "Asha P.", "2 of 4 visits", "is-blue", "On the way"],
  ["NR", "Nisha R.", "1 of 5 visits", "is-blue", "At a shop"],
  ["MR", "Manoj R.", "3 of 3 visits", "is-green", "Done"],
];

export function FieldWide({ device, onNotify }) {
  const { done, pending, next, checkIn, sync } = useVisits(onNotify);
  const visits = STOPS.map((s) => {
    const isDone = done.includes(s.id);
    const isNext = s.id === next?.id;
    return (
      <Line
        key={s.id}
        badge={isDone ? <Check size={12} /> : <Navigation size={11} />}
        tone={isDone ? "green" : undefined}
        title={s.name}
        meta={isDone && s.id !== "shree" ? "Checked in, place confirmed" : s.meta}
      >
        <span className={`pa-pill ${isDone ? "is-green" : isNext ? "is-blue" : "is-grey"}`}>
          {isDone ? "Done" : isNext ? "Next" : "Later"}
        </span>
      </Line>
    );
  });
  const syncPill = (
    <button type="button" className={`pa-pill ${pending ? "is-orange" : "is-green"} pa-sync`} onClick={sync}>
      {pending ? <CloudOff size={10} /> : <CloudUpload size={10} />}
      {pending ? `Offline, ${pending} to sync` : "All synced"}
    </button>
  );
  const button = (
    <button type="button" className={`pa-btn ${next ? "" : "is-done"}`} onClick={checkIn}>
      {next ? <MapPin size={12} /> : <Check size={13} />}
      {next ? `Check in at ${next.name}` : "All visits done today"}
    </button>
  );

  return (
    <Workspace
      device={device}
      accent="violet"
      logo={
        <span className="pa-ws-logo dx-logo-violet">
          <MapPin size={10} strokeWidth={2.4} />
        </span>
      }
      name="Field team"
      user={device === "laptop" ? ["OF", "Office"] : ["VS", "Sales"]}
      nav={[
        [Home, "Today"],
        [MapPin, "Visits"],
        [ClipboardList, "Orders"],
        [Users, "Team"],
        [BarChart3, "Reports"],
      ]}
      at={0}
      title={device === "laptop" ? "Team on the road" : "Today’s visits"}
      sub={device === "laptop" ? "Check-ins arrive from the app, with the place confirmed" : "3 stops, 6.4 km. Works without signal."}
      actions={syncPill}
    >
      <div className="dx-field">
        <RouteMap done={done} next={next} />
        <Panel title={device === "laptop" ? "Vikram S., today" : "Stops"}>{visits}</Panel>
        {device === "laptop" ? (
          <Panel title="Team" className="dx-last">
            {TEAM.map(([initials, name, meta, tone, state]) => (
              <Line key={name} badge={initials} title={name} meta={meta}>
                <span className={`pa-pill ${tone}`}>{state}</span>
              </Line>
            ))}
          </Panel>
        ) : (
          button
        )}
      </div>
    </Workspace>
  );
}
