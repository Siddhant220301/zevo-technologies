import { Fragment } from "react";
import Image from "next/image";
import { ChevronRight } from "lucide-react";
import WorkCard from "@/components/WorkCard";
import RailDots from "@/components/RailDots";
import SectionHeader, { joinTitle } from "@/components/SectionHeader";
import StepList from "@/components/StepList";
import AppIcon from "@/components/phone/AppIcon";
import { sectionLayoutProps } from "@/lib/cms/sectionLayout";
import { tidyLabel } from "@/lib/labels";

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

// Where this page sits: Home, Services, this page
function Crumbs({ items = [] }) {
  if (items.length === 0) return null;
  return (
    <nav className="svc-crumbs interactive-zone" aria-label="Breadcrumb">
      {items.map((crumb, i) => (
        <Fragment key={`${crumb.label}-${i}`}>
          {i > 0 && <ChevronRight size={14} aria-hidden="true" />}
          {crumb.href ? (
            <a href={crumb.href}>{tidyLabel(crumb.label)}</a>
          ) : (
            <span aria-current="page">{tidyLabel(crumb.label)}</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}

// A row that opens another page. Services carry the icon of their app on the
// phone; projects carry their field.
function LinkRow({ row }) {
  return (
    <a href={row.href} className="svc-other-row">
      {typeof row.face === "number" && <AppIcon index={row.face} size={20} className="cap-icon" />}
      <span className="svc-other-name">
        {row.label}
        {row.sublabel && <small>{row.sublabel}</small>}
      </span>
      {row.code && <span className="svc-other-kind">{tidyLabel(row.code)}</span>}
      <ChevronRight className="cap-chevron" size={20} strokeWidth={2.2} aria-hidden="true" />
    </a>
  );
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
      <Crumbs items={breadcrumbs} />

      {content.tag && <p className="section-tag">{tidyLabel(content.tag)}</p>}
      <h1 className="section-title svc-title">{joinTitle(content.titleLead, content.titleAccent, content.titleTail || ".")}</h1>
      {content.lead && <p className="svc-lead">{content.lead}</p>}

      {(content.primaryCta || content.secondaryCta) && (
        <div className="hero-cta-cluster interactive-zone">
          {content.primaryCta && (
            <a href={content.primaryCta.href} className="btn-action-primary">
              {tidyLabel(content.primaryCta.label)}
            </a>
          )}
          {content.secondaryCta && (
            <a href={content.secondaryCta.href} className="btn-action-secondary">
              {tidyLabel(content.secondaryCta.label)}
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

      <div className="stage-slot stage-slot--hero" />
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
      <Crumbs items={breadcrumbs} />

      {content.tag && <p className="section-tag">{tidyLabel(content.tag)}</p>}
      <h1 className="section-title svc-title">{joinTitle(content.titleLead, content.titleAccent, content.titleTail || ".")}</h1>
      {content.statusBadge && <p className="work-status">{tidyLabel(content.statusBadge)}</p>}
      {content.lead && <p className="svc-lead">{content.lead}</p>}

      {(content.primaryCta || content.secondaryCta) && (
        <div className="hero-cta-cluster interactive-zone">
          {content.primaryCta && (
            <a href={content.primaryCta.href} className="btn-action-primary">
              {tidyLabel(content.primaryCta.label)}
            </a>
          )}
          {content.secondaryCta && (
            <a
              href={content.secondaryCta.href}
              target={isExternalSecondary ? "_blank" : undefined}
              rel={isExternalSecondary ? "noopener" : undefined}
              className="btn-action-secondary"
            >
              {tidyLabel(content.secondaryCta.label)}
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

      <div className="stage-slot stage-slot--hero" />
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
      <SectionHeader content={content} className={attrs.headerClass} />

      <div className="svc-grid panel interactive-zone">
        {cards.map((item, i) => (
          <div key={`${item.title}-${i}`} className="svc-card">
            {/[a-z]/i.test(item.code || "") && <span className="about-badge">{tidyLabel(item.code)}</span>}
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        ))}
      </div>

      {fitPoints.length > 0 && (
        <div className="svc-fit-list interactive-zone">
          <h3>{tidyLabel(content.fitHeading || "A good fit when")}</h3>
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
      <SectionHeader content={content} className={attrs.headerClass} fallbackTail="." />
      {proof.length > 0 && (
        <div className="cases-row-deck svc-work-deck interactive-zone" id="proof-rail">
          {proof.map((project) => (
            <WorkCard
              key={project.slug}
              project={project}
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
         
        >
          {tidyLabel(content.proofLink.label)}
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
      <SectionHeader content={content} className={attrs.headerClass} />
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
          <h3>{tidyLabel(content.builtHeading || "How it is built")}</h3>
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
      .map((s) => ({ face: s.face, label: s.name, href: `/services/${s.slug}` }));
  } else if (content.source === "project_services") {
    const allowed = Array.isArray(content.serviceSlugs) ? content.serviceSlugs : [];
    rows = servicesCatalog
      .filter((s) => allowed.includes(s.slug))
      .map((s) => ({ face: s.face, label: s.name, href: `/services/${s.slug}` }));
  } else if (content.source === "other_work") {
    rows = workProjects
      .filter((w) => w.slug !== content.excludeSlug)
      .map((w) => ({
        code: w.industry || "",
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
      <SectionHeader content={content} className={attrs.headerClass} fallbackTail="." />
      <div className="svc-other-list panel interactive-zone">
        {rows.map((row, i) => (
          <LinkRow key={`${row.href}-${i}`} row={row} />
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
      <Crumbs items={breadcrumbs} />
      {content.tag && <p className="section-tag">{tidyLabel(content.tag)}</p>}
      <h1 className="section-title svc-title">{joinTitle(content.titleLead, content.titleAccent, content.titleTail || ".")}</h1>
      {content.lead && <p className="svc-lead">{content.lead}</p>}
      {content.primaryCta && (
        <div className="hero-cta-cluster interactive-zone">
          <a href={content.primaryCta.href} className="btn-action-primary">
            {tidyLabel(content.primaryCta.label)}
          </a>
        </div>
      )}
      <div className="stage-slot stage-slot--hero" />
      <div className="svc-other-list svc-index-list panel interactive-zone">
        {servicesCatalog.map((service) => (
          <LinkRow
            key={service.slug}
            row={{
              face: service.face,
              label: service.name,
              sublabel: service.lead,
              href: `/services/${service.slug}`,
            }}
          />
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
      <Crumbs items={breadcrumbs} />
      {content.tag && <p className="section-tag">{tidyLabel(content.tag)}</p>}
      <h1 className="section-title svc-title">{joinTitle(content.titleLead, content.titleAccent, content.titleTail || ".")}</h1>
      {content.lead && <p className="svc-lead">{content.lead}</p>}
      <div className="stage-slot stage-slot--hero" />
      <div className="cases-row-deck cases-row-deck--list svc-work-deck interactive-zone">
        {workProjects.map((project) => (
          <WorkCard
            key={project.slug}
            project={project}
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
          <a href={content.cta.href} className="btn-action-primary">
            {tidyLabel(content.cta.label)}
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
      <SectionHeader content={content} className={attrs.headerClass} as={Heading} />

      <div className="cms-rail-body cms-cards-grid interactive-zone">
        {items.map((item, i) => (
          <div key={`${item.title}-${i}`} className="cms-card">
            {item.badge && <span className="about-badge">{tidyLabel(item.badge)}</span>}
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
      <SectionHeader content={content} className={attrs.headerClass} />

      <div className="cms-rail-body cms-cards-grid interactive-zone">
        {items.map((item, i) => (
          <blockquote key={`${item.author}-${i}`} className="cms-card">
            <p className="cms-quote">“{item.quote}”</p>
            <footer className="cms-quote-author" style={{ background: "none", border: 0, padding: "12px 0 0", borderTop: "1px solid var(--ink-border)" }}>
              <strong>{item.author}</strong>
              {(item.role || item.company) && (
                <span>{[item.role, item.company].filter(Boolean).join(", ")}</span>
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
      <SectionHeader content={content} className={attrs.headerClass} />

      <div className="cms-rail-body cms-cards-grid interactive-zone">
        {tiers.map((tier, i) => (
          <div key={`${tier.name}-${i}`} className={`cms-card ${tier.highlighted ? "is-highlighted" : ""}`}>
            {tier.badge && <span className="about-badge">{tidyLabel(tier.badge)}</span>}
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
                <a href={tier.cta.href} className="btn-action-primary">
                  {tidyLabel(tier.cta.label)}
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
      <SectionHeader content={content} className={attrs.headerClass} as={Heading} />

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
            <a href={content.cta.href} className="btn-action-primary">
              {tidyLabel(content.cta.label)}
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
      <SectionHeader content={{ ...content, subtext: content.lead }} className={attrs.headerClass} as={Heading} />

      <div className="cms-rail-body cms-split-layout interactive-zone" data-media-side={content.mediaSide || "right"}>
        <div className="cms-split-panel">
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
                 
                >
                  {tidyLabel(content.primaryCta.label)}
                </a>
              )}
              {content.secondaryCta && (
                <a
                  href={content.secondaryCta.href}
                  className="btn-action-secondary"
                 
                >
                  {tidyLabel(content.secondaryCta.label)}
                </a>
              )}
            </div>
          )}
        </div>

        {media && (
          <figure className="cms-split-media">
            {content.mediaBadge && <span className="cms-split-badge">{tidyLabel(content.mediaBadge)}</span>}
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
      <SectionHeader content={content} className={attrs.headerClass} as={Heading} />

      <div className="cms-rail-body cms-bento-grid interactive-zone">
        {items.map((item, i) => {
          const spanClass = item.span === "wide" ? "is-wide" : item.span === "tall" ? "is-tall" : "";
          return (
            <div key={`${item.title}-${i}`} className={`cms-bento-card ${spanClass}`}>
              {(item.badge || item.statValue) && (
                <div className="cms-bento-top">
                  {item.badge ? <span className="about-badge">{tidyLabel(item.badge)}</span> : <span />}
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
                  <a href={item.cta.href} className="btn-action-secondary">
                    {tidyLabel(item.cta.label)}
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
        <SectionHeader content={content} className={attrs.headerClass} />
      )}

      <div className="cms-rail-body cms-stats-strip interactive-zone">
        {stats.map((st, i) => (
          <div key={`${st.label}-${i}`} className="cms-stat-tile">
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
      <SectionHeader content={content} className={attrs.headerClass} as={Heading} />

      <div className={`cms-rail-body cms-gallery-grid ${colsClass} interactive-zone`}>
        {items.map((item, i) => {
          const cardBody = (
            <article className="cms-gallery-card">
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
                {item.badge && <span className="about-badge">{tidyLabel(item.badge)}</span>}
                <h3>{item.title}</h3>
                {item.caption && <p>{item.caption}</p>}
              </div>
            </article>
          );

          if (item.href) {
            return (
              <a key={`${item.title}-${i}`} href={item.href} style={{ textDecoration: "none" }}>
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
      <SectionHeader content={content} className={attrs.headerClass} />

      {content.dividerLabel && <h3 className="mission-divider cms-rail-body">{tidyLabel(content.dividerLabel)}</h3>}

      <div className="cms-rail-body">
        <StepList steps={steps} />
      </div>

      {content.cta && (
        <div className="cms-rail-body interactive-zone" style={{ marginTop: 32 }}>
          <a href={content.cta.href} className="btn-action-primary">
            {tidyLabel(content.cta.label)}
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
      <SectionHeader content={content} className={attrs.headerClass} />

      <div className="cms-rail-body cms-video-card interactive-zone">
        {content.badge && <span className="cms-split-badge">{tidyLabel(content.badge)}</span>}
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
            <a href={content.cta.href} className="btn-action-primary">
              {tidyLabel(content.cta.label)}
            </a>
          </div>
        )}
      </div>
    </section>
  );
}
