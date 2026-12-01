import { FAQS } from "@/lib/faq";
import { SERVICES } from "@/lib/services";
import { SITE } from "@/lib/site";
import { WORK } from "@/lib/work";

// /llms.txt: a plain-text summary of the studio for AI assistants and answer
// engines (ChatGPT, Perplexity, Google's AI answers and others read this kind
// of file). It is built from the same data as the pages, so it stays up to
// date by itself, and it is generated once at build time.
export function GET() {
  const cities = SITE.locations.map((place) => place.city).join(" and ");
  const lines = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.description}`,
    "",
    `${SITE.name} is a custom software studio based in ${cities}, India, working with businesses across India. The same engineers and designers plan, design and build every project. Clients own the source code and data, and there are no per-user fees.`,
    "",
    "## Services",
    "",
    ...SERVICES.map((service) => `- [${service.name}](${SITE.url}/services/${service.slug}): ${service.metaDescription}`),
    "",
    "## Work",
    "",
    ...WORK.map((project) => `- [${project.cardTitle}](${SITE.url}/work/${project.slug}) (${project.status.toLowerCase()}): ${project.summary}`),
    "",
    "## Questions",
    "",
    ...FAQS.flatMap((faq) => [`### ${faq.q}`, "", faq.a, ""]),
    "## Contact",
    "",
    `- Email: ${SITE.email}`,
    `- Enquiry form: ${SITE.url}/#contact`,
    ...(SITE.whatsapp ? [`- WhatsApp: https://wa.me/${SITE.whatsapp}`] : []),
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
