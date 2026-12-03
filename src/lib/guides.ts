/** The guides under /guides, in the order the index lists them. */
export interface GuideInfo {
  slug: string;
  title: string;
  /** One or two sentences: the index card, the meta description and the lede. */
  blurb: string;
  updated: string;
  updatedIso: string;
  /** When the guide first went up, for search engines. */
  publishedIso: string;
}

export const GUIDES: GuideInfo[] = [
  {
    slug: "what-is-a-spotify-audio-twin",
    title: "What is a Spotify audio twin?",
    blurb:
      "What the audio twin in your Wrapped actually tells you, what each clue on the two cards means, and what it doesn't say.",
    updated: "3 December 2026",
    updatedIso: "2026-12-03",
    publishedIso: "2026-12-03",
  },
  {
    slug: "how-to-find-your-audio-twin",
    title: "How to find your audio twin, step by step",
    blurb:
      "Where the twin cards are in Wrapped, how to screenshot them so they read cleanly, and which details have to be exactly right.",
    updated: "3 December 2026",
    updatedIso: "2026-12-03",
    publishedIso: "2026-12-03",
  },
  {
    slug: "audio-twin-city",
    title: "Why your audio twin's city looks wrong",
    blurb:
      "\"Close to\" isn't \"lives in\". Translated city names, missing towns and \"City\" in the name, and how to pick the right place.",
    updated: "3 December 2026",
    updatedIso: "2026-12-03",
    publishedIso: "2026-12-03",
  },
];

export function guidePath(slug: string): string {
  return `/guides/${slug}`;
}

export function getGuide(slug: string): GuideInfo {
  const guide = GUIDES.find((g) => g.slug === slug);
  if (!guide) throw new Error(`Unknown guide: ${slug}`);
  return guide;
}
