import { getSiteSettings } from "@/lib/cms/queries";

export default async function robots() {
  const site = await getSiteSettings();
  const baseUrl = site.site_url || "https://www.zevotechnologies.com";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/admin/", "/preview", "/api/admin"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
