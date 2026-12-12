"use client";

import { useState } from "react";
import { BookOpen, Check, ChevronLeft, ChevronRight, Copy, Leaf, Lock, MessageCircle, Plus, RotateCw, Share, Smile } from "lucide-react";

// Agarwal Hospital: the bilingual site (English / Hindi) for acupuncture and
// dental care, with one-tap WhatsApp booking, shown in mobile Safari.
const COPY = {
  en: {
    kicker: "Acupuncture & Dental",
    title: "Gentle care for pain relief and healthy smiles",
    body: "Experienced doctors, clear advice and appointments that fit your week.",
    book: "Book on WhatsApp",
    booked: "Request sent on WhatsApp",
    acu: "Acupuncture",
    acuNote: "Pain relief and everyday wellness",
    dental: "Dental",
    dentalNote: "Check-ups, cleaning and fillings",
    tap: "One tap opens WhatsApp with your request ready",
  },
  hi: {
    kicker: "एक्यूपंक्चर और डेंटल",
    title: "दर्द से राहत और स्वस्थ मुस्कान की देखभाल",
    body: "अनुभवी डॉक्टर, साफ़ सलाह और आपके समय पर अपॉइंटमेंट।",
    book: "WhatsApp पर बुक करें",
    booked: "WhatsApp पर अनुरोध भेजा गया",
    acu: "एक्यूपंक्चर",
    acuNote: "दर्द से राहत और रोज़ की सेहत",
    dental: "डेंटल",
    dentalNote: "जाँच, सफ़ाई और फ़िलिंग",
    tap: "एक टैप में WhatsApp पर बुकिंग",
  },
};

export default function WebsiteApp({ onNotify }) {
  const [lang, setLang] = useState("en");
  const [booked, setBooked] = useState(false);
  const t = COPY[lang];

  const pickLang = (next) => {
    setLang(next);
    onNotify?.(next === "en" ? "Site language · English" : "Site language · हिंदी");
  };

  const book = () => {
    setBooked(true);
    onNotify?.("WhatsApp booking · request sent");
  };

  return (
    <div className="pa-app" style={{ paddingTop: 0 }}>
      <div className="pa-site" style={{ paddingTop: 32 }}>
        <div className="pa-site-nav">
          <span className="pa-site-brand">
            <span className="pa-site-cross">
              <Plus size={14} strokeWidth={3.2} />
            </span>
            Agarwal Hospital
          </span>
          <div className="pa-lang" role="group" aria-label="Language">
            <button type="button" className={lang === "en" ? "is-on" : ""} onClick={() => pickLang("en")}>
              EN
            </button>
            <button type="button" className={lang === "hi" ? "is-on" : ""} onClick={() => pickLang("hi")}>
              हिं
            </button>
          </div>
        </div>

        <div className="pa-site-hero">
          <span className="pa-site-kicker">{t.kicker}</span>
          <h4>{t.title}</h4>
          <p>{t.body}</p>
          <button type="button" className={`pa-btn ${booked ? "is-done" : "is-green"}`} onClick={book}>
            {booked ? <Check size={14} /> : <MessageCircle size={14} />}
            {booked ? t.booked : t.book}
          </button>
        </div>

        <div className="pa-site-services">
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
        </div>

        <div className="pa-site-hours">
          <i />
          {t.tap}
        </div>
      </div>

      <div className="pa-safari" aria-hidden="true">
        <div className="pa-safari-url">
          <span style={{ fontWeight: 700 }}>aA</span>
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
