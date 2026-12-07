import Image from "next/image";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

export default function AboutSection({
  sectionKey = "about",
  content = {},
  layoutOptions = {},
}) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const cards = Array.isArray(content.cards) ? content.cards : [];
  const industryStrip = Array.isArray(content.industryStrip) ? content.industryStrip : [];
  const teamPhoto = content.teamPhoto && content.teamPhoto.src ? content.teamPhoto : null;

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

      <div className="about-cards-deck interactive-zone">
        {teamPhoto && (
          <figure className="about-photo">
            <div className="photo-frame">
              <Image src={teamPhoto.src} alt={teamPhoto.alt || "Studio photo"} fill sizes="(max-width: 1024px) 100vw, 60vw" />
            </div>
            {teamPhoto.caption && <figcaption>{teamPhoto.caption}</figcaption>}
          </figure>
        )}

        {cards.map((card, i) => (
          <div key={`${card.title}-${i}`} className="about-card tilt-card">
            {card.badge && <span className="about-badge">{card.badge}</span>}
            <h3>{card.title}</h3>
            <p>{card.description}</p>
          </div>
        ))}
      </div>

      {industryStrip.length > 0 && (
        <div className="about-creds-strip interactive-zone tilt-card">
          {industryStrip.map((item, i) => (
            <div key={`${item.title}-${i}`}>
              <strong>{item.title}</strong>
              <span>{item.subtitle}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
