import "server-only";
import { createPolar, type Environment } from "@polar-sh/sdk/2026-10";
import { isPolarConfigured } from "@/lib/env";
import { getRepo } from "./repo";

let cachedClient: ReturnType<typeof createPolar> | null = null;

export function getPolarClient() {
  const accessToken = process.env.POLAR_ACCESS_TOKEN;
  if (!accessToken) throw new Error("POLAR_ACCESS_TOKEN is required");
  if (!cachedClient) {
    cachedClient = createPolar({
      accessToken,
      environment: (process.env.POLAR_ENVIRONMENT as Environment | undefined) || "production",
    });
  }
  return cachedClient;
}

export function getPolarProductId(): string {
  const productId = process.env.POLAR_PRODUCT_ID;
  if (!productId) throw new Error("POLAR_PRODUCT_ID is required");
  return productId;
}

/**
 * Verifies a returning checkout_id directly with Polar so the buyer sees
 * TwinFinder Plus unlocked immediately upon redirect even if the webhook
 * delivery is a second behind. Never trusts the query string alone.
 */
export async function syncCheckoutSuccess(userId: string, checkoutId: string): Promise<boolean> {
  if (!checkoutId || !isPolarConfigured()) return false;
  const repo = getRepo();
  if (await repo.hasPlus(userId)) return true;

  try {
    const checkout = await getPolarClient().checkouts.get(checkoutId);
    const meta = checkout.metadata as Record<string, unknown> | undefined;
    const metaUserId =
      typeof meta?.user_id === "string"
        ? meta.user_id
        : typeof meta?.reference_id === "string"
          ? meta.reference_id
          : null;
    const owner = checkout.external_customer_id ?? metaUserId;
    if (owner !== userId) return false;
    if (checkout.status !== "succeeded") return false;

    await repo.grantPlus({
      userId,
      provider: "polar",
      providerOrderId: null,
      providerCustomerId: checkout.customer_id ?? null,
      amountCents: checkout.total_amount ?? null,
      currency: checkout.currency ?? "usd",
    });
    return true;
  } catch (error) {
    console.error("Failed to verify Polar checkout session:", error);
    return false;
  }
}
