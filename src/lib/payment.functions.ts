import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export class PaymentError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

/** Public info the browser needs to open Razorpay Checkout (key id only). */
export const getPaymentPublicConfig = createServerFn({ method: "GET" }).handler(async () => {
  const keyId = process.env["RAZORPAY_KEY_ID"] ?? null;
  return { enabled: Boolean(keyId && process.env["RAZORPAY_KEY_SECRET"]), keyId };
});

/** Creates the Razorpay order server-side and records a pending payment row. */
export const createPlanCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ planId: z.enum(["pro", "business"]) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { razorpayFetch, PaymentConfigError } = await import("./razorpay.server");

    const { data: plan } = await supabaseAdmin
      .from("plans")
      .select("id, name, price_amount, currency, monthly_credits")
      .eq("id", data.planId)
      .maybeSingle();
    if (!plan || plan.price_amount <= 0)
      throw new PaymentError("PLAN_NOT_PURCHASABLE", "That plan can't be purchased.");

    try {
      const order = await razorpayFetch<{ id: string; amount: number; currency: string }>("/orders", {
        method: "POST",
        body: JSON.stringify({
          amount: plan.price_amount,
          currency: plan.currency,
          receipt: `snapcut-${context.userId.slice(0, 8)}-${Date.now()}`,
          notes: { user_id: context.userId, plan_id: plan.id },
        }),
      });

      await supabaseAdmin.from("payments").insert({
        user_id: context.userId,
        plan_id: plan.id,
        kind: "subscription",
        amount: plan.price_amount,
        currency: plan.currency,
        credits_granted: 0,
        status: "CREATED",
        razorpay_order_id: order.id,
      });

      return {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        planName: plan.name,
      };
    } catch (error) {
      if (error instanceof PaymentConfigError)
        throw new PaymentError("PAYMENTS_NOT_CONFIGURED", error.message);
      throw new PaymentError(
        "CHECKOUT_FAILED",
        "We couldn't start the payment. Please try again in a moment.",
      );
    }
  });

/**
 * Verifies the checkout signature server-side. Webhooks remain the source of
 * truth; this only lets the UI reflect a confirmed payment immediately.
 */
export const verifyPlanPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        orderId: z.string().min(4),
        paymentId: z.string().min(4),
        signature: z.string().min(10),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { verifyCheckoutSignature } = await import("./razorpay.server");
    const { applyPaidPayment } = await import("./payments.server");

    if (!verifyCheckoutSignature(data))
      throw new PaymentError("SIGNATURE_INVALID", "We couldn't verify that payment.");

    const { data: payment } = await supabaseAdmin
      .from("payments")
      .select("id, user_id, plan_id, status")
      .eq("razorpay_order_id", data.orderId)
      .maybeSingle();

    if (!payment || payment.user_id !== context.userId)
      throw new PaymentError("NOT_FOUND", "That payment could not be found.");

    const result = await applyPaidPayment({
      orderId: data.orderId,
      paymentId: data.paymentId,
    });
    return result;
  });

export const cancelSubscription = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: subscription } = await supabaseAdmin
      .from("subscriptions")
      .select("id, status")
      .eq("user_id", context.userId)
      .in("status", ["ACTIVE", "PAST_DUE"])
      .order("created_at", { ascending: false })
      .maybeSingle();

    if (!subscription) throw new PaymentError("NO_SUBSCRIPTION", "You don't have an active plan.");

    await supabaseAdmin
      .from("subscriptions")
      .update({ status: "CANCELLED", cancelled_at: new Date().toISOString() })
      .eq("id", subscription.id);
    await supabaseAdmin.from("profiles").update({ plan_id: "free" }).eq("id", context.userId);
    return { cancelled: true };
  });
