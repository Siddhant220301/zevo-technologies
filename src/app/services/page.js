import { notFound } from "next/navigation";
import DynamicPageView from "@/components/cms/DynamicPageView";
import {
  getPublishedPageBySlug,
  getPublishedPagesByType,
  getSiteSettings,
  getThemeConfig,
} from "@/lib/cms/queries";
import { buildPageMetadata } from "@/lib/cms/seo";

export async function generateMetadata() {
  const [page, siteSettings] = await Promise.all([
    getPublishedPageBySlug("/services"),
    getSiteSettings(),
  ]);
  return buildPageMetadata({ page, siteSettings });
}

export default async function ServicesPage() {
  const [page, siteSettings, themeConfig, servicePages, workPages] = await Promise.all([
    getPublishedPageBySlug("/services"),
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
