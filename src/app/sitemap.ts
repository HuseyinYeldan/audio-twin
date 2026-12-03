import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";

/** The pages worth finding in search. Everything else is personal or behind sign-in. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
