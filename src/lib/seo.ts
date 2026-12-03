import type { Metadata } from "next";
import { APP_NAME, OPERATOR_NAME, SITE_URL } from "./constants";

/** The share card built by app/opengraph-image.tsx, for pages that set their own Open Graph data. */
const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: `${APP_NAME}: find your Wrapped audio twin`,
};

/** The share card's full address, for structured data. */
export const SHARE_IMAGE_URL = `${SITE_URL}${SHARE_IMAGE.url}`;

/**
 * Metadata for a public page. Next.js replaces `openGraph` and `twitter` whole
 * rather than merging them with the layout's, so a page that sets either must
 * set all of it: otherwise it loses its share image, and X shows the home
 * page's title. Every public page goes through here so nothing is dropped.
 */
export function pageMetadata({
  title,
  description,
  path,
  type = "website",
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  /** Use the title as is, without " · TwinFinder" after it (the home page). */
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} · ${APP_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: APP_NAME,
      locale: "en_US",
      title: fullTitle,
      description,
      url: path,
      images: [SHARE_IMAGE],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: [SHARE_IMAGE] },
  };
}

/** Who runs the site, for structured data. */
export const ORGANIZATION_LD = {
  "@type": "Organization",
  "@id": `${SITE_URL}/#organization`,
  name: OPERATOR_NAME,
  alternateName: APP_NAME,
  url: SITE_URL,
  logo: { "@type": "ImageObject", url: `${SITE_URL}/icon`, width: 512, height: 512 },
};

/** Structured data as a string safe to put in a <script> tag: "<" is escaped so the JSON can never close it. */
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
