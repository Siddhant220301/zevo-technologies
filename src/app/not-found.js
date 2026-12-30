import DynamicPageShell from "@/components/cms/DynamicPageShell";
import { getSiteSettings, getThemeConfig } from "@/lib/cms/queries";

export const metadata = {
  title: "Page not found",
};

export default async function NotFound() {
  const [siteSettings, themeConfig] = await Promise.all([getSiteSettings(), getThemeConfig()]);

  return (
    <DynamicPageShell
      siteSettings={siteSettings}
      themeConfig={themeConfig}
      layout="article"
      face={4}
      actionHref="/#contact"
      untilId="no-action-bar"
    >
      <section className="svc-hero svc-hero--full content-grid" id="hero">
        <p className="section-tag">Page not found</p>
        <h1 className="section-title svc-title">There is no page at this address.</h1>
        <p className="svc-lead">
          It may have moved, or the link may be mistyped. Everything we build is one click from here.
        </p>

        <div className="hero-cta-cluster interactive-zone">
          <a href="/" className="btn-action-primary">
            Go to the home page
          </a>
          <a href="/services" className="btn-action-secondary">
            See all services
          </a>
        </div>

        <div className="stage-slot stage-slot--hero" />
      </section>
    </DynamicPageShell>
  );
}
