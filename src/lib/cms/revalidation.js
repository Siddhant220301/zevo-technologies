import { revalidatePath, revalidateTag, updateTag } from "next/cache";
import { CMS_TAGS } from "@/lib/cms/queries";

export function invalidateCmsServerAction({ slug, allPages = false, site = false, theme = false, redirects = false } = {}) {
  if (site) updateTag(CMS_TAGS.site);
  if (theme) updateTag(CMS_TAGS.theme);
  if (redirects) updateTag(CMS_TAGS.redirects);
  if (allPages) updateTag(CMS_TAGS.pages);

  if (slug) {
    updateTag(CMS_TAGS.page(slug));
    revalidatePath(slug);
  }

  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
  if (allPages) {
    revalidatePath("/");
    revalidatePath("/services");
    revalidatePath("/work");
  }
}

export function invalidateCmsRouteHandler({ slug, allPages = false, site = false, theme = false, redirects = false } = {}) {
  if (site) revalidateTag(CMS_TAGS.site, "max");
  if (theme) revalidateTag(CMS_TAGS.theme, "max");
  if (redirects) revalidateTag(CMS_TAGS.redirects, "max");
  if (allPages) revalidateTag(CMS_TAGS.pages, "max");
  if (slug) {
    revalidateTag(CMS_TAGS.page(slug), "max");
    revalidatePath(slug);
  }
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/llms.txt");
}
