"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Activity,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Leaf,
  Lock,
  MessageCircle,
  RotateCw,
  Share,
  Smile,
} from "lucide-react";

// Agarwal Hospital: the real bilingual site (English and Hindi) for
// acupuncture and dental care, on a phone, with one-tap WhatsApp booking.
export const COPY = {
  en: {
    title: ["Expert care.", "Personalised treatment.", "Better health."],
    body: "Acupuncture and dental care under one roof.",
    book: "Book on WhatsApp",
    booked: "Request sent on WhatsApp",
    care: "Our care",
    acu: "Acupuncture",
    acuNote: "Pain relief and everyday wellness",
    dental: "Dental care",
    dentalNote: "Check-ups, cleaning and fillings",
    visit: "How a visit works",
    steps: ["Message us on WhatsApp", "Pick a time that suits you", "Meet your specialist"],
  },
  hi: {
    title: ["विशेषज्ञ देखभाल।", "व्यक्तिगत उपचार।", "बेहतर स्वास्थ्य।"],
    body: "एक्यूपंक्चर और दंत चिकित्सा एक ही छत के नीचे।",
    book: "WhatsApp पर बुक करें",
    booked: "WhatsApp पर अनुरोध भेजा गया",
    care: "हमारी सेवाएँ",
    acu: "एक्यूपंक्चर",
    acuNote: "दर्द से राहत और रोज़ की सेहत",
    dental: "दंत चिकित्सा",
    dentalNote: "जाँच, सफ़ाई और फ़िलिंग",
    visit: "विज़िट कैसे होती है",
    steps: ["WhatsApp पर संदेश भेजें", "अपना समय चुनें", "विशेषज्ञ से मिलें"],
  },
};

// Language and booking, shared with the tablet and laptop version
export function useSite(onNotify) {
  const [lang, setLang] = useState("en");
  const [booked, setBooked] = useState(false);
  const t = COPY[lang];

  const pickLang = (next) => {
    setLang(next);
    onNotify?.(next === "en" ? "Site language: English" : "Site language: हिन्दी");
  };

  const book = () => {
    setBooked(true);
    onNotify?.("Booking request sent");
  };

  return { lang, booked, t, pickLang, book };
}

export default function WebsiteApp({ onNotify }) {
  const { lang, booked, t, pickLang, book } = useSite(onNotify);

  return (
    <div className="pa-app pa-app--bare">
      <div className="pa-site">
        <div className="pa-site-nav">
          <span className="pa-site-brand">
            <span className="pa-site-cross">
              <Activity size={12} strokeWidth={2.8} />
            </span>
            Agarwal Hospital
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

        <div className="pa-site-hero" lang={lang}>
          <Image src="/photos/phone-hospital.webp" alt="" fill sizes="300px" />
          <h4>
            {t.title.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h4>
          <p>{t.body}</p>
          <button type="button" className={`pa-btn ${booked ? "is-booked" : ""}`} onClick={book}>
            {booked ? <Check size={14} /> : <MessageCircle size={14} />}
            {booked ? t.booked : t.book}
          </button>
        </div>

        <b className="pa-site-h">{t.care}</b>
        <div className="pa-site-services">
          <div className="pa-site-service">
            <i>
              <Leaf size={14} />
            </i>
            <b>{t.acu}</b>
            <small>{t.acuNote}</small>
          </div>
          <div className="pa-site-service">
            <i>
              <Smile size={14} />
            </i>
            <b>{t.dental}</b>
            <small>{t.dentalNote}</small>
          </div>
        </div>

        <b className="pa-site-h">{t.visit}</b>
        <ol className="pa-site-steps">
          {t.steps.map((step, i) => (
            <li key={step}>
              <i>{i + 1}</i>
              {step}
            </li>
          ))}
        </ol>
      </div>

      <div className="pa-safari" aria-hidden="true">
        <div className="pa-safari-url">
          <span style={{ fontWeight: 600 }}>aA</span>
          <span>
            <Lock size={9} />
            Agarwal Hospital
          </span>
          <RotateCw size={11} />
        </div>
        <div className="pa-safari-tools">
          <ChevronLeft size={17} />
          <ChevronRight size={17} style={{ opacity: 0.35 }} />
          <Share size={15} />
          <BookOpen size={15} />
          <Copy size={15} />
        </div>
      </div>
    </div>
  );
}
