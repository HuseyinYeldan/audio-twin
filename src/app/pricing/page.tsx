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
  "Free 1080×1920 9:16 Wrapped Story Cards ready for Instagram Stories & TikTok",
  "Free match-back whenever another closest listener picks you, plus one-tap full data deletion",
];

const PLUS_FEATURES = [
  {
    title: "Everything in Free, forever",
    body: "One-time payment — zero subscriptions, zero surprise renewals.",
  },
  {
    title: "Music-Taste Overlap Discovery",
    body: "Unblur & rank up to 50 closest + 50 music-overlap listeners by shared artists, top genres, shared songs, and listening-age decade.",
  },
  {
    title: "Live Taste Rarity Analytics",
    body: "See exact live rarity stats for your artist bridge, top genre, track, and how many cards match your age & sign.",
  },
  {
    title: "Expanded limits (50 list · 25 requests)",
    body: "Send up to 25 active match requests — and anyone you pick can match back for free.",
  },
  {
    title: "★ Supporter badge & priority placement",
    body: "Stand out with a glowing lime Supporter badge and priority ranking in Closest lists.",
  },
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
        "One-time digital upgrade unlocking music-taste overlap discovery, taste rarity analytics, up to 50 closest listeners and 25 requests, and a Supporter badge with priority placement.",
    },
  ],
};

export default function PricingPage() {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-5 py-10">
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-lime/40 bg-lime/10 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-lime">
          One-time pass · No subscription
        </span>
        <h1 className="display text-4xl sm:text-5xl">
          Pay once. <span className="text-lime">Unlock everything.</span>
        </h1>
        <p className="max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
          Finding your Spotify Wrapped audio twin and downloading 9:16 story cards are always free. For less than a
          coffee ({PLUS_PRICE_USD} once), <strong className="text-white">{PLUS_PLAN_NAME}</strong> unblurs your closest
          listeners, unlocks music-taste overlap, live rarity stats, and Supporter priority forever.
        </p>
      </header>

      <section className="grid items-stretch gap-6 md:grid-cols-2" aria-label="Plans">
        {/* Highlighted Plus card first on mobile, right on desktop */}
        <div className="green-grain-card flex flex-col gap-6 p-6 sm:p-8 md:order-2">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lime/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-lime">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-75" />
                  <span className="relative inline-flex size-2 rounded-full bg-lime" />
                </span>
                Most popular
              </span>
              <span className="rounded-full border border-white/20 bg-ink/45 px-2.5 py-0.5 text-[11px] font-semibold text-white/85">
                Never recurs
              </span>
            </div>
            <h2 className="display mt-1 text-3xl text-white">{PLUS_PLAN_NAME}</h2>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="display text-5xl text-lime">{PLUS_PRICE_USD}</span>
              <span className="text-sm font-medium text-white/80">USD · one-time</span>
            </div>
            <p className="text-sm text-white/80">
              Don&rsquo;t wait on a 1-in-a-million twin — unblur your closest matches &amp; music soulmates today.
            </p>
          </div>

          <ul className="flex flex-1 flex-col gap-3 text-sm">
            {PLUS_FEATURES.map((item) => (
              <li key={item.title} className="flex gap-2.5 rounded-xl border border-white/10 bg-ink/45 p-3">
                <span className="mt-0.5 shrink-0 font-bold text-lime" aria-hidden>
                  ✓
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-white">{item.title}</span>
                  <span className="text-xs leading-relaxed text-white/75">{item.body}</span>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2.5">
            <a href="/api/checkout/polar" className="pill pill-lime min-h-13 w-full text-base font-extrabold">
              Unlock {PLUS_PLAN_NAME} · {PLUS_PRICE_USD} →
            </a>
            <p className="text-center text-xs text-white/75">
              ⚡ Instant unlock on your Google account · 18+ for Closest discovery · 14-day refund guarantee
            </p>
          </div>
        </div>

        <div className="card flex flex-col gap-6 p-6 sm:p-8 md:order-1">
          <div className="flex flex-col gap-2">
            <span className="label">Core tool</span>
            <h2 className="display text-2xl">Free</h2>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="display text-4xl text-white">$0</span>
              <span className="text-sm text-muted">forever</span>
            </div>
            <p className="text-sm text-white/70">
              Everything you need to scan your Wrapped twin cards and wait for your exact audio twin.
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
      </section>

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Guarantees">
        <div className="card flex flex-col gap-1 p-4 text-center">
          <span className="text-lg" aria-hidden>
            ⚡
          </span>
          <span className="text-sm font-semibold text-white">Instant unlock</span>
          <span className="text-xs text-white/65">Unblurs immediately after checkout</span>
        </div>
        <div className="card flex flex-col gap-1 p-4 text-center">
          <span className="text-lg" aria-hidden>
            🔒
          </span>
          <span className="text-sm font-semibold text-white">No subscription</span>
          <span className="text-xs text-white/65">Pay {PLUS_PRICE_USD} once — never charged again</span>
        </div>
        <div className="card flex flex-col gap-1 p-4 text-center">
          <span className="text-lg" aria-hidden>
            ↩️
          </span>
          <span className="text-sm font-semibold text-white">14-day refunds</span>
          <span className="text-xs text-white/65">
            Backed by our{" "}
            <Link href="/refunds" className="text-lime underline hover:text-white">
              Refund Policy
            </Link>
          </span>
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
