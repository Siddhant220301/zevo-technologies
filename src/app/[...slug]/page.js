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
  const customPages = await getPublishedPagesByType("custom");
  if (!customPages || customPages.length === 0) {
    return [{ slug: ["__cms-custom-shell"] }];
  }
  return customPages.map((p) => ({
    slug: p.slug.replace(/^\//, "").split("/").filter(Boolean),
  }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const joined = "/" + (Array.isArray(slug) ? slug.join("/") : "");
  const [page, siteSettings] = await Promise.all([
    getPublishedPageBySlug(joined),
    getSiteSettings(),
  ]);
  return buildPageMetadata({ page, siteSettings });
}

async function CustomRouteContent({ params }) {
  const { slug } = await params;
  const joined = "/" + (Array.isArray(slug) ? slug.join("/") : "");

  if (joined.startsWith("/admin") || joined.startsWith("/api")) {
    notFound();
  }

  const [page, siteSettings, themeConfig, servicePages, workPages] = await Promise.all([
    getPublishedPageBySlug(joined),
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

export default function CustomDynamicPage(props) {
  return (
    <Suspense fallback={null}>
      <CustomRouteContent params={props.params} />
    </Suspense>
  );
}
