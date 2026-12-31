"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Pause, Play } from "lucide-react";

// Product films: storyboards of three real projects, cut from their real
// screens, with play and pause, a scrubber with chapter marks and a switch
// between the wide format and the upright one for Reels.
export const CHAPTERS = [
  {
    id: "erp",
    title: "IPS ERP",
    line: "Every class, every mark.",
    caption: "Attendance, marks and placements in one system",
    src: "/photos/work-ips-erp.jpg",
  },
  {
    id: "doorbeen",
    title: "Doorbeen",
    line: "Every feast, planned.",
    caption: "Menus, events and stock for three branches",
    src: "/photos/work-doorbeen.jpg",
  },
  {
    id: "pos",
    title: "Restaurant SaaS",
    line: "Order. Cook. Bill.",
    caption: "From QR order to kitchen in under 5 seconds",
    src: "/photos/work-restaurant.jpg",
  },
];
export const CHAPTER_SECONDS = 10;
export const TOTAL = CHAPTERS.length * CHAPTER_SECONDS;
const TICK = 0.25;

export const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

// The player, shared with the tablet and laptop version
export function useFilm({ active, onNotify }) {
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
  };

  const pickAspect = (next) => {
    setAspect(next);
    onNotify?.(next === "wide" ? "Wide, for your website" : "Upright, for Reels");
  };

  return { playing, aspect, time, index, chapter, progress, togglePlay, seek, jump, pickAspect };
}

export default function FilmReelApp({ onNotify, active = true }) {
  const { playing, aspect, time, index, chapter, progress, togglePlay, seek, jump, pickAspect } = useFilm({ active, onNotify });

  return (
    <div className="pa-app pa-app--bare">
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

        <div className="pa-player-wrap" data-aspect={aspect}>
          <div className={`pa-player ${aspect === "wide" ? "is-wide" : "is-tall"} ${playing && active ? "" : "is-paused"}`}>
            <div key={chapter.id} className={`pa-scene is-${chapter.id}`}>
              <Image src={chapter.src} alt="" fill sizes="300px" />
              <span className="pa-scene-caption">{chapter.line}</span>
            </div>
          </div>
        </div>

        <div className="pa-now">
          <b>{chapter.title}</b>
          <span>{chapter.caption}</span>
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
              <span className="pa-chapter-thumb">
                <Image src={c.src} alt="" fill sizes="96px" />
              </span>
              <span className="pa-chapter-text">
                <b>{c.title}</b>
                <small>0:{CHAPTER_SECONDS}</small>
              </span>
            </button>
          ))}
        </div>

        <p className="pa-film-note">Storyboards from real screens. Final films are cut from your product.</p>
      </div>
    </div>
  );
}
