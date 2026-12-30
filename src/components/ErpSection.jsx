import { Check, X } from "lucide-react";
import SectionHeader from "@/components/SectionHeader";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";
import { tidyLabel } from "@/lib/labels";

// The points are stored with a typed "+" or "—" in front; the icons say it
const plain = (text) => String(text || "").replace(/^[\s+–—•✓✕-]+/, "");

export default function ErpSection({ sectionKey = "erp", content = {}, layoutOptions = {} }) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const cards = Array.isArray(content.cards) ? content.cards : [];

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <SectionHeader content={content} className={headerClass} />

      <div className="erp-cards-deck interactive-zone">
        {cards.map((card, i) => {
          const ours = card.variant === "zevo";
          const Icon = ours ? Check : X;
          return (
            <div key={`${card.title}-${i}`} className={`erp-card ${ours ? "zevo-card" : ""}`}>
              {card.pillBadge && <span className="erp-pill-badge">{tidyLabel(card.pillBadge)}</span>}
              <h3>{card.title}</h3>
              <ul>
                {(card.points || []).map((point, j) => (
                  <li key={`${j}-${point}`}>
                    <span className="erp-mark" aria-hidden="true">
                      <Icon size={14} strokeWidth={3} />
                    </span>
                    <span className="erp-point">{plain(point)}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      {content.cta && (
        <a href={content.cta.href} className="btn-action-secondary erp-more-link interactive-zone">
          {tidyLabel(content.cta.label)}
        </a>
      )}
    </section>
  );
}
