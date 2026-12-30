import Image from "next/image";
import { tidyLabel } from "@/lib/labels";

// One project from lib/work.js as a card: screenshot, status, title, summary,
// true figures, and links to its page and to the live product (or a demo).
// `headingLevel` keeps the page outline right: h3 under the home page's h2,
// h2 on the /work page.
export default function WorkCard({ project, headingLevel = "h3", sizes }) {
  const Heading = headingLevel;
  const similar = `/?need=${project.chip}#contact`;

  return (
    <article className="case-card" data-tone={project.tone}>
      {project.shot && project.shot.src && (
        <div className="case-shot">
          <Image
            src={project.shot.src}
            alt={project.shot.alt}
            fill
            sizes={sizes || "(max-width: 768px) 86vw, (max-width: 1280px) 50vw, 640px"}
          />
        </div>
      )}
      <p className="work-status">{tidyLabel(project.status)}</p>
      <Heading className="case-title">
        <a href={`/work/${project.slug}`}>{project.cardTitle}</a>
      </Heading>
      <p>{project.summary}</p>
      <div className="case-stat-grid">
        {project.facts.map((fact) => (
          <div key={fact.label}>
            <strong className="stat-count-str">{fact.value}</strong>
            <span>{fact.label}</span>
          </div>
        ))}
      </div>
      <div className="case-links">
        <a href={`/work/${project.slug}`} className="case-link">
          Read the case study
        </a>
        {project.link ? (
          <a
            href={project.link.href}
            target="_blank"
            rel="noopener"
            className="case-link case-link--out"
          >
            {tidyLabel(project.link.label)}
          </a>
        ) : (
          <a href={similar} className="case-link case-link--out">
            {project.tone === "product" ? "Ask for a demo" : "Start a similar project"}
          </a>
        )}
      </div>
    </article>
  );
}
