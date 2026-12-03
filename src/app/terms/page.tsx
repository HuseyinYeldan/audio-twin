import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import {
  APP_NAME,
  CONTACT_EMAIL,
  contactMailto,
  OPERATOR_NAME,
  PLUS_PLAN_NAME,
  PLUS_PRICE_USD,
} from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `Terms of Service for ${APP_NAME}, a Spotify Wrapped music-taste analytics and audio twin utility operated by ${OPERATOR_NAME}.`,
  alternates: { canonical: "/terms" },
  openGraph: { title: `Terms of Service · ${APP_NAME}`, url: "/terms" },
};

export default function TermsPage() {
  return (
    <Prose title="Terms of Service" updated="3 December 2026">
      <p>
        {APP_NAME} (<code>audio-twins.app</code>) is a music-taste analytics and Spotify Wrapped companion web app
        operated by <strong>{OPERATOR_NAME}</strong> (&ldquo;we&rdquo;, &ldquo;us&rdquo;). {APP_NAME} is an
        independent fan project and is not affiliated with, endorsed by, or connected to Spotify. Spotify and Wrapped
        are trademarks of Spotify AB.
      </p>

      <h2>What {APP_NAME} is</h2>
      <p>
        {APP_NAME} is a music-taste analytics and Spotify Wrapped companion utility for listeners aged 13 and over to
        parse their Spotify Wrapped audio twin cards, explore music-taste compatibility, and optionally connect with
        their algorithmic Wrapped audio twin. {APP_NAME} is <strong>not a dating service</strong> and has no uploaded
        photo galleries, personal bios, swiping, or in-app messaging.
      </p>

      <h2>Using {APP_NAME}</h2>
      <ul>
        <li>You must be at least 13 years old to use {APP_NAME}.</li>
        <li>Only upload your own Wrapped screenshots and enter accurate music and card details.</li>
        <li>Only add social handles that belong to you.</li>
        <li>Do not use {APP_NAME} for harassment, spam, scraping, or trying to locate someone who has not opted in.</li>
        <li>Be respectful if you reach out to a matched music listener; if they don&rsquo;t reply, move on.</li>
      </ul>

      <h2>Matches &amp; closest listeners</h2>
      <p>
        Audio twin matching is a best-effort comparison based on what Spotify Wrapped displays on your cards. A match
        might not be your exact algorithmic twin, and your twin may never sign up. We cannot guarantee a match.
      </p>
      <p>
        <strong>Closest listeners</strong> (marked &ldquo;Not Twin&rdquo;) is an optional music-compatibility feature
        for people who want to see other opted-in listeners whose Wrapped cards or music taste come closest to theirs.
        Purely as a youth-safety precaution, this optional feature is limited to listeners aged 18 and over. Opted-in
        Closest cards display your Google account profile picture (blurred for free viewers; hideable at any time on
        the Closest page), age, star sign, and approximate distance. Social handles and full Wrapped music tastes are
        only shown when both listeners mutually choose to connect.
      </p>

      <h2>Pricing, billing &amp; Merchant of Record</h2>
      <p>
        Core audio twin matching and 9:16 story cards are free. An optional one-time digital upgrade,{" "}
        <strong>{PLUS_PLAN_NAME}</strong> ({PLUS_PRICE_USD} USD), unlocks closest-listener &amp; music-taste overlap
        discovery, live taste rarity analytics, expanded compatibility limits, and a Supporter badge. Full details are
        listed on our{" "}
        <Link href="/pricing" className="text-lime underline hover:text-white">
          Pricing page
        </Link>
        .
      </p>
      <p>
        Our order process is conducted by our Merchant of Record, <strong>Polar.sh</strong> (Polar Software, Inc.),
        which handles payment processing, applicable VAT or sales tax, and receipts. Purchases are covered by our{" "}
        <Link href="/refunds" className="text-lime underline hover:text-white">
          14-day Refund Policy
        </Link>
        .
      </p>

      <h2>Safety &amp; moderation</h2>
      <p>
        You control which social handle you choose to share and can unmatch, turn off closest listeners, or delete your
        entire account and data at any time in Settings. Never share sensitive personal or financial information
        online. Use the report button on any match to flag misuse; we review reports and may remove accounts that
        violate these terms.
      </p>

      <h2>Changes &amp; contact</h2>
      <p>
        We may update these terms from time to time and will update the date at the top of this page. Questions about
        these terms or billing? Contact {OPERATOR_NAME} at{" "}
        <a href={contactMailto(`${APP_NAME} terms question`)} className="text-lime underline hover:text-white">
          {CONTACT_EMAIL}
        </a>
        . See also our{" "}
        <Link href="/privacy" className="text-lime underline hover:text-white">
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link href="/refunds" className="text-lime underline hover:text-white">
          Refund Policy
        </Link>
        .
      </p>
    </Prose>
  );
}
