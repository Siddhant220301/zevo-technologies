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
  const workPages = await getPublishedPagesByType("work_detail");
  return workPages.map((p) => ({
    slug: p.entity_meta?.slug || p.slug.replace(/^\/work\//, ""),
  }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const [page, siteSettings] = await Promise.all([
    getPublishedPageBySlug(`/work/${slug}`),
    getSiteSettings(),
  ]);
  return buildPageMetadata({ page, siteSettings });
}

async function WorkRouteContent({ params }) {
  const { slug } = await params;
  const [page, siteSettings, themeConfig, servicePages, workPages] = await Promise.all([
    getPublishedPageBySlug(`/work/${slug}`),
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

export default function WorkDynamicPage(props) {
  return (
    <Suspense fallback={null}>
      <WorkRouteContent params={props.params} />
    </Suspense>
  );
}
