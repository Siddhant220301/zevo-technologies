import { SERVICES, SERVICES_UPDATED } from "@/lib/services";
import { SITE } from "@/lib/site";
import { WORK, WORK_UPDATED } from "@/lib/work";

// Every page of the site, for search engines. Service and project pages are
// listed from lib/services.js and lib/work.js, so a new one appears here by
// itself, with the date its data last changed.
export default function sitemap() {
  const newest = [SERVICES_UPDATED, WORK_UPDATED].sort().pop();
  const page = (path, priority, lastModified) => ({
    url: `${SITE.url}${path}`,
    lastModified,
    changeFrequency: "monthly",
    priority,
  });
  return [
    page("", 1, newest),
    page("/services", 0.8, SERVICES_UPDATED),
    ...SERVICES.map((service) => page(`/services/${service.slug}`, 0.8, SERVICES_UPDATED)),
    page("/work", 0.8, WORK_UPDATED),
    ...WORK.map((project) => page(`/work/${project.slug}`, 0.7, WORK_UPDATED)),
  ];
}
