import type { NextConfig } from "next";
import { version } from "./package.json";

// Shown in the header ("v0.2.0 · 1a2b3c4") so we can tell which build is live.
const commit = (process.env.RENDER_GIT_COMMIT ?? process.env.VERCEL_GIT_COMMIT_SHA)?.slice(0, 7) ?? "";

const nextConfig: NextConfig = {
  env: {
    APP_VERSION: version,
    APP_COMMIT: commit,
  },
  cacheComponents: true,
  partialPrefetching: true,
  // The city search reads its data from disk at runtime (src/lib/cities.ts),
  // which the tracer can't see, so ship the file with every server route.
  outputFileTracingIncludes: {
    "/*": ["./src/data/cities.tsv.gz"],
    "/**": ["./src/data/cities.tsv.gz"],
  },
  // Everything is free: the old Pricing and Refund Policy pages are gone.
  async redirects() {
    return [
      { source: "/pricing", destination: "/", permanent: true },
      { source: "/refunds", destination: "/", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/sponsors/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
