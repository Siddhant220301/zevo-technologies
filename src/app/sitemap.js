import { getAllPublishedPages, getSiteSettings } from "@/lib/cms/queries";

export default async function sitemap() {
  const [site, pages] = await Promise.all([getSiteSettings(), getAllPublishedPages()]);
  const baseUrl = site.site_url || "https://www.zevotechnologies.com";

  return pages
    .filter((page) => !page.seo?.noIndex)
    .map((page) => {
      const path = page.slug === "/" ? "" : page.slug;
      let priority = 0.7;
      if (page.slug === "/") priority = 1.0;
      else if (page.page_type === "services_index" || page.page_type === "work_index" || page.page_type === "service_detail") {
        priority = 0.8;
      }

      const lastMod = page.updated_at
        ? page.updated_at.slice(0, 10)
        : page.entity_meta?.updatedAt || "2026-11-29";

      return {
        url: `${baseUrl}${path}`,
        lastModified: lastMod,
        changeFrequency: "monthly",
        priority,
      };
    });
}
