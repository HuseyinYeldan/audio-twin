import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { APP_NAME, SITE_URL } from "@/lib/constants";
import { getGuide, GUIDES, guidePath } from "@/lib/guides";

/** Page metadata for a guide: its own title, description and canonical URL. */
export function guideMetadata(slug: string): Metadata {
  const guide = getGuide(slug);
  const path = guidePath(slug);
  return {
    title: guide.title,
    description: guide.blurb,
    alternates: { canonical: path },
    openGraph: { type: "article", title: guide.title, description: guide.blurb, url: path },
  };
}

/** A long-form guide: title, lede, the text, a way into the app and the other guides. */
export function Guide({ slug, children }: { slug: string; children: ReactNode }) {
  const guide = getGuide(slug);
  const others = GUIDES.filter((g) => g.slug !== slug);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: guide.title,
    description: guide.blurb,
    dateModified: guide.updatedIso,
    mainEntityOfPage: `${SITE_URL}${guidePath(slug)}`,
    publisher: { "@type": "Organization", name: APP_NAME, url: SITE_URL },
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
        // Our own constants, and "<" is escaped anyway so the JSON can never close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </article>
  );
}
