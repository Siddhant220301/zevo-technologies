import SectionHeader from "@/components/SectionHeader";
import StepList from "@/components/StepList";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";
import { tidyLabel } from "@/lib/labels";

export default function MissionSection({ sectionKey = "mission", content = {}, layoutOptions = {} }) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "right");
  const beliefs = Array.isArray(content.topCards) ? content.topCards : [];
  const steps = Array.isArray(content.steps) ? content.steps : [];

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <SectionHeader content={content} className={headerClass} />

      <div className="mission-grid">
        {beliefs.length > 0 && (
          <div className="mission-beliefs panel interactive-zone">
            {beliefs.map((card, i) => (
              <div key={`${card.title}-${i}`} className="mission-card">
                {card.badge && <span className="about-badge">{tidyLabel(card.badge)}</span>}
                <h3>{card.title}</h3>
                <p>{card.description}</p>
              </div>
            ))}
          </div>
        )}

        {content.dividerLabel && <h3 className="mission-divider">{tidyLabel(content.dividerLabel)}</h3>}
        <StepList steps={steps} />
      </div>
    </section>
  );
}
