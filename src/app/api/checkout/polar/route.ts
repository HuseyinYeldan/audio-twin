import { NextResponse } from "next/server";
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
    return NextResponse.redirect(`${origin}/signin?next=${encodeURIComponent("/api/checkout/polar")}`, 302);
  }

  const repo = getRepo();
  if (await repo.hasPlus(user.id)) {
    return NextResponse.redirect(`${origin}/closest?plus=active`, 302);
  }

  if (isDemoMode()) {
    return NextResponse.redirect(`${origin}/closest`, 302);
  }

  const email = user.label.includes("@") ? user.label : undefined;

  if (!isPolarConfigured()) {
    return NextResponse.redirect(buildCheckoutLinkUrl(user.id, email), 302);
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
    return NextResponse.redirect(redirectUrl.toString(), 302);
  } catch (error) {
    console.error("Polar checkout session failed, falling back to checkout link:", error);
    return NextResponse.redirect(buildCheckoutLinkUrl(user.id, email), 302);
  }
}
