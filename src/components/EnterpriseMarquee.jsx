export default function EnterpriseMarquee({ sectionKey = "marquee", content = {} }) {
  const items = Array.isArray(content.items) ? content.items : [];
  const separator = content.separator || "///";

  if (items.length === 0) return null;

  return (
    <div className="enterprise-marquee-wrap" id={sectionKey} data-section-id={sectionKey}>
      <div className="marquee-track">
        {[0, 1].map((copy) =>
          items.map((item, idx) => (
            <span key={`${copy}-${idx}-${item}`} className="marquee-item" aria-hidden={copy === 1}>
              <span>{item}</span>
              <span className="bullet">{separator}</span>
            </span>
          ))
        )}
      </div>
    </div>
  );
}
