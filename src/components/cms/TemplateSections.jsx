import Image from "next/image";
import WorkCard from "@/components/WorkCard";
import RailDots from "@/components/RailDots";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";

function sideAttributes(sectionKey, layoutOptions = {}, defaultSide = "left") {
  const { attrs, headerClass } = sectionLayoutProps(sectionKey, layoutOptions, defaultSide);
  return {
    ...attrs,
    headerClass,
  };
}

function sectionTagProps(attrs) {
  const { headerClass: _unused, ...domAttrs } = attrs;
  return domAttrs;
}

export function ServiceHeroSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const breadcrumbs = Array.isArray(content.breadcrumbs) ? content.breadcrumbs : [];
  const bodyParagraphs = Array.isArray(content.bodyParagraphs) ? content.bodyParagraphs : [];
  const attrs = sideAttributes(sectionKey || "hero", layoutOptions, "left");

  return (
    <section
      className="svc-hero content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      {breadcrumbs.length > 0 && (
        <nav className="svc-crumbs interactive-zone" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? (
                <a href={crumb.href}>{crumb.label}</a>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="stage-slot stage-slot--hero" aria-hidden="true" />

      {content.tag && <span className="section-tag">{content.tag}</span>}
      <h1 className="section-title svc-title">
        {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
        {content.titleTail ? ` ${content.titleTail}` : "."}
      </h1>
      {content.lead && <p className="svc-lead">{content.lead}</p>}

      {(content.primaryCta || content.secondaryCta) && (
        <div className="hero-cta-cluster interactive-zone">
          {content.primaryCta && (
            <a href={content.primaryCta.href} className="btn-action-primary" data-cursor={content.primaryCta.cursor || "START"}>
              <span>{content.primaryCta.label}</span>
              <span>→</span>
            </a>
          )}
          {content.secondaryCta && (
            <a href={content.secondaryCta.href} className="btn-action-secondary" data-cursor={content.secondaryCta.cursor || "ALL"}>
              <span>{content.secondaryCta.label}</span>
            </a>
          )}
        </div>
      )}

      {bodyParagraphs.length > 0 && (
        <div className="svc-card svc-body interactive-zone">
          {bodyParagraphs.map((paragraph, i) => (
            <p key={`${i}-${paragraph.slice(0, 18)}`}>{paragraph}</p>
          ))}
        </div>
      )}
    </section>
  );
}

export function WorkHeroSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const breadcrumbs = Array.isArray(content.breadcrumbs) ? content.breadcrumbs : [];
  const attrs = sideAttributes(sectionKey || "hero", layoutOptions, "left");
  const isExternalSecondary = content.secondaryCta?.href?.startsWith("http");

  return (
    <section
      className="svc-hero content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      {breadcrumbs.length > 0 && (
        <nav className="svc-crumbs interactive-zone" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? (
                <a href={crumb.href}>{crumb.label}</a>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      )}

      <div className="stage-slot stage-slot--hero" aria-hidden="true" />

      {content.tag && <span className="section-tag">{content.tag}</span>}
      <h1 className="section-title svc-title">
        {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
        {content.titleTail || "."}
      </h1>
      {content.statusBadge && <span className="case-num work-status">{content.statusBadge}</span>}
      {content.lead && <p className="svc-lead">{content.lead}</p>}

      {(content.primaryCta || content.secondaryCta) && (
        <div className="hero-cta-cluster interactive-zone">
          {content.primaryCta && (
            <a href={content.primaryCta.href} className="btn-action-primary" data-cursor={content.primaryCta.cursor || "START"}>
              <span>{content.primaryCta.label}</span>
              <span>→</span>
            </a>
          )}
          {content.secondaryCta && (
            <a
              href={content.secondaryCta.href}
              target={isExternalSecondary ? "_blank" : undefined}
              rel={isExternalSecondary ? "noopener" : undefined}
              className="btn-action-secondary"
              data-cursor={content.secondaryCta.cursor || "ALL"}
            >
              <span>{content.secondaryCta.label}</span>
            </a>
          )}
        </div>
      )}

      {content.shot?.src && (
        <figure className="work-shot interactive-zone">
          <div className="work-shot-frame">
            <Image src={content.shot.src} alt={content.shot.alt || "Project preview"} fill priority sizes="(max-width: 1024px) 100vw, 860px" />
          </div>
        </figure>
      )}
    </section>
  );
}

export function CardsGridSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const cards = Array.isArray(content.cards) ? content.cards : [];
  const fitPoints = Array.isArray(content.fitPoints) ? content.fitPoints : [];

  return (
    <section
      className="section-wrap svc-section content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail ? ` ${content.titleTail.trim()}` : ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="svc-grid interactive-zone">
        {cards.map((item, i) => (
          <div key={`${item.title}-${i}`} className="svc-card tilt-card">
            {item.code && <span className="mission-num">{item.code}</span>}
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        ))}
      </div>

      {fitPoints.length > 0 && (
        <div className="svc-fit-list interactive-zone">
          <h3>{content.fitHeading || "A GOOD FIT WHEN"}</h3>
          <ul>
            {fitPoints.map((line, i) => (
              <li key={`${i}-${line.slice(0, 16)}`}>{line}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function ProofWorkSection({ sectionKey, content = {}, layoutOptions = {}, workProjects = [] }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const proof = content.serviceSlug
    ? workProjects.filter((p) => Array.isArray(p.services) && p.services.includes(content.serviceSlug))
    : workProjects;

  if (proof.length === 0 && !content.proofLink) return null;

  return (
    <section
      className="section-wrap svc-section content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || "."}
        </h2>
      </div>
      {proof.length > 0 && (
        <div className="cases-row-deck svc-work-deck interactive-zone" id="proof-rail">
          {proof.map((project, i) => (
            <WorkCard
              key={project.slug}
              project={project}
              index={i}
              sizes="(max-width: 768px) 86vw, (max-width: 1024px) 50vw, 420px"
            />
          ))}
        </div>
      )}
      {proof.length > 1 && <RailDots selector="#proof-rail" labels={proof.map((project) => project.name)} />}
      {content.proofLink && (
        <a
          href={content.proofLink.href}
          className="btn-action-primary svc-proof-link interactive-zone"
          data-cursor={content.proofLink.cursor || "WATCH"}
        >
          <span>{content.proofLink.label}</span>
          <span>→</span>
        </a>
      )}
    </section>
  );
}

export function WorkStatsSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const facts = Array.isArray(content.facts) ? content.facts : [];
  const builtPoints = Array.isArray(content.builtPoints) ? content.builtPoints : [];

  return (
    <section
      className="section-wrap svc-section content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail ? ` ${content.titleTail.trim()}` : ""}
        </h2>
      </div>
      <div className="case-stat-grid work-facts interactive-zone">
        {facts.map((fact, i) => (
          <div key={`${fact.label}-${i}`}>
            <strong className="stat-count-str">{fact.value}</strong>
            <span>{fact.label}</span>
          </div>
        ))}
      </div>
      {builtPoints.length > 0 && (
        <div className="svc-fit-list interactive-zone">
          <h3>{content.builtHeading || "HOW IT IS BUILT"}</h3>
          <ul>
            {builtPoints.map((line, i) => (
              <li key={`${i}-${line.slice(0, 16)}`}>{line}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function LinkedListSection({
  sectionKey,
  content = {},
  layoutOptions = {},
  servicesCatalog = [],
  workProjects = [],
}) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");

  let rows = Array.isArray(content.items) ? content.items : [];
  if (content.source === "other_services") {
    rows = servicesCatalog
      .filter((s) => s.slug !== content.excludeSlug)
      .map((s) => ({ code: `[${s.code}]`, label: s.name, href: `/services/${s.slug}` }));
  } else if (content.source === "project_services") {
    const allowed = Array.isArray(content.serviceSlugs) ? content.serviceSlugs : [];
    rows = servicesCatalog
      .filter((s) => allowed.includes(s.slug))
      .map((s) => ({ code: `[${s.code}]`, label: s.name, href: `/services/${s.slug}` }));
  } else if (content.source === "other_work") {
    rows = workProjects
      .filter((w) => w.slug !== content.excludeSlug)
      .map((w) => ({
        code: `[${(w.industry || "WORK").toUpperCase()}]`,
        label: w.cardTitle,
        href: `/work/${w.slug}`,
      }));
  }

  return (
    <section
      className="section-wrap svc-section content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || "."}
        </h2>
      </div>
      <div className="svc-other-list interactive-zone">
        {rows.map((row, i) => (
          <a key={`${row.href}-${i}`} href={row.href} className="svc-other-row" data-cursor="OPEN">
            {row.code && <span className="cap-face-code">{row.code}</span>}
            <span className="svc-other-name">
              {row.label}
              {row.sublabel && <small>{row.sublabel}</small>}
            </span>
            <span className="cap-arrow-icon" aria-hidden="true">
              ↗
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

export function ServicesIndexListSection({ sectionKey, content = {}, layoutOptions = {}, servicesCatalog = [] }) {
  const attrs = sideAttributes(sectionKey || "hero", layoutOptions, "left");
  const breadcrumbs = Array.isArray(content.breadcrumbs) ? content.breadcrumbs : [];

  return (
    <section
      className="svc-hero content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      {breadcrumbs.length > 0 && (
        <nav className="svc-crumbs interactive-zone" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? <a href={crumb.href}>{crumb.label}</a> : <span aria-current="page">{crumb.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="stage-slot stage-slot--hero" aria-hidden="true" />
      {content.tag && <span className="section-tag">{content.tag}</span>}
      <h1 className="section-title svc-title">
        {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
        {content.titleTail || "."}
      </h1>
      {content.lead && <p className="svc-lead">{content.lead}</p>}
      {content.primaryCta && (
        <div className="hero-cta-cluster interactive-zone">
          <a href={content.primaryCta.href} className="btn-action-primary" data-cursor={content.primaryCta.cursor || "START"}>
            <span>{content.primaryCta.label}</span>
            <span>→</span>
          </a>
        </div>
      )}
      <div className="svc-other-list svc-index-list interactive-zone">
        {servicesCatalog.map((service) => (
          <a key={service.slug} href={`/services/${service.slug}`} className="svc-other-row svc-index-row" data-cursor="OPEN">
            <span className="cap-face-code">{`[${service.code}]`}</span>
            <span className="svc-other-name">
              {service.name}
              <small>{service.lead}</small>
            </span>
            <span className="cap-arrow-icon" aria-hidden="true">
              ↗
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

export function WorkIndexDeckSection({ sectionKey, content = {}, layoutOptions = {}, workProjects = [] }) {
  const attrs = sideAttributes(sectionKey || "hero", layoutOptions, "left");
  const breadcrumbs = Array.isArray(content.breadcrumbs) ? content.breadcrumbs : [];

  return (
    <section
      className="svc-hero content-grid"
      id={attrs.id}
      data-section-id={attrs["data-section-id"]}
      data-die-stop={attrs["data-die-stop"]}
      data-die-rail={attrs["data-die-rail"]}
      data-content-side={attrs["data-content-side"]}
    >
      {breadcrumbs.length > 0 && (
        <nav className="svc-crumbs interactive-zone" aria-label="Breadcrumb">
          {breadcrumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              {idx > 0 && <span aria-hidden="true">/</span>}
              {crumb.href ? <a href={crumb.href}>{crumb.label}</a> : <span aria-current="page">{crumb.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="stage-slot stage-slot--hero" aria-hidden="true" />
      {content.tag && <span className="section-tag">{content.tag}</span>}
      <h1 className="section-title svc-title">
        {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
        {content.titleTail || "."}
      </h1>
      {content.lead && <p className="svc-lead">{content.lead}</p>}
      <div className="cases-row-deck cases-row-deck--list svc-work-deck interactive-zone">
        {workProjects.map((project, i) => (
          <WorkCard
            key={project.slug}
            project={project}
            index={i}
            headingLevel="h2"
            sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 420px"
          />
        ))}
      </div>
    </section>
  );
}

export function CtaBandSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey || "service-cta", layoutOptions, "left");
  const ctaImage = content.image && content.image.src ? content.image : null;
  return (
    <section className="section-wrap svc-section content-grid" {...sectionTagProps(attrs)}>
      <div className="svc-cta-band interactive-zone" id="service-cta">
        {ctaImage && (
          <div className="cms-cta-media">
            <Image
              src={ctaImage.src}
              alt={ctaImage.alt || content.heading || "Call to action banner"}
              fill
              sizes="(max-width: 1024px) 100vw, 820px"
            />
          </div>
        )}
        <h2>{content.heading}</h2>
        {content.text && <p>{content.text}</p>}
        {content.cta && (
          <a href={content.cta.href} className="btn-action-primary" data-cursor={content.cta.cursor || "START"}>
            <span>{content.cta.label}</span>
            <span>→</span>
          </a>
        )}
      </div>
    </section>
  );
}

export function FeaturesSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const items = Array.isArray(content.items) ? content.items : [];
  const Heading = layoutOptions.headingTag || "h2";

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <Heading className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </Heading>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="cms-rail-body cms-cards-grid interactive-zone">
        {items.map((item, i) => (
          <div key={`${item.title}-${i}`} className="cms-card tilt-card">
            {item.badge && <span className="mission-num">{item.badge}</span>}
            {item.image?.src && (
              <div className="cms-card-img">
                <Image src={item.image.src} alt={item.image.alt || item.title} fill sizes="(max-width: 768px) 100vw, 420px" />
              </div>
            )}
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TestimonialsSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const items = Array.isArray(content.items) ? content.items : [];

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="cms-rail-body cms-cards-grid interactive-zone">
        {items.map((item, i) => (
          <blockquote key={`${item.author}-${i}`} className="cms-card tilt-card">
            <p className="cms-quote">“{item.quote}”</p>
            <footer className="cms-quote-author" style={{ background: "none", border: 0, padding: "12px 0 0", borderTop: "1px solid var(--ink-border)" }}>
              <strong>{item.author}</strong>
              {(item.role || item.company) && (
                <span>{[item.role, item.company].filter(Boolean).join(" · ")}</span>
              )}
            </footer>
          </blockquote>
        ))}
      </div>
    </section>
  );
}

export function PricingSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const tiers = Array.isArray(content.tiers) ? content.tiers : [];

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="cms-rail-body cms-cards-grid interactive-zone">
        {tiers.map((tier, i) => (
          <div key={`${tier.name}-${i}`} className={`cms-card tilt-card ${tier.highlighted ? "is-highlighted" : ""}`}>
            {tier.badge && <span className="mission-num">{tier.badge}</span>}
            <h3>{tier.name}</h3>
            <div className="cms-price-row">
              <strong className="cms-price-val">{tier.price}</strong>
              {tier.period && <span className="cms-price-period">{tier.period}</span>}
            </div>
            {tier.description && <p>{tier.description}</p>}
            {Array.isArray(tier.features) && tier.features.length > 0 && (
              <ul className="cms-check-list">
                {tier.features.map((feat, j) => (
                  <li key={`${j}-${feat}`}>{feat}</li>
                ))}
              </ul>
            )}
            {tier.cta && (
              <div style={{ marginTop: "auto", paddingTop: 8 }}>
                <a href={tier.cta.href} className="btn-action-primary" data-cursor={tier.cta.cursor || "START"}>
                  <span>{tier.cta.label}</span>
                  <span>→</span>
                </a>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function RichTextSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const paragraphs = Array.isArray(content.paragraphs) ? content.paragraphs : [];
  const bullets = Array.isArray(content.bullets) ? content.bullets : [];
  const Heading = layoutOptions.headingTag || "h2";

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <Heading className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </Heading>
      </div>

      <div className="cms-rail-body cms-rich-card interactive-zone">
        {content.image?.src && (
          <div className="cms-card-img">
            <Image src={content.image.src} alt={content.image.alt || "Section media"} fill sizes="(max-width: 1024px) 100vw, 820px" />
          </div>
        )}
        {paragraphs.map((p, i) => (
          <p key={`${i}-${p.slice(0, 16)}`}>{p}</p>
        ))}
        {bullets.length > 0 && (
          <ul className="cms-check-list">
            {bullets.map((b, i) => (
              <li key={`${i}-${b.slice(0, 16)}`}>{b}</li>
            ))}
          </ul>
        )}
        {content.cta && (
          <div style={{ marginTop: 8 }}>
            <a href={content.cta.href} className="btn-action-primary" data-cursor={content.cta.cursor || "OPEN"}>
              <span>{content.cta.label}</span>
              <span>→</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}

export function SplitMediaSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const paragraphs = Array.isArray(content.paragraphs) ? content.paragraphs : [];
  const highlights = Array.isArray(content.highlights) ? content.highlights : [];
  const media = content.image && content.image.src ? content.image : null;
  const Heading = layoutOptions.headingTag || "h2";

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <Heading className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </Heading>
        {content.lead && <p className="section-subtext">{content.lead}</p>}
      </div>

      <div className="cms-rail-body cms-split-layout interactive-zone" data-media-side={content.mediaSide || "right"}>
        <div className="cms-split-panel tilt-card">
          {paragraphs.map((p, i) => (
            <p key={`${i}-${p.slice(0, 16)}`}>{p}</p>
          ))}
          {highlights.length > 0 && (
            <ul className="cms-check-list">
              {highlights.map((item, i) => (
                <li key={`${i}-${item.slice(0, 16)}`}>{item}</li>
              ))}
            </ul>
          )}
          {(content.primaryCta || content.secondaryCta) && (
            <div className="hero-cta-cluster" style={{ marginTop: 8 }}>
              {content.primaryCta && (
                <a
                  href={content.primaryCta.href}
                  className="btn-action-primary"
                  data-cursor={content.primaryCta.cursor || "START"}
                >
                  <span>{content.primaryCta.label}</span>
                  <span>→</span>
                </a>
              )}
              {content.secondaryCta && (
                <a
                  href={content.secondaryCta.href}
                  className="btn-action-secondary"
                  data-cursor={content.secondaryCta.cursor || "OPEN"}
                >
                  <span>{content.secondaryCta.label}</span>
                </a>
              )}
            </div>
          )}
        </div>

        {media && (
          <figure className="cms-split-media tilt-card">
            {content.mediaBadge && <span className="cms-split-badge">{content.mediaBadge}</span>}
            <div className="cms-split-media-frame">
              <Image src={media.src} alt={media.alt || content.titleLead || "Showcase media"} fill sizes="(max-width: 900px) 100vw, 520px" />
            </div>
            {media.caption && <figcaption className="cms-split-caption">{media.caption}</figcaption>}
          </figure>
        )}
      </div>
    </section>
  );
}

export function BentoShowcaseSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const items = Array.isArray(content.items) ? content.items : [];
  const Heading = layoutOptions.headingTag || "h2";

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <Heading className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </Heading>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="cms-rail-body cms-bento-grid interactive-zone">
        {items.map((item, i) => {
          const spanClass = item.span === "wide" ? "is-wide" : item.span === "tall" ? "is-tall" : "";
          return (
            <div key={`${item.title}-${i}`} className={`cms-bento-card tilt-card ${spanClass}`}>
              {(item.badge || item.statValue) && (
                <div className="cms-bento-top">
                  {item.badge ? <span className="mission-num">{item.badge}</span> : <span />}
                  {item.statValue && (
                    <div className="cms-bento-stat">
                      <strong className="stat-count-str">{item.statValue}</strong>
                      {item.statLabel && <span>{item.statLabel}</span>}
                    </div>
                  )}
                </div>
              )}
              {item.image?.src && (
                <div className="cms-bento-media">
                  <Image
                    src={item.image.src}
                    alt={item.image.alt || item.title}
                    fill
                    sizes={item.span === "wide" ? "(max-width: 900px) 100vw, 820px" : "(max-width: 900px) 100vw, 400px"}
                  />
                </div>
              )}
              <h3>{item.title}</h3>
              {item.description && <p>{item.description}</p>}
              {item.cta && (
                <div style={{ marginTop: "auto", paddingTop: 6 }}>
                  <a href={item.cta.href} className="btn-action-secondary" data-cursor={item.cta.cursor || "OPEN"}>
                    <span>{item.cta.label}</span>
                  </a>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function StatsBannerSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const stats = Array.isArray(content.stats) ? content.stats : [];

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      {(content.tag || content.titleLead || content.titleAccent) && (
        <div className={attrs.headerClass}>
          {content.tag && <span className="section-tag">{content.tag}</span>}
          <h2 className="section-title">
            {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
            {content.titleTail || ""}
          </h2>
          {content.subtext && <p className="section-subtext">{content.subtext}</p>}
        </div>
      )}

      <div className="cms-rail-body cms-stats-strip interactive-zone">
        {stats.map((st, i) => (
          <div key={`${st.label}-${i}`} className="cms-stat-tile tilt-card">
            <div className="cms-stat-value">
              {st.prefix || ""}
              <span className={st.animateCount !== false ? "stat-count-str" : undefined}>{st.value}</span>
              {st.suffix || ""}
            </div>
            <div className="cms-stat-label">{st.label}</div>
            {st.note && <div className="cms-stat-note">{st.note}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function GalleryGridSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");
  const items = Array.isArray(content.items) ? content.items : [];
  const colsClass = Number(content.columns) === 3 ? "cols-3" : "";
  const Heading = layoutOptions.headingTag || "h2";

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <Heading className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </Heading>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className={`cms-rail-body cms-gallery-grid ${colsClass} interactive-zone`}>
        {items.map((item, i) => {
          const cardBody = (
            <article className="cms-gallery-card tilt-card">
              {item.image?.src && (
                <div className="cms-gallery-frame">
                  <Image
                    src={item.image.src}
                    alt={item.image.alt || item.title}
                    fill
                    sizes={Number(content.columns) === 3 ? "(max-width: 900px) 100vw, 280px" : "(max-width: 900px) 100vw, 420px"}
                  />
                </div>
              )}
              <div className="cms-gallery-body">
                {item.badge && <span className="mission-num">{item.badge}</span>}
                <h3>{item.title}</h3>
                {item.caption && <p>{item.caption}</p>}
              </div>
            </article>
          );

          if (item.href) {
            return (
              <a key={`${item.title}-${i}`} href={item.href} data-cursor="OPEN" style={{ textDecoration: "none" }}>
                {cardBody}
              </a>
            );
          }
          return <div key={`${item.title}-${i}`}>{cardBody}</div>;
        })}
      </div>
    </section>
  );
}

export function TimelineStepsSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "right");
  const steps = Array.isArray(content.steps) ? content.steps : [];

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      {content.dividerLabel && <div className="mission-steps-divider">{content.dividerLabel}</div>}

      <div className="mission-steps-deck interactive-zone">
        {steps.map((step, i) => (
          <div key={`${step.code}-${i}`} className="mission-step tilt-card">
            <span className="step-code">{step.code}</span>
            <h3>{step.title}</h3>
            <p>{step.text}</p>
          </div>
        ))}
      </div>

      {content.cta && (
        <div className="interactive-zone" style={{ marginTop: 22 }}>
          <a href={content.cta.href} className="btn-action-primary" data-cursor={content.cta.cursor || "START"}>
            <span>{content.cta.label}</span>
            <span>→</span>
          </a>
        </div>
      )}
    </section>
  );
}

export function VideoShowcaseSection({ sectionKey, content = {}, layoutOptions = {} }) {
  const attrs = sideAttributes(sectionKey, layoutOptions, "left");

  return (
    <section className="section-wrap content-grid" {...sectionTagProps(attrs)}>
      <div className={attrs.headerClass}>
        {content.tag && <span className="section-tag">{content.tag}</span>}
        <h2 className="section-title">
          {content.titleLead} {content.titleAccent && <em>{content.titleAccent}</em>}
          {content.titleTail || ""}
        </h2>
        {content.subtext && <p className="section-subtext">{content.subtext}</p>}
      </div>

      <div className="cms-rail-body cms-video-card tilt-card interactive-zone">
        {content.badge && <span className="cms-split-badge">{content.badge}</span>}
        <video
          src={content.videoUrl}
          poster={content.posterUrl || undefined}
          controls
          playsInline
          muted={Boolean(content.autoplayMuted)}
          autoPlay={Boolean(content.autoplayMuted)}
          loop={Boolean(content.autoplayMuted)}
          preload="metadata"
          className="cms-video-player"
        />
        {content.caption && <div className="cms-split-caption">{content.caption}</div>}
        {content.cta && (
          <div style={{ padding: "14px 16px 18px" }}>
            <a href={content.cta.href} className="btn-action-primary" data-cursor={content.cta.cursor || "START"}>
              <span>{content.cta.label}</span>
              <span>→</span>
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
