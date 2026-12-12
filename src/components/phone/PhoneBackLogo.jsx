"use client";

import { useId } from "react";
import { LOGO_LETTERS } from "@/lib/logo";

// The Zevo wordmark (same letter shapes as the header logo, without the
// TECHNOLOGIES line) finished like a logo on the back of a phone: polished
// metal letters with the Klein-blue cuts kept blue. Colours come from CSS
// variables, so Space Black and Natural Titanium each get their own metal.
export default function PhoneBackLogo({ className = "" }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const metal = `pbl-metal-${uid}`;
  const blue = `pbl-blue-${uid}`;

  return (
    <svg className={className} viewBox="0 8 400 84" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={metal} x1="0" y1="0" x2="0.32" y2="1">
          <stop offset="0" style={{ stopColor: "var(--pbl-metal-0)" }} />
          <stop offset="0.38" style={{ stopColor: "var(--pbl-metal-1)" }} />
          <stop offset="0.56" style={{ stopColor: "var(--pbl-metal-2)" }} />
          <stop offset="1" style={{ stopColor: "var(--pbl-metal-3)" }} />
        </linearGradient>
        <linearGradient id={blue} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" style={{ stopColor: "var(--pbl-blue-0)" }} />
          <stop offset="1" style={{ stopColor: "var(--pbl-blue-1)" }} />
        </linearGradient>
      </defs>
      {LOGO_LETTERS.map((letter, i) => (
        <g key={letter.key} transform={`translate(${i * 100} 0)`}>
          <path fill={`url(#${metal})`} fillRule={letter.evenOdd ? "evenodd" : undefined} d={letter.main} />
          {letter.accent && <path fill={`url(#${blue})`} d={letter.accent} />}
        </g>
      ))}
    </svg>
  );
}
