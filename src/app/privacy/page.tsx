import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { APP_NAME, CONTACT_EMAIL, contactMailto, OPERATOR_NAME, PLUS_PLAN_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${APP_NAME} (operated by ${OPERATOR_NAME}) handles your data: what we keep, who can see it, and how to delete it.`,
  alternates: { canonical: "/privacy" },
  openGraph: { title: `Privacy Policy · ${APP_NAME}`, url: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <Prose title="Privacy Policy" updated="3 December 2026">
      <p>
        {APP_NAME} (<code>audio-twins.app</code>) is operated by <strong>{OPERATOR_NAME}</strong> and helps music
        listeners compare Spotify Wrapped &ldquo;audio twin&rdquo; cards and find their audio twin. This page explains
        what we collect, why, and who can see it.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your account:</strong> an ID and your email address. If you sign in with Google, also your Google
          profile picture URL (Google shares nothing else: no contacts, no Gmail). If you sign in with email, we send
          you a one-time code and nothing else. Used to keep your data yours, retain any past {PLUS_PLAN_NAME} purchase record, and optionally display your avatar on
          Closest listener cards.
        </li>
        <li>
          <strong>Your twin card:</strong> what Wrapped told you about your twin (location, age, star sign, listening
          time, join date, shared artists, genre and song, and the card&rsquo;s language), plus the text we read from
          your screenshots. The screenshots themselves stay on your device.
        </li>
        <li>
          <strong>About you:</strong> your age and star sign (worked out from your birthday, which we don&rsquo;t
          keep), your city, when you joined Spotify and when you usually listen.
        </li>
        <li>
          <strong>Your contacts:</strong> the social handles you choose to add, and your optional note.
        </li>
      </ul>
      <p>
        <strong>Your screenshots never leave your device.</strong> We read them in your browser and only send the text.
      </p>

      <h2>Who can see what</h2>
      <ul>
        <li>Nobody can browse or search other users&rsquo; full profiles or contact handles.</li>
        <li>
          <strong>Closest listeners (optional, youth-safety minimum age of 18):</strong> {APP_NAME} is a music-taste
          companion utility with no personal bios or in-app messaging. If you opt in to Closest listeners, you&rsquo;re
          listed only for other opted-in listeners aged 18 and over whose Wrapped card or music taste comes close to
          yours. They see your age, star sign, approximate distance to the place on their card, and your Google account
          profile picture (if you signed in with Google) &mdash; never your city, full name, email, or contacts. You can hide your profile picture or
          turn off Closest listeners at any time on the Closest page.
        </li>
        <li>
          Your chosen social handle and note are shown only to <strong>mutual matches</strong>: your audio twin (after a
          mutual match where you enabled automatic reveal or tapped &ldquo;Yes&rdquo;) and a closest listener only if
          you both mutually connect. A closest connection also sees the music on your Wrapped card (artists, genre,
          song, listening age) and when you usually listen.
        </li>
        <li>Your match never sees your birthday, exact city, email, or account details.</li>
        <li>We never sell your personal data or share your card, contacts, or matches with Spotify or advertisers.</li>
      </ul>

      <h2>Past purchases</h2>
      <p>
        All {APP_NAME} features are currently free, and checkout is unavailable. Any earlier purchases of{" "}
        <strong>{PLUS_PLAN_NAME}</strong> were processed by our Merchant of Record, <strong>Polar.sh</strong> (Polar
        Software, Inc.). Polar collected payment details, billing country, and tax information to process those orders
        and issue receipts. {APP_NAME} never sees or stores card numbers; we retain order IDs and payment status for
        accounting and support. See{" "}
        <a href="https://polar.sh/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-lime underline hover:text-white">
          Polar&rsquo;s Privacy Policy
        </a>{" "}
        and our{" "}
        <Link href="/refunds" className="text-lime underline hover:text-white">
          Refund Policy
        </Link>
        .
      </p>

      <h2>Ads</h2>
      <p>
        We show ads from Google AdSense to help keep core {APP_NAME} matching free. Ads never see your twin card,
        contacts, matches, or account: Google only sees that a page of this site was visited, like on any site with ads.
      </p>
      <ul>
        <li>
          Google and its partners use cookies to show ads based on your visits to this and other sites. See{" "}
          <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer">
            how Google uses information from sites that use its services
          </a>
          .
        </li>
        <li>
          You can turn off personalised ads in{" "}
          <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
            Google&rsquo;s ad settings
          </a>
          , or opt out of other ad companies&rsquo; cookies at{" "}
          <a href="https://www.aboutads.info/choices" target="_blank" rel="noopener noreferrer">
            aboutads.info
          </a>
          .
        </li>
        <li>
          In the EU, UK and Switzerland you&rsquo;re asked first: ad cookies are only used if you agree, and you can
          change your mind from the &ldquo;Privacy and cookie settings&rdquo; link the message leaves on the page.
        </li>
      </ul>

      <h2>Your consent and choices</h2>
      <p>
        We process your data based on your consent when you submit your Wrapped details. Automatic reveal and closest
        listeners are off unless you turn them on. You can delete everything at any time in Settings: your account, twin
        card, contacts, and matches are removed immediately.
      </p>

      <h2>Where it&rsquo;s stored</h2>
      <p>
        Data is stored with our database provider (Supabase) and the app is hosted on Vercel. Data is kept until you
        delete it or the service shuts down.
      </p>

      <h2>Reports</h2>
      <p>If you report a match, we keep the report and the match details so we can review it.</p>

      <h2>Contact</h2>
      <p>
        Questions or requests about your data: email {OPERATOR_NAME} at{" "}
        <a href={contactMailto(`${APP_NAME} privacy question`)} className="text-lime underline hover:text-white">
          {CONTACT_EMAIL}
        </a>
        . You can delete your account and all your data yourself any time in Settings. See also our{" "}
        <Link href="/terms" className="text-lime underline hover:text-white">
          Terms of Service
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
