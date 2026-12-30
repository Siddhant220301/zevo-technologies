"use client";

import { useEffect, useState } from "react";
import { Banknote, Check, CreditCard, Minus, Plus, QrCode, Smartphone, Zap } from "lucide-react";

// Restaurant SaaS: a guest orders by QR, the ticket reaches the kitchen
// screen in under 5 seconds, and the bill carries 5% GST (2.5% CGST + 2.5%
// SGST) with UPI, card or cash. Until the visitor taps, it walks the flow.
export const MENU = [
  { id: "paneer", name: "Paneer Tikka", price: 280 },
  { id: "dal", name: "Dal Makhani", price: 240 },
  { id: "naan", name: "Butter Naan", price: 60 },
  { id: "biryani", name: "Veg Biryani", price: 260 },
  { id: "lassi", name: "Sweet Lassi", price: 90 },
];
const VIEWS = [
  { id: "order", label: "Order", title: "Table 7" },
  { id: "kitchen", label: "Kitchen", title: "Kitchen screen" },
  { id: "bill", label: "Bill", title: "Table 7, bill" },
];
export const PAY = [
  { id: "upi", label: "UPI", Icon: Smartphone },
  { id: "card", label: "Card", Icon: CreditCard },
  { id: "cash", label: "Cash", Icon: Banknote },
];
export const OTHER_TICKETS = [
  { table: "T3", time: "6:12", items: ["2 × Veg Biryani", "1 × Raita"], state: "Cooking", tone: "is-orange" },
  { table: "T9", time: "2:40", items: ["3 × Masala Dosa"], state: "Cooking", tone: "is-orange" },
  { table: "T5", time: "9:05", items: ["1 × Thali", "2 × Lassi"], state: "Ready", tone: "is-green", ready: true },
];

export const money = (n) => (Number.isInteger(n) ? `₹${n}` : `₹${n.toFixed(2)}`);
export const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

// One table's order, shared with the tablet and laptop version
export function useTable({ active, onNotify }) {
  const [view, setView] = useState("order");
  const [manual, setManual] = useState(false);
  const [qty, setQty] = useState({ paneer: 1, dal: 1, naan: 4, biryani: 0, lassi: 2 });
  const [sent, setSent] = useState(false);
  const [elapsed, setElapsed] = useState(4);
  const [pay, setPay] = useState("upi");
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (manual || !active) return undefined;
    const id = window.setInterval(() => {
      setView((v) => VIEWS[(VIEWS.findIndex((x) => x.id === v) + 1) % VIEWS.length].id);
    }, 3600);
    return () => window.clearInterval(id);
  }, [manual, active]);

  useEffect(() => {
    if (!active) return undefined;
    const id = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [active]);

  const lines = MENU.filter((d) => qty[d.id] > 0);
  const subtotal = lines.reduce((s, d) => s + d.price * qty[d.id], 0);
  const cgst = Math.round(subtotal * 2.5) / 100;
  const total = Math.round(subtotal + cgst * 2);
  const current = VIEWS.find((v) => v.id === view) || VIEWS[0];

  const go = (id) => {
    setManual(true);
    setView(id);
  };

  const change = (id, delta) => {
    setManual(true);
    setSent(false);
    setPaid(false);
    setQty((q) => ({ ...q, [id]: Math.max(0, Math.min(9, q[id] + delta)) }));
  };

  const send = () => {
    if (!subtotal) return;
    setSent(true);
    setElapsed(0);
    go("kitchen");
    onNotify?.("In the kitchen in 3.2 s");
  };

  const collect = () => {
    setManual(true);
    setPaid(true);
    const method = PAY.find((p) => p.id === pay)?.label || "UPI";
    onNotify?.(`${money(total)} paid by ${method}`);
  };
  const choosePay = (id) => {
    setManual(true);
    setPay(id);
    setPaid(false);
  };

  return { view, current, qty, lines, subtotal, cgst, total, sent, elapsed, pay, paid, go, change, send, collect, choosePay };
}

export default function RestaurantPosApp({ onNotify, active = true }) {
  const { view, current, qty, lines, subtotal, cgst, total, sent, elapsed, pay, paid, go, change, send, collect, choosePay } =
    useTable({ active, onNotify });

  return (
    <div className="pa-app" data-accent="orange">
      <div className="pa-toprow">
        <span className="pa-pill is-grey">12 tables live</span>
        <span className="pa-avatar" aria-hidden="true" style={{ background: "linear-gradient(140deg, #ffb066, #f0701a)" }}>
          FM
        </span>
      </div>
      <div className="pa-title">{current.title}</div>
      <div className="pa-body" style={{ paddingBottom: 26 }}>
        <div className="pa-seg" role="tablist">
          {VIEWS.map((v) => (
            <button key={v.id} type="button" role="tab" className={v.id === view ? "is-on" : ""} onClick={() => go(v.id)}>
              {v.label}
            </button>
          ))}
        </div>

        {view === "order" && (
          <>
            <div className="pa-card" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span className="pa-badge">
                <QrCode size={14} />
              </span>
              <div className="pa-row-main">
                <span className="pa-row-title">Ordered from the table QR</span>
                <span className="pa-row-meta">No app to install</span>
              </div>
            </div>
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
            <div className="pa-card">
              <div className="pa-bill-row">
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
            <button type="button" className={`pa-btn pa-btn--end ${sent ? "is-done" : ""}`} onClick={send}>
              {sent ? <Check size={14} /> : null}
              {sent ? "Sent to the kitchen" : "Send to the kitchen"}
            </button>
          </>
        )}

        {view === "kitchen" && (
          <>
            <div className="pa-speed">
              <Zap size={16} />
              <div>
                <b>3.2 s</b>
                <div>from the table to this screen</div>
              </div>
            </div>
            <div className="pa-kds">
              <div className="pa-ticket is-new">
                <div className="pa-ticket-head">
                  T7
                  <time>{clock(elapsed)}</time>
                </div>
                <ul>
                  {lines.map((d) => (
                    <li key={d.id}>
                      {qty[d.id]} × {d.name}
                    </li>
                  ))}
                </ul>
                <span className="pa-pill is-blue" style={{ alignSelf: "flex-start" }}>
                  New
                </span>
              </div>
              {OTHER_TICKETS.map((t) => (
                <div key={t.table} className={`pa-ticket ${t.ready ? "is-ready" : ""}`}>
                  <div className="pa-ticket-head">
                    {t.table}
                    <time>{t.time}</time>
                  </div>
                  <ul>
                    {t.items.map((it) => (
                      <li key={it}>{it}</li>
                    ))}
                  </ul>
                  <span className={`pa-pill ${t.tone}`} style={{ alignSelf: "flex-start" }}>
                    {t.state}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}

        {view === "bill" && (
          <>
            <div className="pa-card">
              {lines.map((d) => (
                <div key={d.id} className="pa-bill-row">
                  <span>
                    {qty[d.id]} × {d.name}
                  </span>
                  <span>{money(d.price * qty[d.id])}</span>
                </div>
              ))}
              <div className="pa-bill-row">
                <span>CGST 2.5%</span>
                <span>{money(cgst)}</span>
              </div>
              <div className="pa-bill-row">
                <span>SGST 2.5%</span>
                <span>{money(cgst)}</span>
              </div>
              <div className="pa-bill-row is-total">
                <span>Total</span>
                <span>{money(total)}</span>
              </div>
            </div>
            <div className="pa-seg" role="group" aria-label="Payment">
              {PAY.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={pay === id ? "is-on" : ""}
                  onClick={() => choosePay(id)}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}
                >
                  <Icon size={11} />
                  {label}
                </button>
              ))}
            </div>
            <div className="pa-paywith" data-method={pay}>
              {pay === "upi" ? <QrCode size={92} strokeWidth={1.4} /> : null}
              {pay === "card" ? <CreditCard size={58} strokeWidth={1.2} /> : null}
              {pay === "cash" ? <Banknote size={58} strokeWidth={1.2} /> : null}
              <span>{pay === "upi" ? "Scan with any UPI app" : pay === "card" ? "Tap or insert the card" : "Count the cash"}</span>
            </div>
            <button type="button" className={`pa-btn pa-btn--end ${paid ? "is-done" : ""}`} onClick={collect}>
              {paid ? <Check size={14} /> : null}
              {paid ? `Paid by ${PAY.find((p) => p.id === pay)?.label}` : `Collect ${money(total)}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
