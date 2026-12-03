import { webhooks } from "@polar-sh/sdk/2026-10";
import { getRepo } from "@/server/repo";

/**
 * Receives verified Polar webhook events (`order.paid`, `order.refunded`).
 * Kept strictly public (no auth middleware) and deduplicated on `webhook-id`.
 */
export async function POST(request: Request): Promise<Response> {
  const secret = process.env.POLAR_WEBHOOK_SECRET;
  if (!secret) {
    console.error("POLAR_WEBHOOK_SECRET is not configured");
    return Response.json({ received: false }, { status: 500 });
  }

  const body = await request.text();
  const webhookId = request.headers.get("webhook-id") ?? "";
  const headers = {
    "webhook-id": webhookId,
    "webhook-timestamp": request.headers.get("webhook-timestamp") ?? "",
    "webhook-signature": request.headers.get("webhook-signature") ?? "",
  };

  let event: webhooks.WebhookPayload;
  try {
    event = await webhooks.validateEvent(body, headers, secret);
  } catch (error) {
    if (error instanceof webhooks.PolarWebhookVerificationError) {
      return Response.json({ received: false }, { status: 403 });
    }
    if (error instanceof webhooks.PolarWebhookUnknownTypeError) {
      return Response.json({ received: true }, { status: 202 });
    }
    if (error instanceof webhooks.PolarWebhookError) {
      return Response.json({ received: false }, { status: 400 });
    }
    throw error;
  }

  const repo = getRepo();
  if (webhookId) {
    const fresh = await repo.recordWebhookEvent(webhookId, "polar", event.type);
    if (!fresh) return Response.json({ received: true, duplicate: true }, { status: 202 });
  }

  switch (event.type) {
    case "order.paid": {
      const order = event.data;
      const meta = order.metadata as Record<string, unknown> | undefined;
      const metaUserId =
        typeof meta?.user_id === "string"
          ? meta.user_id
          : typeof meta?.reference_id === "string"
            ? meta.reference_id
            : null;
      const userId = order.customer?.external_id ?? metaUserId;
      if (userId) {
        await repo.grantPlus({
          userId,
          provider: "polar",
          providerOrderId: order.id,
          providerCustomerId: order.customer_id ?? null,
          amountCents: order.total_amount ?? null,
          currency: order.currency ?? "usd",
        });
      } else {
        console.warn("Polar order.paid webhook missing external_id / metadata.user_id / reference_id:", order.id);
      }
      break;
    }

    case "order.refunded": {
      await repo.revokePlusByOrder(event.data.id);
      break;
    }
  }

  return Response.json({ received: true }, { status: 202 });
}
