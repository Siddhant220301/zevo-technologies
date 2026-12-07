import { ImageResponse } from "next/og";
import { getPublishedPageBySlug, getSiteSettings, getThemeConfig } from "@/lib/cms/queries";
import { extractPrimaryHeadingAndLead } from "@/lib/cms/seo";

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "/";

  const [site, theme, page] = await Promise.all([
    getSiteSettings(),
    getThemeConfig(),
    getPublishedPageBySlug(slug),
  ]);

  const isDark = theme.active_mode === "dark";
  const tokens = isDark ? theme.dark_tokens : theme.light_tokens;

  const { heading, lead } = extractPrimaryHeadingAndLead(page?.sections || []);
  const title =
    page?.seo?.metaTitle ||
    (slug === "/" ? site.default_meta_title : page?.title || heading) ||
    site.brand_name;
  const subtitle =
    page?.seo?.metaDescription ||
    lead ||
    site.default_meta_description;

  const bg = tokens.bgPrimary || "#F4F2ED";
  const surface = tokens.surfaceCard || "#FFFFFF";
  const ink = tokens.inkPrimary || "#090A0F";
  const muted = tokens.inkMuted || "#505668";
  const accent = tokens.accentPrimary || "#1E3AFF";
  const highlight = tokens.accentSecondary || "#FF331F";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: bg,
          color: ink,
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "10px",
                backgroundColor: accent,
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "24px",
              }}
            >
              Z
            </div>
            <div style={{ fontSize: "24px", fontWeight: 800, letterSpacing: "-0.02em" }}>
              {site.brand_name}
            </div>
          </div>

          <div
            style={{
              padding: "8px 16px",
              borderRadius: "999px",
              backgroundColor: surface,
              border: `2px solid ${accent}`,
              color: accent,
              fontSize: "16px",
              fontWeight: 700,
            }}
          >
            {slug === "/" ? "ZEVOTECHNOLOGIES.COM" : slug.toUpperCase()}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            padding: "40px 44px",
            borderRadius: "24px",
            backgroundColor: surface,
            borderTop: `6px solid ${accent}`,
          }}
        >
          <div
            style={{
              fontSize: "52px",
              fontWeight: 800,
              lineHeight: 1.12,
              letterSpacing: "-0.03em",
              color: ink,
            }}
          >
            {title.slice(0, 88)}
          </div>
          <div
            style={{
              fontSize: "22px",
              lineHeight: 1.45,
              color: muted,
            }}
          >
            {subtitle.slice(0, 155)}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "18px",
            color: muted,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: highlight,
              }}
            />
            <span>{(site.locations || []).map((l) => l.city).join(" & ")}</span>
          </div>
          <span>{site.email}</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      // Pages link here with a fingerprint of their text (see lib/cms/seo.js),
      // so a day of caching is safe; colour changes show within a day
      headers: { "cache-control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800" },
    }
  );
}
