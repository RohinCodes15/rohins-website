import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";
// Only the Vercel production deployment may be indexed (docs/ARCHITECTURE.md §10).
const isProduction = process.env.VERCEL_ENV === "production";

// 'unsafe-inline' scripts: Next.js inline bootstrap on statically rendered pages.
// Nonces would force dynamic rendering. Trade-off documented in ARCHITECTURE D16.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  // Only on Vercel, which serves HTTPS. Safari applies it to a local `next start` over HTTP too and breaks every asset.
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(isProduction ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]),
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // 90 for project screenshots: at the default 75, WebP smeared small interface text and chart labels.
    qualities: [75, 90],
  },
  // `page.dev.tsx` routes (the /showcase design QA page) exist only under `next dev`, never in a build.
  pageExtensions: isDev ? ["dev.tsx", "tsx", "ts"] : ["tsx", "ts"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
