import { Inter, Mona_Sans } from "next/font/google";
import { cacheLife } from "next/cache";
import "./globals.css";
import "./sections.css";
import "./templates.css";
import JsonLd from "@/components/JsonLd";
import { getPublishedPagesByType, getSiteSettings, getThemeConfig } from "@/lib/cms/queries";
import { buildThemeCss } from "@/lib/cms/themeCss";

// Self-hosted through next/font: no render-blocking request to Google
// The site's typeface. Its width can be varied, so headings run a little wide,
// like the ZEVO wordmark, while running text keeps its normal width.
const mona = Mona_Sans({
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  variable: "--font-mona",
});

// Only for the apps on the phone's screen, where Apple's own system font is
// not available. Not preloaded: the phone starts after the page is readable.
const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-inter",
});

const DEFAULT_SITE_URL = "https://www.zevotechnologies.com";

// The site address from Admin → Navigation & Settings, or the default when it
// is empty or not a valid web address
function safeBaseUrl(value) {
  try {
    const url = new URL(String(value || DEFAULT_SITE_URL));
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : DEFAULT_SITE_URL;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export async function generateMetadata() {
  "use cache";
  cacheLife("days");
  const site = await getSiteSettings();
  const title = site.default_meta_title;
  const shareImage = { url: "/og/home.jpg", width: 1200, height: 630, alt: title };

  return {
    // A string, not a URL object: cached results must be plain data
    metadataBase: safeBaseUrl(site.site_url),
    title: {
      default: title,
      template: site.meta_title_template || `%s | ${site.brand_name}`,
    },
    description: site.default_meta_description,
    applicationName: site.brand_name,
    openGraph: {
      type: "website",
      url: "/",
      siteName: site.brand_name,
      title,
      description: site.default_meta_description,
      locale: "en_IN",
      images: [shareImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: site.default_meta_description,
      images: [shareImage.url],
    },
    ...(site.google_verification ? { verification: { google: site.google_verification } } : {}),
    other: {
      "darkreader-lock": "true",
    },
  };
}

export async function generateViewport() {
  "use cache";
  cacheLife("days");
  const theme = await getThemeConfig();
  const isDark = theme.active_mode === "dark";
  const activeTokens = isDark ? theme.dark_tokens : theme.light_tokens;

  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    colorScheme: isDark ? "dark" : "light",
    themeColor: activeTokens?.bgPrimary || (isDark ? "#06070B" : "#F4F2ED"),
  };
}

export default async function RootLayout({ children }) {
  const [site, theme, servicePages] = await Promise.all([
    getSiteSettings(),
    getThemeConfig(),
    getPublishedPagesByType("service_detail"),
  ]);

  const baseUrl = safeBaseUrl(site.site_url);
  const profileLinks = [
    ...Object.values(site.social_links || {}),
    ...(site.other_profiles || []),
  ].filter(Boolean);

  const organization = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ProfessionalService",
        "@id": `${baseUrl}/#organization`,
        name: site.brand_name,
        url: baseUrl,
        logo: `${baseUrl}/logo.png`,
        image: `${baseUrl}/og/home.jpg`,
        description: site.default_meta_description,
        email: site.email,
        areaServed: { "@type": "Country", name: "India" },
        address: (site.locations || []).map((place) => ({
          "@type": "PostalAddress",
          addressLocality: place.city,
          addressRegion: place.region,
          addressCountry: "IN",
        })),
        knowsAbout: servicePages.map((p) => p.entity_meta?.name || p.title),
        ...(site.whatsapp ? { telephone: `+${site.whatsapp}` } : {}),
        ...(profileLinks.length ? { sameAs: profileLinks } : {}),
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        url: baseUrl,
        name: site.brand_name,
        inLanguage: "en-IN",
        publisher: { "@id": `${baseUrl}/#organization` },
      },
    ],
  };

  const themeCss = buildThemeCss(theme);
  const startDark = theme.active_mode === "dark";

  return (
    <html
      lang="en-IN"
      data-scroll-behavior="smooth"
      data-theme-mode={theme.active_mode}
      className={`${mona.variable} ${inter.variable}${startDark ? " dark-chapter" : ""}`}
      suppressHydrationWarning
    >
      <head>
        <style id="zevo-theme-tokens" dangerouslySetInnerHTML={{ __html: themeCss }} />
      </head>
      <body className={startDark ? "dark-chapter" : undefined} suppressHydrationWarning>
        {/* Runs before first paint: decides the motion mode (URL override, then
            the visitor's stored choice, then full motion) and writes it to <html>
            so CSS and scripts agree. See src/lib/motion.js. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var d=document.documentElement,s=location.search,m=null;if(/[?&]motion=(force|full)(&|$)/.test(s))m='full';else if(/[?&]motion=(calm|lite)(&|$)/.test(s))m='calm';else{try{m=localStorage.getItem('zevo-motion')}catch(e){}}if(m!=='calm')m='full';d.classList.add('motion-ok','motion-'+m)}catch(e){}})()",
          }}
        />
        <JsonLd data={organization} />
        {children}
      </body>
    </html>
  );
}
