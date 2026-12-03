import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { APP_NAME, CONTACT_EMAIL, contactMailto, OPERATOR_NAME, PLUS_PLAN_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: `How refunds work for earlier ${PLUS_PLAN_NAME} orders processed by Polar.sh.`,
  alternates: { canonical: "/refunds" },
  openGraph: { title: `Refund Policy · ${APP_NAME}`, url: "/refunds" },
};

export default function RefundsPage() {
  return (
    <Prose title="Refund Policy" updated="3 December 2026">
      <p>
        {APP_NAME} (<code>audio-twins.app</code>) is operated by <strong>{OPERATOR_NAME}</strong>. Our order process
        and payment processing are handled by our Merchant of Record, <strong>Polar.sh</strong> (Polar Software, Inc.),
        which manages billing, applicable sales taxes/VAT, and order receipts.
      </p>

      <h2>14-day refund window</h2>
      <p>
        Earlier purchases of <strong>{PLUS_PLAN_NAME}</strong> (a one-time digital software upgrade no longer offered; see{" "}
        <Link href="/pricing" className="text-lime underline hover:text-white">
          Pricing
        </Link>
        ) are eligible for a full refund within <strong>14 calendar days</strong> of the purchase date, without
        needing to give a reason, in accordance with applicable consumer protection laws.
      </p>

      <h2>How to request a refund</h2>
      <p>
        Email us within 14 days of your purchase at{" "}
        <a href={contactMailto(`${APP_NAME} refund request`)} className="text-lime underline hover:text-white">
          {CONTACT_EMAIL}
        </a>{" "}
        with the email address used at checkout and your Polar order ID (shown on your receipt). We will issue your
        refund through Polar promptly.
      </p>

      <h2>Processing time and what happens after a refund</h2>
      <ul>
        <li>
          Approved refunds are returned to your original payment method via Polar.sh. Depending on your bank or card
          issuer, funds typically appear within 5 to 10 business days.
        </li>
        <li>
          A refund removes the legacy {PLUS_PLAN_NAME} supporter badge from your account. All product features remain
          free and available unless you delete your data in Settings.
        </li>
      </ul>

      <h2>Exceptions</h2>
      <p>
        Refund requests made more than 14 calendar days after the purchase date are generally not eligible unless
        required by local law, and we reserve the right to refuse a refund in cases of fraud or refund abuse.
      </p>

      <h2>Related policies &amp; contact</h2>
      <p>
        See also our{" "}
        <Link href="/pricing" className="text-lime underline hover:text-white">
          Pricing
        </Link>
        ,{" "}
        <Link href="/terms" className="text-lime underline hover:text-white">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="text-lime underline hover:text-white">
          Privacy Policy
        </Link>
        . For any billing or refund questions, contact{" "}
        <a href={contactMailto(`${APP_NAME} refund question`)} className="text-lime underline hover:text-white">
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </Prose>
  );
}
