import HeroSection from "@/components/HeroSection";
import EnterpriseMarquee from "@/components/EnterpriseMarquee";
import AboutSection from "@/components/AboutSection";
import MissionSection from "@/components/MissionSection";
import CapabilitiesSection from "@/components/CapabilitiesSection";
import ErpSection from "@/components/ErpSection";
import WorkShowcase from "@/components/WorkShowcase";
import FaqSection from "@/components/FaqSection";
import ContactSection from "@/components/ContactSection";
import JsonLd from "@/components/JsonLd";
import DynamicPageShell from "@/components/cms/DynamicPageShell";
import {
  BentoShowcaseSection,
  CardsGridSection,
  CtaBandSection,
  FeaturesSection,
  GalleryGridSection,
  LinkedListSection,
  PricingSection,
  ProofWorkSection,
  RichTextSection,
  ServiceHeroSection,
  ServicesIndexListSection,
  SplitMediaSection,
  StatsBannerSection,
  TestimonialsSection,
  TimelineStepsSection,
  VideoShowcaseSection,
  WorkHeroSection,
  WorkIndexDeckSection,
  WorkStatsSection,
} from "@/components/cms/TemplateSections";
import {
  ComparisonSliderInteractive,
  CostEstimatorInteractive,
  TabsShowcaseInteractive,
} from "@/components/cms/InteractiveTemplates";
import { buildPageStructuredData } from "@/lib/cms/seo";
import { canSendEnquiriesFromSite } from "@/lib/cms/enquiryDelivery";

export default function DynamicPageView({
  page,
  siteSettings,
  themeConfig,
  servicePages = [],
  workPages = [],
  canSendFromSite = canSendEnquiriesFromSite(),
  // Admin preview only: also draw sections that are hidden from visitors
  showHidden = false,
}) {
  const allSections = Array.isArray(page.sections) ? page.sections : [];
  const visibleSections = allSections.filter((s) => s.is_visible !== false);
  const sections = showHidden ? allSections : visibleSections;
  const hiddenLabels = showHidden
    ? allSections.filter((s) => s.is_visible === false).map((s) => s.label || s.section_type)
    : [];

  const servicesCatalog = servicePages.map((p) => ({
    slug: p.entity_meta?.slug || p.slug.replace(/^\/services\//, ""),
    name: p.entity_meta?.name || p.title,
    code: p.entity_meta?.code || "00",
    face: typeof p.entity_meta?.face === "number" ? p.entity_meta.face : 0,
    chip: p.entity_meta?.chip || "erp",
    lead: p.entity_meta?.lead || "",
    metaDescription: p.seo?.metaDescription || "",
  }));

  const serviceFaceBySlug = Object.fromEntries(servicesCatalog.map((s) => [s.slug, s.face]));

  const workProjects = workPages.map((p) => ({
    slug: p.entity_meta?.slug || p.slug.replace(/^\/work\//, ""),
    name: p.entity_meta?.name || p.title,
    client: p.entity_meta?.client || "",
    industry: p.entity_meta?.industry || "Software",
    kind: p.entity_meta?.kind || "Case Study",
    status: p.entity_meta?.status || "CASE STUDY",
    tone: p.entity_meta?.tone || "client",
    cardTitle: p.entity_meta?.cardTitle || p.title,
    summary: p.entity_meta?.summary || p.seo?.metaDescription || "",
    facts: p.entity_meta?.facts || [],
    shot: p.entity_meta?.shot || null,
    link: p.entity_meta?.link || null,
    chip: p.entity_meta?.chip || "erp",
    services: p.entity_meta?.services || [],
    reel: p.entity_meta?.reel || null,
    updatedAt: p.entity_meta?.updatedAt || p.updated_at || "2026-11-29",
  }));

  const sectionThemes = sections.map((sec) => ({
    sectionKey: sec.section_key,
    scrollTheme: sec.scroll_theme || { mode: "inherit", lightOverride: null, darkOverride: null },
  }));

  const structuredData = buildPageStructuredData({
    page,
    sections: visibleSections,
    siteSettings,
    servicesCatalog,
    workProjects,
  });

  const dieLayout = page.die_config?.layout === "home" ? "home" : "article";
  const defaultFace = typeof page.die_config?.defaultFace === "number" ? page.die_config.defaultFace : 0;
  const isHome = page.page_type === "home";
  const isServiceDetail = page.page_type === "service_detail";
  const isWorkDetail = page.page_type === "work_detail";
  const workSlug = isWorkDetail ? page.entity_meta?.slug || page.slug.replace(/^\/work\//, "") : null;
  const lockInitialContext = isServiceDetail || isWorkDetail;
  const hasContactSection = sections.some((s) => s.section_type === "contact");
  const actionHref = hasContactSection
    ? "#contact"
    : page.entity_meta?.chip
      ? `/?need=${page.entity_meta.chip}#contact`
      : "/#contact";
  const untilId = hasContactSection ? "contact" : "service-cta";

  return (
    <>
      {structuredData && <JsonLd data={structuredData} />}
      <DynamicPageShell
        siteSettings={siteSettings}
        canSendFromSite={canSendFromSite}
        themeConfig={themeConfig}
        sectionThemes={sectionThemes}
        layout={dieLayout}
        face={defaultFace}
        workSlug={workSlug}
        lockInitialContext={lockInitialContext}
        showReadout={isHome}
        actionHref={actionHref}
        untilId={untilId}
      >
        {sections.map((section) => {
          const props = {
            sectionKey: section.section_key,
            content: section.content || {},
            layoutOptions: section.layout_options || {},
          };

          switch (section.section_type) {
            case "hero":
              return <HeroSection key={section.section_key} {...props} />;
            case "marquee":
              return <EnterpriseMarquee key={section.section_key} {...props} />;
            case "about":
              return <AboutSection key={section.section_key} {...props} />;
            case "mission_process":
              return <MissionSection key={section.section_key} {...props} />;
            case "capabilities":
              return <CapabilitiesSection key={section.section_key} {...props} />;
            case "erp_comparison":
              return <ErpSection key={section.section_key} {...props} />;
            case "work_showcase":
              return (
                <WorkShowcase
                  key={section.section_key}
                  {...props}
                  projects={workProjects}
                  serviceFaceBySlug={serviceFaceBySlug}
                />
              );
            case "faq":
              return <FaqSection key={section.section_key} {...props} />;
            case "contact":
              return (
                <ContactSection
                  key={section.section_key}
                  {...props}
                  siteSettings={siteSettings}
                  canSendFromSite={canSendFromSite}
                />
              );
            case "service_hero":
              return <ServiceHeroSection key={section.section_key} {...props} />;
            case "work_hero":
              return <WorkHeroSection key={section.section_key} {...props} />;
            case "cards_grid":
              return <CardsGridSection key={section.section_key} {...props} />;
            case "proof_work":
              return <ProofWorkSection key={section.section_key} {...props} workProjects={workProjects} />;
            case "work_stats":
              return <WorkStatsSection key={section.section_key} {...props} />;
            case "linked_list":
              return (
                <LinkedListSection
                  key={section.section_key}
                  {...props}
                  servicesCatalog={servicesCatalog}
                  workProjects={workProjects}
                />
              );
            case "services_index_list":
              return (
                <ServicesIndexListSection
                  key={section.section_key}
                  {...props}
                  servicesCatalog={servicesCatalog}
                />
              );
            case "work_index_deck":
              return <WorkIndexDeckSection key={section.section_key} {...props} workProjects={workProjects} />;
            case "cta_band":
              return <CtaBandSection key={section.section_key} {...props} />;
            case "features":
              return <FeaturesSection key={section.section_key} {...props} />;
            case "testimonials":
              return <TestimonialsSection key={section.section_key} {...props} />;
            case "pricing":
              return <PricingSection key={section.section_key} {...props} />;
            case "rich_text":
              return <RichTextSection key={section.section_key} {...props} />;
            case "split_media":
              return <SplitMediaSection key={section.section_key} {...props} />;
            case "bento_showcase":
              return <BentoShowcaseSection key={section.section_key} {...props} />;
            case "stats_banner":
              return <StatsBannerSection key={section.section_key} {...props} />;
            case "gallery_grid":
              return <GalleryGridSection key={section.section_key} {...props} />;
            case "timeline_steps":
              return <TimelineStepsSection key={section.section_key} {...props} />;
            case "video_showcase":
              return <VideoShowcaseSection key={section.section_key} {...props} />;
            case "comparison_slider":
              return <ComparisonSliderInteractive key={section.section_key} {...props} />;
            case "tabs_showcase":
              return <TabsShowcaseInteractive key={section.section_key} {...props} />;
            case "cost_estimator":
              return <CostEstimatorInteractive key={section.section_key} {...props} />;
            default:
              return null;
          }
        })}
        {hiddenLabels.length > 0 && (
          <div
            role="status"
            style={{
              position: "fixed",
              left: "50%",
              bottom: 18,
              transform: "translateX(-50%)",
              zIndex: 70,
              maxWidth: "calc(100vw - 32px)",
              padding: "8px 14px",
              borderRadius: 999,
              background: "rgba(9, 10, 15, 0.88)",
              color: "#fff",
              fontSize: 12,
              fontWeight: 600,
              lineHeight: 1.4,
              textAlign: "center",
              boxShadow: "0 6px 18px rgba(15, 23, 42, 0.25)",
              pointerEvents: "none",
            }}
          >
            Preview only. Hidden from visitors: {hiddenLabels.join(", ")}
          </div>
        )}
      </DynamicPageShell>
    </>
  );
}
