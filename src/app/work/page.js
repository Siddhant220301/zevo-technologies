import PageShell from "@/components/PageShell";
import JsonLd from "@/components/JsonLd";
import WorkCard from "@/components/WorkCard";
import { SITE } from "@/lib/site";
import { WORK } from "@/lib/work";

const TITLE = "Our Work: ERP, Web App & Website Projects";
const DESCRIPTION =
  "Real software built by Zevo Technologies: a university ERP in daily use, a catering ERP for three branches, a restaurant SaaS and a hospital website.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/work" },
  openGraph: {
    type: "website",
    url: "/work",
    siteName: SITE.name,
    title: `${TITLE} | ${SITE.name}`,
    description: DESCRIPTION,
    locale: "en_IN",
    images: [{ url: "/og/home.jpg", width: 1200, height: 630, alt: SITE.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${SITE.name}`,
    description: DESCRIPTION,
    images: ["/og/home.jpg"],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE.url },
        { "@type": "ListItem", position: 2, name: "Our work", item: `${SITE.url}/work` },
      ],
    },
    {
      "@type": "ItemList",
      itemListElement: WORK.map((project, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: project.cardTitle,
        url: `${SITE.url}/work/${project.slug}`,
      })),
    },
  ],
};

// Index of the project pages
export default function WorkIndexPage() {
  return (
    <PageShell face={0} actionHref="/#contact" untilId="service-cta">
      <JsonLd data={structuredData} />

      <section className="svc-hero content-grid" id="hero">
        <nav className="svc-crumbs interactive-zone" aria-label="Breadcrumb">
          <a href="/">Home</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">Our work</span>
        </nav>

        {/* Phones only: reserved space where the 3D die sits above the heading */}
        <div className="stage-slot stage-slot--hero" aria-hidden="true" />

        <span className="section-tag">{"// OUR WORK"}</span>
        <h1 className="section-title svc-title">
          Real products we have <em>built</em>.
        </h1>
        <p className="svc-lead">
          A university ERP in daily use, a catering ERP built for a client, our own restaurant
          platform and a hospital website. Each page shows what it does and how it is built.
        </p>

        <div className="cases-row-deck cases-row-deck--list svc-work-deck interactive-zone">
          {WORK.map((project, i) => (
            <WorkCard
              key={project.slug}
              project={project}
              index={i}
              headingLevel="h2"
              sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 420px"
            />
          ))}
        </div>

        <div className="svc-cta-band interactive-zone" id="service-cta">
          <h2>Want something like this?</h2>
          <p>Tell us about your business. The engineers who would build it reply within 24 hours.</p>
          <a href="/#contact" className="btn-action-primary" data-cursor="START">
            <span>START A PROJECT</span>
            <span>→</span>
          </a>
        </div>
      </section>
    </PageShell>
  );
}
