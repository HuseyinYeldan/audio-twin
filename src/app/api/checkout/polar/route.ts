import { NextResponse } from "next/server";
import { SITE_URL } from "@/lib/constants";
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

/**
 * Creates a hosted Polar Checkout Session bound to the authenticated user's ID
 * (`external_customer_id`) and redirects to Polar's dark-themed checkout.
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

  if (!isPolarConfigured()) {
    return NextResponse.redirect(`${origin}/pricing?checkout=unavailable`, 302);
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
      customer_email: user.label.includes("@") ? user.label : undefined,
      customer_ip_address: ipAddress,
      metadata: { user_id: user.id },
      success_url: `${origin}/closest?checkout_id={CHECKOUT_ID}`,
      return_url: `${origin}/closest`,
    });

    const redirectUrl = new URL(checkout.url);
    redirectUrl.searchParams.set("theme", "dark");
    return NextResponse.redirect(redirectUrl.toString(), 302);
  } catch (error) {
    console.error("Polar checkout creation failed:", error);
    return NextResponse.redirect(`${origin}/closest?checkout=error`, 302);
  }
}
