import fs from "node:fs";
import path from "node:path";
import Image from "next/image";
import { notFound } from "next/navigation";
import PageShell from "@/components/PageShell";
import JsonLd from "@/components/JsonLd";
import { getService } from "@/lib/services";
import { SITE } from "@/lib/site";
import { WORK, WORK_UPDATED, getWork } from "@/lib/work";

// The page for one project, and the search-engine details that go with it.
// Each project has a small route file in app/work/<slug>/page.js that names
// its slug; everything else comes from lib/work.js.

// A project uses its own share image when one exists, the general one otherwise
function shareImage(project) {
  const own = `/og/work-${project.slug}.jpg`;
  const exists = fs.existsSync(path.join(process.cwd(), "public", own));
  return { url: exists ? own : "/og/home.jpg", width: 1200, height: 630, alt: project.cardTitle };
}

export function workMetadata(slug) {
  const project = getWork(slug);
  if (!project) return {};
  const url = `/work/${project.slug}`;
  const image = shareImage(project);
  const fullTitle = `${project.metaTitle} | ${SITE.name}`;
  return {
    title: project.metaTitle,
    description: project.metaDescription,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      siteName: SITE.name,
      title: fullTitle,
      description: project.metaDescription,
      locale: "en_IN",
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: project.metaDescription,
      images: [image.url],
    },
  };
}

function structuredData(project) {
  const url = `${SITE.url}/work/${project.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CreativeWork",
        "@id": `${url}#work`,
        name: project.cardTitle,
        headline: project.metaTitle,
        description: project.metaDescription,
        url,
        image: `${SITE.url}${project.shot.src}`,
        genre: project.kind,
        about: { "@type": "Thing", name: project.industry },
        creator: { "@id": `${SITE.url}/#organization` },
        dateModified: WORK_UPDATED,
        inLanguage: "en-IN",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
          { "@type": "ListItem", position: 2, name: "Our work", item: `${SITE.url}/work` },
          { "@type": "ListItem", position: 3, name: project.name, item: url },
        ],
      },
    ],
  };
}

export default function WorkPage({ slug }) {
  const project = getWork(slug);
  if (!project) notFound();

  const services = project.services.map(getService).filter(Boolean);
  const others = WORK.filter((other) => other.slug !== project.slug);
  // Opens the enquiry form with the matching service already picked
  const startHref = `/?need=${project.chip}#contact`;
  const face = services.length ? services[0].face : 0;

  return (
    <PageShell face={face} actionHref={startHref} untilId="service-cta">
      <JsonLd data={structuredData(project)} />

      <section className="svc-hero content-grid" id="hero">
        <nav className="svc-crumbs interactive-zone" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <a href="/work">Our work</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{project.name}</span>
        </nav>

        {/* Phones only: reserved space where the 3D die sits above the heading */}
        <div className="stage-slot stage-slot--hero" aria-hidden="true" />

        <span className="section-tag">{`// WORK — ${project.industry.toUpperCase()}`}</span>
        <h1 className="section-title svc-title">
          {project.titleLead} <em>{project.titleAccent}</em>.
        </h1>
        <span className="case-num work-status">{project.status}</span>
        <p className="svc-lead">{project.lead}</p>

        <div className="hero-cta-cluster interactive-zone">
          <a href={startHref} className="btn-action-primary" data-cursor="START">
            <span>{project.tone === "product" ? "ASK FOR A DEMO" : "START A SIMILAR PROJECT"}</span>
            <span>→</span>
          </a>
          {project.link ? (
            <a href={project.link.href} target="_blank" rel="noopener" className="btn-action-secondary" data-cursor="VISIT">
              <span>{`${project.link.label.toUpperCase()} ↗`}</span>
            </a>
          ) : (
            <a href="/work" className="btn-action-secondary" data-cursor="ALL">
              <span>ALL PROJECTS</span>
            </a>
          )}
        </div>

        <figure className="work-shot interactive-zone">
          <div className="work-shot-frame">
            <Image src={project.shot.src} alt={project.shot.alt} fill priority sizes="(max-width: 1024px) 100vw, 860px" />
          </div>
        </figure>
      </section>

      <section className="section-wrap svc-section content-grid">
        <div className="section-header-left">
          <span className="section-tag">{"// WHAT IT DOES"}</span>
          <h2 className="section-title">
            Inside <em>{project.name}</em>.
          </h2>
        </div>
        <div className="svc-grid interactive-zone">
          {project.modules.map((module, i) => (
            <div key={module.title} className="svc-card tilt-card">
              <span className="mission-num">{String(i + 1).padStart(2, "0")}</span>
              <h3>{module.title}</h3>
              <p>{module.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section-wrap svc-section content-grid">
        <div className="section-header-left">
          <span className="section-tag">{"// AT A GLANCE"}</span>
          <h2 className="section-title">
            The <em>short</em> version.
          </h2>
        </div>
        <div className="case-stat-grid work-facts interactive-zone">
          {project.facts.map((fact) => (
            <div key={fact.label}>
              <strong className="stat-count-str">{fact.value}</strong>
              <span>{fact.label}</span>
            </div>
          ))}
        </div>
        <div className="svc-fit-list interactive-zone">
          <h3>HOW IT IS BUILT</h3>
          <ul>
            {project.built.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section-wrap svc-section content-grid">
        <div className="section-header-left">
          <span className="section-tag">{"// SERVICES BEHIND IT"}</span>
          <h2 className="section-title">
            What we <em>did</em>.
          </h2>
        </div>
        <div className="svc-other-list interactive-zone">
          {services.map((service) => (
            <a key={service.slug} href={`/services/${service.slug}`} className="svc-other-row" data-cursor="OPEN">
              <span className="cap-face-code">{`[${service.code}]`}</span>
              <span className="svc-other-name">{service.name}</span>
              <span className="cap-arrow-icon" aria-hidden="true">
                ↗
              </span>
            </a>
          ))}
        </div>
      </section>

      <section className="section-wrap svc-section content-grid">
        <div className="section-header-left">
          <span className="section-tag">{"// MORE WORK"}</span>
          <h2 className="section-title">
            Other things we have <em>built</em>.
          </h2>
        </div>
        <div className="svc-other-list interactive-zone">
          {others.map((other) => (
            <a key={other.slug} href={`/work/${other.slug}`} className="svc-other-row" data-cursor="OPEN">
              <span className="cap-face-code">{`[${other.industry.toUpperCase()}]`}</span>
              <span className="svc-other-name">{other.cardTitle}</span>
              <span className="cap-arrow-icon" aria-hidden="true">
                ↗
              </span>
            </a>
          ))}
        </div>

        <div className="svc-cta-band interactive-zone" id="service-cta">
          <h2>Want something like this?</h2>
          <p>Tell us about your business. The engineers who would build it reply within 24 hours.</p>
          <a href={startHref} className="btn-action-primary" data-cursor="START">
            <span>START A PROJECT</span>
            <span>→</span>
          </a>
        </div>
      </section>
    </PageShell>
  );
}
