import {
  getPublishedPageBySlug,
  getPublishedPagesByType,
  getSiteSettings,
} from "@/lib/cms/queries";

export async function GET() {
  const [site, homePage, servicePages, workPages] = await Promise.all([
    getSiteSettings(),
    getPublishedPageBySlug("/"),
    getPublishedPagesByType("service_detail"),
    getPublishedPagesByType("work_detail"),
  ]);

  const baseUrl = site.site_url || "https://www.zevotechnologies.com";
  const cities = (site.locations || []).map((place) => place.city).join(" and ");
  const faqSection = (homePage?.sections || []).find(
    (s) => s.section_type === "faq" && s.is_visible !== false
  );
  const faqs = Array.isArray(faqSection?.content?.items) ? faqSection.content.items : [];

  const lines = [
    `# ${site.brand_name}`,
    "",
    `> ${site.default_meta_description}`,
    "",
    `${site.brand_name} is a custom software studio based in ${cities || "India"}, working with businesses across India. The same engineers and designers plan, design and build every project. Clients own the source code and data, and there are no per-user fees.`,
    "",
    "## Services",
    "",
    ...servicePages.map(
      (p) =>
        `- [${p.entity_meta?.name || p.title}](${baseUrl}${p.slug}): ${
          p.seo?.metaDescription || p.entity_meta?.lead || ""
        }`
    ),
    "",
    "## Work",
    "",
    ...workPages.map(
      (p) =>
        `- [${p.entity_meta?.cardTitle || p.title}](${baseUrl}${p.slug}) (${(
          p.entity_meta?.status || "project"
        ).toLowerCase()}): ${p.entity_meta?.summary || p.seo?.metaDescription || ""}`
    ),
    "",
    "## Questions",
    "",
    ...faqs.flatMap((faq) => [`### ${faq.q}`, "", faq.a, ""]),
    "## Contact",
    "",
    `- Email: ${site.email}`,
    `- Enquiry form: ${baseUrl}/#contact`,
    ...(site.whatsapp ? [`- WhatsApp: https://wa.me/${site.whatsapp}`] : []),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
