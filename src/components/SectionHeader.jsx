import { tidyLabel } from "@/lib/labels";

// The heading every section starts with: a small name, the title, a line of
// introduction. The title is stored in three parts in the admin; here it is
// one plain sentence. A part that starts with punctuation joins without a space.
export function joinTitle(...parts) {
  return parts
    .map((part) => String(part ?? "").trim())
    .filter(Boolean)
    .reduce((title, part) => (title && !/^[.,;:!?)]/.test(part) ? `${title} ${part}` : `${title}${part}`), "");
}

export default function SectionHeader({ content = {}, className = "section-header-left", fallbackTail = "", as: Title = "h2" }) {
  const title = joinTitle(content.titleLead, content.titleAccent, content.titleTail || fallbackTail);
  return (
    <div className={className}>
      {content.tag && <p className="section-tag">{tidyLabel(content.tag)}</p>}
      {title && <Title className="section-title">{title}</Title>}
      {content.subtext && <p className="section-subtext">{content.subtext}</p>}
    </div>
  );
}
