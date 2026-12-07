import FaqList from "@/components/FaqList";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

export default function FaqSection({
  sectionKey = "faq",
  content = {},
  layoutOptions = {},
}) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");
  const items = Array.isArray(content.items) ? content.items : [];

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
          {content.titleTail || "."}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <FaqList
        items={items}
        idPrefix={sectionKey}
        defaultOpenIndex={typeof content.defaultOpenIndex === "number" ? content.defaultOpenIndex : 0}
      />
    </section>
  );
}
