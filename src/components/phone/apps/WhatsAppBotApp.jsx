"use client";

import { useEffect, useState } from "react";
import { CheckCheck, ChevronLeft, Mic, Phone, Plus, Video } from "lucide-react";

// WhatsApp automation: a business account that books appointments on its own.
// The chat plays by itself; tapping a slot drives it. Sample business.
const SLOTS = ["Today, 5:30 PM", "Tomorrow, 11:00 AM"];
// How long each scripted step waits before the next (ms)
const STEP_DELAY = { 0: 700, 1: 1200, 3: 600, 4: 1300 };

function Ticks() {
  return <CheckCheck size={10} color="#53bdeb" strokeWidth={2.4} style={{ marginLeft: 3, verticalAlign: -2 }} />;
}

function Typing() {
  return (
    <div className="pa-typing" aria-label="typing">
      <i />
      <i />
      <i />
    </div>
  );
}

// The conversation, shared with the tablet and laptop version
export function useBooking({ active, onNotify }) {
  const [step, setStep] = useState(0);
  const [slot, setSlot] = useState(SLOTS[1]);
  const [byUser, setByUser] = useState(false);

  useEffect(() => {
    if (!active) return undefined;
    if (step === 2) {
      // Nobody tapped: the visitor still sees the whole flow
      const auto = window.setTimeout(() => setStep(3), 3800);
      return () => window.clearTimeout(auto);
    }
    if (step === 5) {
      if (byUser) return undefined;
      const replay = window.setTimeout(() => setStep(0), 7000);
      return () => window.clearTimeout(replay);
    }
    const id = window.setTimeout(() => setStep((s) => s + 1), STEP_DELAY[step]);
    return () => window.clearTimeout(id);
  }, [step, byUser, active]);

  const pick = (s) => {
    if (step !== 2) return;
    setSlot(s);
    setByUser(true);
    setStep(3);
    onNotify?.(`Booked: ${s}`);
  };

  return { step, slot, pick };
}

export default function WhatsAppBotApp({ onNotify, active = true }) {
  const chat = useBooking({ active, onNotify });

  return (
    <div className="pa-app pa-app--bare">
      <div className="pa-chat">
        <div className="pa-chat-head">
          <ChevronLeft size={18} color="#027eb5" />
          <span className="pa-chat-avatar">SD</span>
          <div className="pa-chat-name">
            <b>Smile Dental Studio</b>
            <small>Business account</small>
          </div>
          <Video size={16} color="#027eb5" />
          <Phone size={14} color="#027eb5" style={{ marginLeft: 8 }} />
        </div>

        <ChatLog {...chat} />

        <div className="pa-chat-input" aria-hidden="true">
          <Plus size={17} color="#027eb5" />
          <span>Message</span>
          <i className="pa-chat-send">
            <Mic size={14} />
          </i>
        </div>
      </div>
    </div>
  );
}

export function ChatLog({ step, slot, pick }) {
  return (
    <div className="pa-chat-log">
      <span className="pa-day">Monday</span>
      <div className="pa-msg is-in">
        Hi Priya, your cleaning is done. The next check-up is due in 6 months. We will remind you here.
        <time>17:20</time>
      </div>
      <div className="pa-msg is-out">
        Thank you!
        <time>
          17:24
          <Ticks />
        </time>
      </div>
      <span className="pa-day">Today</span>
      <div className="pa-msg is-out">
        Hi, I need a dental check-up this week
        <time>
          10:41
          <Ticks />
        </time>
      </div>

      {step === 1 && <Typing />}

      {step >= 2 && (
        <div className="pa-msg is-in">
          Hello! I can book that for you right now. Which slot suits you?
          <time>10:41</time>
        </div>
      )}

      {step === 2 && (
        <div className="pa-replies">
          {SLOTS.map((s) => (
            <button key={s} type="button" onClick={() => pick(s)}>
              {s}
            </button>
          ))}
        </div>
      )}

      {step >= 3 && (
        <div className="pa-msg is-out">
          {slot}
          <time>
            10:42
            <Ticks />
          </time>
        </div>
      )}

      {step === 4 && <Typing />}

      {step >= 5 && (
        <div className="pa-msg is-in">
          You are booked.
          <div className="pa-msg-card">
            <b>Dental check-up</b>
            <br />
            {slot}
            <br />
            Token 14, reminder 2 hours before
          </div>
          Reply 1 to reschedule or 2 to cancel.
          <time>10:42</time>
        </div>
      )}
    </div>
  );
}
