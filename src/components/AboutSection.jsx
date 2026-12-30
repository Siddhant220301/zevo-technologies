import Image from "next/image";
import SectionHeader from "@/components/SectionHeader";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";
import { tidyLabel } from "@/lib/labels";

export default function AboutSection({ sectionKey = "about", content = {}, layoutOptions = {} }) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const cards = Array.isArray(content.cards) ? content.cards : [];
  const industries = Array.isArray(content.industryStrip) ? content.industryStrip : [];
  const teamPhoto = content.teamPhoto?.src ? content.teamPhoto : null;

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <SectionHeader content={content} className={headerClass} />

      {teamPhoto && (
        <figure className="about-photo interactive-zone">
          <div className="photo-frame">
            <Image src={teamPhoto.src} alt={teamPhoto.alt || "Studio photo"} fill sizes="(max-width: 1024px) 100vw, 60vw" />
          </div>
          {teamPhoto.caption && <figcaption>{tidyLabel(teamPhoto.caption)}</figcaption>}
        </figure>
      )}

      <div className="about-cards-deck panel interactive-zone">
        {cards.map((card, i) => (
          <div key={`${card.title}-${i}`} className="about-card">
            {card.badge && <span className="about-badge">{tidyLabel(card.badge)}</span>}
            <div>
              <h3>{card.title}</h3>
              <p>{card.description}</p>
            </div>
          </div>
        ))}
      </div>

      {industries.length > 0 && (
        <ul className="about-creds-strip interactive-zone">
          {industries.map((item, i) => (
            <li key={`${item.title}-${i}`}>
              <strong>{item.title}</strong>
              <span>{tidyLabel(item.subtitle)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
