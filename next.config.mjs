// On Vercel a request may carry at most 4.5 MB, so uploads there go straight
// from the browser to Supabase Storage. On your own computer (local mode)
// they pass through the site's server, which then needs a higher limit.
const LOCAL_UPLOAD_LIMIT = process.env.VERCEL ? "1mb" : "26mb";

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: { bodySizeLimit: LOCAL_UPLOAD_LIMIT },
    proxyClientMaxBodySize: LOCAL_UPLOAD_LIMIT === "1mb" ? "10mb" : LOCAL_UPLOAD_LIMIT,
  },
  images: {
    // The site's own photos, local-mode uploads, and images in Supabase Storage
    localPatterns: [
      { pathname: "/photos/**", search: "" },
      { pathname: "/uploads/**", search: "" },
    ],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
    formats: ["image/avif", "image/webp"],
    qualities: [75],
  },
  async headers() {
    const adminHeaders = [
      // The admin panel may never be shown inside another site's frame
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    const previewHeaders = [
      // The page editor shows /preview in a frame: allowed for this site only
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
    ];
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      { source: "/admin", headers: adminHeaders },
      { source: "/admin/:path*", headers: adminHeaders },
      { source: "/preview", headers: previewHeaders },
    ];
  },
};

export default nextConfig;
