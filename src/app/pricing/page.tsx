import type { Metadata } from "next";
import Link from "next/link";
import { APP_NAME, OPERATOR_NAME, SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Every ${APP_NAME} feature is free. No subscriptions, upgrades, or checkout.`,
  alternates: { canonical: "/pricing" },
  openGraph: { title: `Pricing · ${APP_NAME}`, url: "/pricing" },
};

const FEATURES = [
  "Browser-only OCR for Spotify Wrapped twin cards (screenshots never leave your device)",
  "Exact audio twin matching with mutual-consent reveal",
  "Free 1080×1920 Wrapped story cards",
  "Closest listeners and music-taste overlap discovery",
  "Live Taste Rarity Analytics",
  "Up to 25 active match requests",
  "One-tap full data deletion",
];

export default function PricingPage() {
  const pricingJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: APP_NAME,
    url: `${SITE_URL}/pricing`,
    applicationCategory: "MusicApplication",
    operatingSystem: "Any",
    offers: { "@type": "Offer", name: `${APP_NAME} Free`, price: "0", priceCurrency: "USD" },
  };

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="rounded-full border border-lime/40 bg-lime/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-lime">
          Free · No checkout
        </span>
        <h1 className="display text-4xl sm:text-5xl">
          Everything. <span className="text-lime">Free.</span>
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
          Every {APP_NAME} feature is available at no cost. No paid plans, subscriptions, or surprise charges.
        </p>
      </header>

      <section className="card flex flex-col gap-6 p-6 sm:p-8" aria-label="Free plan">
        <div>
          <h2 className="display text-2xl">Free, forever</h2>
          <p className="mt-2 text-sm text-white/70">
            {APP_NAME} is operated by {OPERATOR_NAME}. All features are included.
          </p>
        </div>
        <ul className="grid gap-3 text-sm text-white/80 sm:grid-cols-2">
          {FEATURES.map((item) => (
            <li key={item} className="flex gap-2.5">
              <span className="shrink-0 font-bold text-lime" aria-hidden>
                ✓
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-white/60">
          Closest listeners are optional and available to people aged 18 and over as a youth-safety precaution.
        </p>
        <Link href="/find" className="pill pill-primary w-full">
          Find my twin
        </Link>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pricingJsonLd).replace(/</g, "\\u003c") }}
      />
    </div>
  );
}
