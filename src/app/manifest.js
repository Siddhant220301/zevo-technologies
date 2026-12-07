import { getSiteSettings, getThemeConfig } from "@/lib/cms/queries";

export default async function manifest() {
  const [site, theme] = await Promise.all([getSiteSettings(), getThemeConfig()]);
  const bg = theme?.light_tokens?.bgPrimary || "#F4F2ED";

  return {
    name: site.brand_name,
    short_name: site.brand_name.split(" ")[0] || "Zevo",
    description: site.default_meta_description,
    start_url: "/",
    display: "standalone",
    background_color: bg,
    theme_color: bg,
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
