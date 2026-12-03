import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/constants";
import { GUIDES, guidePath } from "@/lib/guides";

/** The pages worth finding in search. Everything else is personal or behind sign-in. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/pricing`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/guides`, changeFrequency: "weekly", priority: 0.7 },
    ...GUIDES.map((g) => ({ url: `${SITE_URL}${guidePath(g.slug)}`, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${SITE_URL}/privacy`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/refunds`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
