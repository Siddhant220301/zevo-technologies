import { LOGO_LETTERS, SUB_GLYPHS, subLayout } from "@/lib/logo";

// "full" is the master lockup. "compact" is the small-size version for the
// header: TECHNOLOGIES is drawn larger so it stays readable at 40px tall.
const VARIANTS = {
  full: { viewBox: "0 0 400 131", subScale: 1.15, subY: 106 },
  compact: { viewBox: "0 6 400 124", subScale: 1.7, subY: 104 },
};

// Static, all-vector Zevo logo (or custom uploaded logo image when configured in Admin).
export default function ZevoLogo({
  variant = "full",
  className = "",
  title = "Zevo Technologies",
  logoMode = "vector",
  logoImageUrl = "",
  logoImageAlt = "Zevo Technologies",
}) {
  if (logoMode === "image" && logoImageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoImageUrl}
        alt={logoImageAlt || title}
        className={`zevo-logo zevo-logo--img ${className}`.trim()}
        style={{ objectFit: "contain" }}
      />
    );
  }

  const v = VARIANTS[variant] || VARIANTS.full;
  return (
    <svg className={`zevo-logo ${className}`} viewBox={v.viewBox} role="img" aria-label={title}>
      {LOGO_LETTERS.map((letter, i) => (
        <g key={letter.key} transform={`translate(${i * 100} 0)`}>
          <g className="zl-letter" data-key={letter.key} style={{ "--i": i }}>
            <path className="zl-main" fillRule={letter.evenOdd ? "evenodd" : undefined} d={letter.main} />
            {letter.accent && <path className="zl-accent" d={letter.accent} />}
          </g>
        </g>
      ))}
      <g className="zl-sub">
        {subLayout(v.subScale).map(({ ch, x }, i) => (
          <path
            key={i}
            style={{ "--i": i }}
            transform={`translate(${x} ${v.subY}) scale(${v.subScale})`}
            d={SUB_GLYPHS[ch]}
          />
        ))}
      </g>
    </svg>
  );
}
