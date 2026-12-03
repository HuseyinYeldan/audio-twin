import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_URL } from "@/lib/constants";
import { getGuide, GUIDES, guidePath } from "@/lib/guides";
import { jsonLd, ORGANIZATION_LD, pageMetadata, SHARE_IMAGE_URL } from "@/lib/seo";

/** Page metadata for a guide: its own title, description, canonical URL and share card. */
export function guideMetadata(slug: string): Metadata {
  const guide = getGuide(slug);
  return pageMetadata({ title: guide.title, description: guide.blurb, path: guidePath(slug), type: "article" });
}

/** A long-form guide: title, lede, the text, a way into the app and the other guides. */
export function Guide({ slug, children }: { slug: string; children: ReactNode }) {
  const guide = getGuide(slug);
  const others = GUIDES.filter((g) => g.slug !== slug);
  const url = `${SITE_URL}${guidePath(slug)}`;
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      ORGANIZATION_LD,
      {
        "@type": "Article",
        headline: guide.title,
        description: guide.blurb,
        image: SHARE_IMAGE_URL,
        datePublished: guide.publishedIso,
        dateModified: guide.updatedIso,
        inLanguage: "en",
        mainEntityOfPage: url,
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
      },
      {
        // Shown in search results as "audio-twins.app › Guides › …".
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE_URL}/guides` },
          { "@type": "ListItem", position: 3, name: guide.title, item: url },
        ],
      },
    ],
  };

  return (
    <article className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-5 py-10 text-[1rem] leading-relaxed text-white/80 [&_h2]:font-display [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:pt-5 [&_h2]:text-xl [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc [&_ol>li]:list-decimal [&_strong]:text-white [&_a]:text-lime [&_a]:underline-offset-2 hover:[&_a]:underline">
      <header className="flex flex-col gap-3">
        <Link href="/guides" className="self-start text-sm !text-muted !no-underline hover:!text-white">
          ← Guides
        </Link>
        <h1 className="display text-balance text-3xl leading-tight text-white sm:text-4xl">{guide.title}</h1>
        <p className="text-lg text-white/75">{guide.blurb}</p>
        <p className="text-xs text-muted">Updated {guide.updated}</p>
      </header>

      {children}

      <aside className="card mt-6 flex flex-col items-center gap-3 p-6 text-center">
        <p className="display text-xl text-white">Ready to look for your twin?</p>
        <p className="text-sm text-white/70">Upload your two twin cards. It&rsquo;s free and takes about a minute.</p>
        <Link href="/find" className="pill pill-primary !text-ink !no-underline">
          Find my twin
        </Link>
      </aside>

      <nav aria-label="More guides" className="flex flex-col gap-3 pt-4">
        <h2>More guides</h2>
        {others.map((g) => (
          <Link key={g.slug} href={guidePath(g.slug)} className="card flex flex-col gap-1 p-4 !no-underline hover:border-lime/40">
            <span className="font-semibold text-white">{g.title}</span>
            <span className="text-sm text-white/65">{g.blurb}</span>
          </Link>
        ))}
      </nav>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
    </article>
  );
}
