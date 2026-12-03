import { webhooks } from "@polar-sh/sdk/2026-10";
import { isSupabaseConfigured } from "@/lib/env";
import { getRepo } from "@/server/repo";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Receives verified Polar webhook events (`order.paid`, `order.refunded`).
 * Kept strictly public (no auth middleware) and deduplicated on `webhook-id`
 * only AFTER the idempotent entitlement write succeeds so transient DB errors
 * still retry cleanly.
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
  if (webhookId && (await repo.hasWebhookEvent(webhookId))) {
    return Response.json({ received: true, duplicate: true }, { status: 202 });
  }

  switch (event.type) {
    case "order.paid": {
      const order = event.data;
      const meta = order.metadata as Record<string, unknown> | undefined;
      const metaUserId =
        typeof meta?.user_id === "string"
          ? meta.user_id.trim()
          : typeof meta?.reference_id === "string"
            ? meta.reference_id.trim()
            : null;
      const rawUserId = order.customer?.external_id?.trim() || metaUserId;
      const validUserId = rawUserId && (!isSupabaseConfigured() || UUID_RE.test(rawUserId)) ? rawUserId : null;

      if (validUserId) {
        try {
          await repo.grantPlus({
            userId: validUserId,
            provider: "polar",
            providerOrderId: order.id,
            providerCustomerId: order.customer_id ?? null,
            amountCents: order.total_amount ?? null,
            currency: order.currency ?? "usd",
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          // If the auth user was deleted before the webhook arrived, log and ack rather than retry forever.
          if (message.includes("foreign key constraint") || message.includes("23503")) {
            console.warn("Polar order.paid references deleted/unknown user:", order.id, validUserId);
          } else {
            throw error;
          }
        }
      } else {
        console.warn("Polar order.paid webhook missing valid user id:", order.id, rawUserId);
      }
      break;
    }

    case "order.refunded": {
      await repo.revokePlusByOrder(event.data.id);
      break;
    }
  }

  if (webhookId) {
    await repo.recordWebhookEvent(webhookId, "polar", event.type);
  }

  return Response.json({ received: true }, { status: 202 });
}
