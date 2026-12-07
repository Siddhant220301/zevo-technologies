import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

export default function MissionSection({
  sectionKey = "mission",
  content = {},
  layoutOptions = {},
}) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "right");
  const topCards = Array.isArray(content.topCards) ? content.topCards : [];
  const steps = Array.isArray(content.steps) ? content.steps : [];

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
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="mission-grid interactive-zone">
        {topCards.map((card, i) => (
          <div key={`${card.title}-${i}`} className="mission-card tilt-card">
            <div>
              {card.badge && <span className="mission-num">{card.badge}</span>}
              <h3>{card.title}</h3>
              <p>{card.description}</p>
            </div>
          </div>
        ))}

        {content.dividerLabel && <div className="mission-divider">{content.dividerLabel}</div>}

        {steps.map((step, i) => (
          <div key={`${step.code}-${i}`} className="mission-card mission-step tilt-card">
            <div>
              <span className="mission-num">{step.code}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
