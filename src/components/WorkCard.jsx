import Image from "next/image";

// One project from lib/work.js as a card: screenshot, status, title, summary,
// true figures, and links to its page and to the live product (or a demo).
// `headingLevel` keeps the page outline right: h3 under the home page's h2,
// h2 on the /work page.
export default function WorkCard({ project, index = 0, headingLevel = "h3", sizes }) {
  const Heading = headingLevel;
  const similar = `/?need=${project.chip}#contact`;

  return (
    <article className="case-card tilt-card" data-tone={project.tone} data-cursor={`WORK 0${index + 1}`}>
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
      <span className="case-num">{project.status}</span>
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
        <a href={`/work/${project.slug}`} className="case-link" data-cursor="READ">
          Read the case study →
        </a>
        {project.link ? (
          <a
            href={project.link.href}
            target="_blank"
            rel="noopener"
            className="case-link case-link--out"
            data-cursor="VISIT"
          >
            {project.link.label} ↗
          </a>
        ) : (
          <a href={similar} className="case-link case-link--out" data-cursor="START">
            {project.tone === "product" ? "Ask for a demo →" : "Start a similar project →"}
          </a>
        )}
      </div>
    </article>
  );
}
