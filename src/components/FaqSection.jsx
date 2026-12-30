import FaqList from "@/components/FaqList";
import SectionHeader from "@/components/SectionHeader";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

export default function FaqSection({ sectionKey = "faq", content = {}, layoutOptions = {} }) {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, "left");

  return (
    <section className="section-wrap content-grid" {...attrs}>
      <SectionHeader content={content} className={headerClass} fallbackTail="." />
      <FaqList
        items={Array.isArray(content.items) ? content.items : []}
        idPrefix={sectionKey}
        defaultOpenIndex={typeof content.defaultOpenIndex === "number" ? content.defaultOpenIndex : 0}
      />
    </section>
  );
}
