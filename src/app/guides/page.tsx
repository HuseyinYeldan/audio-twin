import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME } from "@/lib/constants";
import { GUIDES, guidePath } from "@/lib/guides";

export const metadata: Metadata = {
  title: "Audio twin guides",
  description: `Guides to the Spotify Wrapped audio twin: what it is, how to find yours, and what the clues on the cards mean.`,
  alternates: { canonical: "/guides" },
  openGraph: { title: `Audio twin guides · ${APP_NAME}`, url: "/guides" },
};

export default function GuidesPage() {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 py-10">
      <header className="flex flex-col gap-3">
        <h1 className="display text-4xl">Audio twin guides</h1>
        <p className="text-lg text-white/75">
          Everything about the audio twin in your Wrapped: what the clues mean, and how to find the person behind them.
        </p>
      </header>
      <ul className="flex flex-col gap-3">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={guidePath(g.slug)} className="card flex flex-col gap-1.5 p-5 transition-colors hover:border-lime/40">
              <span className="display text-lg text-white">{g.title}</span>
              <span className="text-sm leading-relaxed text-white/70">{g.blurb}</span>
              <span className="pt-1 text-sm font-semibold text-lime">Read the guide →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
