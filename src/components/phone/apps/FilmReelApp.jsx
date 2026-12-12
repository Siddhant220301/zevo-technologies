"use client";

import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

// Product films: no finished videos ship with the site yet, so this plays an
// animated storyboard of three real projects, with play/pause, a scrubber
// with chapter marks and a 16:9 / 9:16 switch.
const CHAPTERS = [
  { id: "erp", tag: "IPS ERP", title: "IPS ERP", caption: "Attendance, marks and fees in one app" },
  { id: "doorbeen", tag: "DOORBEEN", title: "Doorbeen", caption: "Three kitchens, one live P&L" },
  { id: "pos", tag: "RESTAURANT SAAS", title: "Restaurant SaaS", caption: "QR order to kitchen in under 5 seconds" },
];
const CHAPTER_SECONDS = 10;
const TOTAL = CHAPTERS.length * CHAPTER_SECONDS;
const TICK = 0.25;

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function Scene({ chapter }) {
  return (
    <div className={`pa-scene is-${chapter.id}`}>
      <span className="pa-scene-tag">{chapter.tag}</span>
      {chapter.id === "erp" && (
        <div className="pa-scene-art" aria-hidden="true">
          <span style={{ height: "42%" }} />
          <span style={{ height: "66%" }} />
          <span style={{ height: "54%" }} />
          <span style={{ height: "82%" }} />
          <span style={{ height: "96%" }} />
        </div>
      )}
      {chapter.id === "doorbeen" && (
        <div className="pa-scene-tiles" aria-hidden="true">
          <span>DB Outdoors</span>
          <span>Flatbreads</span>
          <span>Roti Rasta</span>
        </div>
      )}
      {chapter.id === "pos" && (
        <div className="pa-scene-flow" aria-hidden="true">
          <span>QR order</span>→<span>Kitchen</span>→<span>Bill</span>
        </div>
      )}
      <div className="pa-scene-caption">{chapter.caption}</div>
    </div>
  );
}

export default function FilmReelApp({ onNotify, active = true }) {
  const [playing, setPlaying] = useState(true);
  const [aspect, setAspect] = useState("wide");
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!playing || !active) return undefined;
    const id = window.setInterval(() => setTime((t) => (t + TICK >= TOTAL ? 0 : t + TICK)), TICK * 1000);
    return () => window.clearInterval(id);
  }, [playing, active]);

  const index = Math.min(CHAPTERS.length - 1, Math.floor(time / CHAPTER_SECONDS));
  const chapter = CHAPTERS[index];
  const progress = (time / TOTAL) * 100;

  const togglePlay = () => {
    setPlaying((p) => !p);
    onNotify?.(playing ? "Film paused" : "Film playing");
  };

  const seek = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (!r.width) return;
    const f = Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width));
    setTime(Math.round((f * TOTAL) / TICK) * TICK);
  };

  const jump = (i) => {
    setTime(i * CHAPTER_SECONDS);
    setPlaying(true);
    onNotify?.(`Chapter · ${CHAPTERS[i].title}`);
  };

  const pickAspect = (next) => {
    setAspect(next);
    onNotify?.(next === "wide" ? "Format · 16:9 for web" : "Format · 9:16 for Reels");
  };

  return (
    <div className="pa-app" style={{ paddingTop: 0 }}>
      <div className="pa-film">
        <div className="pa-film-top">
          <b>Product films</b>
          <div className="pa-seg" role="group" aria-label="Format">
            <button type="button" className={aspect === "wide" ? "is-on" : ""} onClick={() => pickAspect("wide")}>
              16:9
            </button>
            <button type="button" className={aspect === "tall" ? "is-on" : ""} onClick={() => pickAspect("tall")}>
              9:16
            </button>
          </div>
        </div>

        <div className="pa-player-wrap">
          <div className={`pa-player ${aspect === "wide" ? "is-wide" : "is-tall"} ${playing ? "" : "is-paused"}`}>
            <Scene key={chapter.id} chapter={chapter} />
          </div>
        </div>

        <div className="pa-controls">
          <button type="button" className="pa-play" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause size={13} fill="currentColor" /> : <Play size={13} fill="currentColor" />}
          </button>
          <button type="button" className="pa-scrub" onClick={seek} aria-label="Seek">
            <span className="pa-scrub-track">
              <i style={{ width: `${progress}%` }} />
              <em style={{ left: "33.33%" }} />
              <em style={{ left: "66.66%" }} />
              <b style={{ left: `${progress}%` }} />
            </span>
          </button>
          <span className="pa-time">
            {fmt(time)} / {fmt(TOTAL)}
          </span>
        </div>

        <div className="pa-chapters">
          {CHAPTERS.map((c, i) => (
            <button key={c.id} type="button" className={`pa-chapter ${i === index ? "is-on" : ""}`} onClick={() => jump(i)}>
              <span className={`pa-chapter-thumb is-${c.id}`} />
              <div>
                <b>{c.title}</b>
                <small>{c.caption}</small>
              </div>
              <small style={{ fontSize: 8.5, opacity: 0.55 }}>0:{CHAPTER_SECONDS}</small>
            </button>
          ))}
        </div>

        <p className="pa-film-note">Storyboard preview · final films are cut from your real product</p>
      </div>
    </div>
  );
}
