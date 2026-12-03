import type { Metadata } from "next";
import Link from "next/link";
import {
  APP_NAME,
  CONTACT_EMAIL,
  contactMailto,
  OPERATOR_NAME,
  PLUS_PLAN_NAME,
  PLUS_PRICE_AMOUNT,
  PLUS_PRICE_USD,
  SITE_URL,
} from "@/lib/constants";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Simple, transparent pricing for ${APP_NAME}. Core Wrapped audio twin matching is free forever, with an optional ${PLUS_PRICE_USD} one-time ${PLUS_PLAN_NAME} upgrade.`,
  alternates: { canonical: "/pricing" },
  openGraph: { title: `Pricing · ${APP_NAME}`, url: "/pricing" },
};

const FREE_FEATURES = [
  "Browser-only OCR for Spotify Wrapped 2026 twin cards (screenshots never leave your device)",
  "Exact audio twin matching with mutual consent reveal — free forever",
  "Free match-back whenever another closest listener picks you",
  "Shareable search link and one-tap full data deletion at any time",
];

const PLUS_FEATURES = [
  "Everything in Free, forever — one-time payment, no recurring subscription",
  "Music-Taste Overlap Discovery: rank listeners by shared artists, top genres, shared songs, and listening-age decade",
  "Taste Rarity Analytics: live breakdown of how rare your artist bridge, genre, and listening profile are across TwinFinder",
  "Expanded compatibility limits: up to 50 closest listeners and 25 active requests",
  "High-resolution 9:16 Wrapped share cards and a Supporter badge on your profile",
];

const PRICING_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: APP_NAME,
  url: `${SITE_URL}/pricing`,
  applicationCategory: "MusicApplication",
  operatingSystem: "Any",
  offers: [
    {
      "@type": "Offer",
      name: `${APP_NAME} Free`,
      price: "0",
      priceCurrency: "USD",
    },
    {
      "@type": "Offer",
      name: PLUS_PLAN_NAME,
      price: PLUS_PRICE_AMOUNT,
      priceCurrency: "USD",
      description:
        "One-time digital upgrade unlocking music-taste overlap discovery, taste rarity analytics, up to 50 closest listeners and 25 requests, high-resolution 9:16 share cards, and a Supporter badge.",
    },
  ],
};

export default function PricingPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-5 py-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <p className="text-sm font-semibold uppercase tracking-widest text-lime">Pricing</p>
        <h1 className="display text-4xl sm:text-5xl">Simple, one-time pricing</h1>
        <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
          Finding your Spotify Wrapped audio twin is always free. Upgrade once with{" "}
          <strong className="text-white">{PLUS_PLAN_NAME}</strong> for music-taste overlap discovery, live taste rarity
          analytics, expanded compatibility limits, and HD 9:16 Wrapped share cards.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2" aria-label="Plans">
        <div className="card flex flex-col gap-6 p-6 sm:p-8">
          <div className="flex flex-col gap-2">
            <span className="label">Core tool</span>
            <h2 className="display text-2xl">Free</h2>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="display text-4xl text-white">$0</span>
              <span className="text-sm text-muted">forever</span>
            </div>
            <p className="text-sm text-white/70">
              Everything you need to parse your Wrapped twin cards and find your audio twin.
            </p>
          </div>

          <ul className="flex flex-1 flex-col gap-3 text-sm text-white/80">
            {FREE_FEATURES.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-0.5 shrink-0 font-bold text-lime" aria-hidden>
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <Link href="/find" className="pill pill-secondary w-full">
            Start for free
          </Link>
        </div>

        <div className="card flex flex-col gap-6 border-lime/50 p-6 shadow-[0_0_40px_rgb(215_245_122/0.08)] sm:p-8">
          <div className="flex flex-col gap-2">
            <span className="inline-flex w-fit rounded-full bg-lime/15 px-3 py-1 text-xs font-semibold text-lime">
              One-time digital upgrade
            </span>
            <h2 className="display text-2xl">{PLUS_PLAN_NAME}</h2>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="display text-4xl text-lime">{PLUS_PRICE_USD}</span>
              <span className="text-sm text-muted">USD · one-time payment</span>
            </div>
            <p className="text-sm text-white/70">
              Unlock closest-listener &amp; music-taste overlap discovery, taste rarity analytics, and HD 9:16 story
              cards — no subscription.
            </p>
          </div>

          <ul className="flex flex-1 flex-col gap-3 text-sm text-white/85">
            {PLUS_FEATURES.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span className="mt-0.5 shrink-0 font-bold text-lime" aria-hidden>
                  ✓
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2">
            <Link href="/api/checkout/polar" className="pill pill-primary w-full">
              Unlock {PLUS_PLAN_NAME} · {PLUS_PRICE_USD}
            </Link>
            <p className="text-center text-xs text-muted">
              One-time checkout via Polar.sh. Unlocks immediately on your Google account.
            </p>
          </div>
        </div>
      </section>

      <section className="card flex flex-col gap-4 p-6 text-sm leading-relaxed text-white/75 sm:p-8">
        <h2 className="display text-xl text-white">Billing, taxes &amp; refunds</h2>
        <p>
          {APP_NAME} is operated by <strong className="text-white">{OPERATOR_NAME}</strong>. Payments and checkout are
          processed securely by <strong className="text-white">Polar.sh</strong> (Polar Software, Inc.), our Merchant
          of Record, which calculates and collects applicable local VAT or sales tax based on your location and issues
          order receipts.
        </p>
        <p>
          Every {PLUS_PLAN_NAME} purchase is covered by our{" "}
          <Link href="/refunds" className="text-lime underline hover:text-white">
            14-day Refund Policy
          </Link>
          . By purchasing, you agree to our{" "}
          <Link href="/terms" className="text-lime underline hover:text-white">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-lime underline hover:text-white">
            Privacy Policy
          </Link>
          . Questions about billing or your account? Email{" "}
          <a href={contactMailto(`${APP_NAME} billing question`)} className="text-lime underline hover:text-white">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>

      <section className="card flex flex-col gap-3 p-6 text-sm leading-relaxed text-white/75 sm:p-8">
        <h2 className="display text-xl text-white">About {APP_NAME}</h2>
        <p>
          {APP_NAME} is a music-taste analytics and Spotify Wrapped companion web app for listeners aged 13 and over,
          operated by <strong className="text-white">{OPERATOR_NAME}</strong>. There are no uploaded photo galleries,
          personal bios, swiping, or in-app messaging &mdash; only Wrapped music card comparisons, taste rarity
          analytics, Google account avatars on optional Closest listener cards (hideable at any time), and opt-in
          social handle exchange on a mutual match. {APP_NAME} is an independent project and is not affiliated with or
          endorsed by Spotify.
        </p>
      </section>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PRICING_JSON_LD).replace(/</g, "\\u003c") }}
      />
    </div>
  );
}
