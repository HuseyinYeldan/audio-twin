import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { APP_NAME, CONTACT_EMAIL, contactMailto, OPERATOR_NAME, PLUS_PLAN_NAME } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Refund Policy",
  description: `How refunds work for ${PLUS_PLAN_NAME} orders processed by Paddle.com.`,
  alternates: { canonical: "/refunds" },
  openGraph: { title: `Refund Policy · ${APP_NAME}`, url: "/refunds" },
};

export default function RefundsPage() {
  return (
    <Prose title="Refund Policy" updated="3 December 2026">
      <p>
        {APP_NAME} (<code>audio-twins.app</code>) is operated by <strong>{OPERATOR_NAME}</strong>. Our order process
        is conducted by our online reseller <strong>Paddle.com</strong>. Paddle.com is the Merchant of Record for all
        our orders and handles all payment processing, customer billing inquiries, and returns.
      </p>

      <h2>14-day refund window</h2>
      <p>
        All purchases of <strong>{PLUS_PLAN_NAME}</strong> (a one-time digital software upgrade; see{" "}
        <Link href="/pricing" className="text-lime underline hover:text-white">
          Pricing
        </Link>
        ) are eligible for a full refund within <strong>14 calendar days</strong> of the purchase date, without
        needing to give a reason, in accordance with Paddle&rsquo;s Buyer Terms and applicable consumer protection
        laws.
      </p>

      <h2>How to request a refund</h2>
      <p>You can request a refund within 14 days of your order in either of two ways:</p>
      <ul>
        <li>
          <strong>Via your Paddle receipt:</strong> open the order confirmation email sent by Paddle.com and use the
          included order support link to submit a refund request directly with Paddle.
        </li>
        <li>
          <strong>By email:</strong> write to us at{" "}
          <a href={contactMailto(`${APP_NAME} refund request`)} className="text-lime underline hover:text-white">
            {CONTACT_EMAIL}
          </a>{" "}
          with the email address used at checkout and your Paddle order or transaction ID. We will process your
          request through Paddle promptly.
        </li>
      </ul>

      <h2>Processing time and what happens after a refund</h2>
      <ul>
        <li>
          Approved refunds are returned to your original payment method by Paddle.com. Depending on your bank or card
          issuer, funds typically appear within 5 to 10 business days.
        </li>
        <li>
          Once a refund is issued, {PLUS_PLAN_NAME} features are removed from your account. Your free audio twin
          search remains available unless you delete your data in Settings.
        </li>
      </ul>

      <h2>Exceptions</h2>
      <p>
        In line with Paddle&rsquo;s Buyer Terms, refund requests made more than 14 calendar days after the purchase
        date are generally not eligible unless required by local law, and Paddle reserves the right to refuse a refund
        where there is evidence of fraud, refund abuse, or other manipulative behaviour.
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
