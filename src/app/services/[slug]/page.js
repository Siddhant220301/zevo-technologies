import { Suspense } from "react";
import { notFound } from "next/navigation";
import DynamicPageView from "@/components/cms/DynamicPageView";
import {
  getPublishedPageBySlug,
  getPublishedPagesByType,
  getSiteSettings,
  getThemeConfig,
} from "@/lib/cms/queries";
import { buildPageMetadata } from "@/lib/cms/seo";

export async function generateStaticParams() {
  const servicePages = await getPublishedPagesByType("service_detail");
  return servicePages.map((p) => ({
    slug: p.entity_meta?.slug || p.slug.replace(/^\/services\//, ""),
  }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [page, siteSettings] = await Promise.all([
    getPublishedPageBySlug(`/services/${slug}`),
    getSiteSettings(),
  ]);
  return buildPageMetadata({ page, siteSettings });
}

async function ServiceRouteContent({ params }) {
  const { slug } = await params;
  const [page, siteSettings, themeConfig, servicePages, workPages] = await Promise.all([
    getPublishedPageBySlug(`/services/${slug}`),
    getSiteSettings(),
    getThemeConfig(),
    getPublishedPagesByType("service_detail"),
    getPublishedPagesByType("work_detail"),
  ]);

  if (!page) notFound();

  return (
    <DynamicPageView
      page={page}
      siteSettings={siteSettings}
      themeConfig={themeConfig}
      servicePages={servicePages}
      workPages={workPages}
    />
  );
}

export default function ServiceDynamicPage(props) {
  return (
    <Suspense fallback={null}>
      <ServiceRouteContent params={props.params} />
    </Suspense>
  );
}
