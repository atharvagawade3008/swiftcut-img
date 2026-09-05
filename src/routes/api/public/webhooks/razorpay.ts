import { createFileRoute } from "@tanstack/react-router";

import { verifyWebhookSignature } from "@/lib/razorpay.server";
import { applyPaidPayment, markPaymentFailed } from "@/lib/payments.server";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        status?: string;
      };
    };
  };
}

export const Route = createFileRoute("/api/public/webhooks/razorpay")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const raw = await request.text();
        const signature = request.headers.get("x-razorpay-signature");

        if (!verifyWebhookSignature(raw, signature)) {
          return new Response("Invalid signature", { status: 401 });
        }

        let body: RazorpayWebhookPayload;
        try {
          body = JSON.parse(raw) as RazorpayWebhookPayload;
        } catch {
          return new Response("Invalid payload", { status: 400 });
        }

        const eventId = request.headers.get("x-razorpay-event-id") ?? "";
        const eventType = body.event ?? "unknown";
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Idempotency: the event ledger rejects duplicates on the primary key.
        if (eventId) {
          const { error } = await supabaseAdmin
            .from("razorpay_events")
            .insert({ id: eventId, event_type: eventType, payload: body as never });
          if (error) return new Response("ok (duplicate)", { status: 200 });
        }

        const entity = body.payload?.payment?.entity;
        const orderId = entity?.order_id;

        try {
          if (orderId && (eventType === "payment.captured" || eventType === "order.paid")) {
            await applyPaidPayment({ orderId, paymentId: entity?.id ?? "unknown" });
          } else if (orderId && eventType === "payment.failed") {
            await markPaymentFailed(orderId);
          }
        } catch (error) {
          console.error("[snapcut] webhook handling failed", eventType, error);
          return new Response("Processing error", { status: 500 });
        }

        return new Response("ok", { status: 200 });
      },
    },
  },
});
