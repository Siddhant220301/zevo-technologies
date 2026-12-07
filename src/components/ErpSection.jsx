import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

export default function ErpSection({
  sectionKey = "erp",
  content = {},
  layoutOptions = {},
}) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const cards = Array.isArray(content.cards) ? content.cards : [];

  return (
    <section
      className="section-wrap content-grid"
      {...attrs}
    >
      <div className={headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead}{" "}
          {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail ? ` ${content.titleTail.trim()}` : ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="erp-cards-deck interactive-zone">
        {cards.map((card, i) => (
          <div
            key={`${card.title}-${i}`}
            className={`erp-card ${card.variant === "zevo" ? "zevo-card " : ""}tilt-card`}
          >
            {card.pillBadge && <span className="erp-pill-badge">{card.pillBadge}</span>}
            <h3>{card.title}</h3>
            <ul>
              {(card.points || []).map((pt, j) => (
                <li key={`${j}-${pt}`}>
                  <span className="erp-point">{pt}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {content.cta && (
        <a
          href={content.cta.href}
          className="btn-action-secondary erp-more-link interactive-zone"
          data-cursor={content.cta.cursor || "ERP"}
        >
          <span>{content.cta.label}</span>
        </a>
      )}
    </section>
  );
}
