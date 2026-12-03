import { NextResponse } from "next/server";
import { CLOSEST_MIN_AGE } from "@/lib/closest";
import { POLAR_CHECKOUT_LINK, SITE_URL } from "@/lib/constants";
import { isDemoMode, isPolarConfigured } from "@/lib/env";
import { getUser } from "@/server/auth";
import { getPolarClient, getPolarProductId } from "@/server/polar";
import { getRepo } from "@/server/repo";

function requestOrigin(request: Request): string {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const proto = request.headers.get("x-forwarded-proto") ?? "https";
  if (host && !host.includes("localhost") && !host.includes("127.0.0.1")) {
    return `${proto}://${host}`;
  }
  return host ? `http://${host}` : SITE_URL;
}

function noStoreRedirect(url: string): NextResponse {
  return NextResponse.redirect(url, {
    status: 302,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

function buildCheckoutLinkUrl(userId: string, email?: string): string {
  const link = new URL(POLAR_CHECKOUT_LINK);
  link.searchParams.set("reference_id", userId);
  if (email) link.searchParams.set("customer_email", email);
  link.searchParams.set("theme", "dark");
  return link.toString();
}

/**
 * Starts a Polar Checkout for the authenticated user:
 * - If POLAR_ACCESS_TOKEN + POLAR_PRODUCT_ID are set, creates a Checkout Session
 *   bound to `external_customer_id = user.id`.
 * - Otherwise redirects straight to the live Polar Checkout Link with
 *   `reference_id = user.id` (copied by Polar to `order.metadata.reference_id`
 *   so `/api/webhooks/polar` unlocks Plus automatically).
 */
export async function GET(request: Request): Promise<Response> {
  const origin = requestOrigin(request);
  const user = await getUser({ strict: true });
  if (!user) {
    return noStoreRedirect(`${origin}/signin?next=${encodeURIComponent("/api/checkout/polar")}`);
  }

  const repo = getRepo();
  const [alreadyPlus, submission] = await Promise.all([repo.hasPlus(user.id), repo.getSubmissionByUser(user.id)]);
  if (alreadyPlus) {
    return noStoreRedirect(`${origin}/closest?plus=active`);
  }

  // Closest listeners (the core Plus feature) are 18+ only: never charge under-18 users.
  if (submission && submission.self.age < CLOSEST_MIN_AGE) {
    return noStoreRedirect(`${origin}/closest`);
  }

  if (isDemoMode()) {
    return noStoreRedirect(`${origin}/closest`);
  }

  const email = user.label.includes("@") ? user.label : undefined;

  if (!isPolarConfigured()) {
    return noStoreRedirect(buildCheckoutLinkUrl(user.id, email));
  }

  const ipAddress =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    request.headers.get("cf-connecting-ip") ??
    undefined;

  try {
    const checkout = await getPolarClient().checkouts.create({
      products: [getPolarProductId()],
      external_customer_id: user.id,
      customer_email: email,
      customer_ip_address: ipAddress,
      metadata: { user_id: user.id, reference_id: user.id },
      success_url: `${origin}/closest?checkout_id={CHECKOUT_ID}`,
      return_url: `${origin}/closest`,
    });

    const redirectUrl = new URL(checkout.url);
    redirectUrl.searchParams.set("theme", "dark");
    return noStoreRedirect(redirectUrl.toString());
  } catch (error) {
    console.error("Polar checkout session failed, falling back to checkout link:", error);
    return noStoreRedirect(buildCheckoutLinkUrl(user.id, email));
  }
}
