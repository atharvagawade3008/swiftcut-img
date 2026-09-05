/**
 * Server-only payment settlement. Shared by the checkout verification server
 * function and the Razorpay webhook so both paths are idempotent and identical.
 */

export interface SettlementResult {
  status: "PAID" | "ALREADY_PAID" | "UNKNOWN_ORDER";
  planId?: string | undefined;
  creditsGranted?: number | undefined;
}

const PERIOD_DAYS = 30;

export async function applyPaidPayment(params: {
  orderId: string;
  paymentId: string;
}): Promise<SettlementResult> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: payment } = await supabaseAdmin
    .from("payments")
    .select("id, user_id, plan_id, amount, currency, status")
    .eq("razorpay_order_id", params.orderId)
    .maybeSingle();

  if (!payment) return { status: "UNKNOWN_ORDER" };
  if (payment.status === "PAID")
    return { status: "ALREADY_PAID", planId: payment.plan_id ?? undefined };

  const planId = payment.plan_id ?? "free";
  const { data: plan } = await supabaseAdmin
    .from("plans")
    .select("id, monthly_credits")
    .eq("id", planId)
    .maybeSingle();
  const credits = plan?.monthly_credits ?? 0;

  // Idempotency guard: only the transition out of a non-paid state grants credits.
  const { data: claimed } = await supabaseAdmin
    .from("payments")
    .update({
      status: "PAID",
      razorpay_payment_id: params.paymentId,
      credits_granted: credits,
    })
    .eq("id", payment.id)
    .neq("status", "PAID")
    .select("id")
    .maybeSingle();

  if (!claimed) return { status: "ALREADY_PAID", planId };

  const periodStart = new Date();
  const periodEnd = new Date(periodStart.getTime() + PERIOD_DAYS * 24 * 3600 * 1000);

  await supabaseAdmin
    .from("subscriptions")
    .update({ status: "CANCELLED", cancelled_at: periodStart.toISOString() })
    .eq("user_id", payment.user_id)
    .in("status", ["ACTIVE", "PAST_DUE"]);

  await supabaseAdmin.from("subscriptions").insert({
    user_id: payment.user_id,
    plan_id: planId,
    status: "ACTIVE",
    current_period_start: periodStart.toISOString(),
    current_period_end: periodEnd.toISOString(),
  });

  await supabaseAdmin.from("profiles").update({ plan_id: planId }).eq("id", payment.user_id);

  if (credits > 0) {
    await supabaseAdmin.rpc("grant_credits", {
      _user_id: payment.user_id,
      _amount: credits,
      _type: "SUBSCRIPTION",
      _reference: payment.id,
      _note: `SnapCut ${planId} plan credits`,
    });
  }

  return { status: "PAID", planId, creditsGranted: credits };
}

export async function markPaymentFailed(orderId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin
    .from("payments")
    .update({ status: "FAILED" })
    .eq("razorpay_order_id", orderId)
    .neq("status", "PAID");
}
