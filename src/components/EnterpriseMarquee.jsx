import { tidyLabel } from "@/lib/labels";

// What we build, drifting past. The slanted bar between the names is the blue
// cut from the Zevo logo.
export default function EnterpriseMarquee({ sectionKey = "marquee", content = {} }) {
  const items = Array.isArray(content.items) ? content.items : [];
  if (items.length === 0) return null;

  return (
    <div className="enterprise-marquee-wrap" id={sectionKey} data-section-id={sectionKey}>
      <div className="marquee-track">
        {[0, 1, 2].map((copy) =>
          items.map((item, i) => (
            <span key={`${copy}-${i}-${item}`} className="marquee-item" aria-hidden={copy > 0}>
              {tidyLabel(item)}
              <i className="marquee-cut" aria-hidden="true" />
            </span>
          ))
        )}
      </div>
    </div>
  );
}
