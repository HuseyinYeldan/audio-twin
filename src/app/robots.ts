import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

/**
 * Crawl the public pages. Personal pages carry their own "noindex" (crawlers
 * need to load them to see it, so they aren't blocked here); server-only
 * paths are.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/admin"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
