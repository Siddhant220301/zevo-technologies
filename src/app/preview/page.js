import { Suspense } from "react";
import { notFound } from "next/navigation";
import DynamicPageView from "@/components/cms/DynamicPageView";
import { requireAdminOrRedirect } from "@/lib/cms/auth";
import {
  getAdminAllPages,
  getAdminPageWithSections,
  getSiteSettings,
  getThemeConfig,
} from "@/lib/cms/queries";

export const metadata = {
  title: "Live Preview",
  robots: { index: false, follow: false },
};

async function PreviewContent({ searchParams }) {
  const session = await requireAdminOrRedirect();
  if (!session.configured) notFound();

  const resolvedParams = await searchParams;
  const pageId = resolvedParams?.pageId;
  const forcedTheme = resolvedParams?.theme;

  if (!pageId) notFound();

  const [page, siteSettings, themeConfig, allPages] = await Promise.all([
    getAdminPageWithSections(pageId),
    getSiteSettings(),
    getThemeConfig(),
    getAdminAllPages(),
  ]);

  if (!page) notFound();

  const servicePages = (allPages || []).filter((p) => p.page_type === "service_detail");
  const workPages = (allPages || []).filter((p) => p.page_type === "work_detail");

  const previewTheme =
    forcedTheme === "light" || forcedTheme === "dark"
      ? { ...themeConfig, active_mode: forcedTheme }
      : themeConfig;

  return (
    <DynamicPageView
      page={page}
      siteSettings={siteSettings}
      themeConfig={previewTheme}
      servicePages={servicePages}
      workPages={workPages}
      canSendFromSite={false}
      showHidden
    />
  );
}

export default function LivePreviewPage(props) {
  return (
    <Suspense fallback={<div style={{ padding: 32 }}>Loading live preview...</div>}>
      <PreviewContent searchParams={props.searchParams} />
    </Suspense>
  );
}
