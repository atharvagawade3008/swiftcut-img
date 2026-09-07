import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth, optionalSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { sniffImageFormat } from "./image-validation";
import { CREDIT_COST_PER_IMAGE, MAX_FILE_SIZE_BYTES, RESULT_RETENTION_HOURS } from "./pricing";

const RESULT_BUCKET = "snapcut-results";

const StartInput = z.object({
  filename: z.string().min(1).max(255),
  size: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  width: z.number().int().positive().max(20000).optional(),
  height: z.number().int().positive().max(20000).optional(),
  imageDataUrl: z
    .string()
    .startsWith("data:image/")
    .max(20 * 1024 * 1024),
});

export class ProcessingError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function decodeDataUrl(dataUrl: string): Uint8Array {
  const commaIndex = dataUrl.indexOf(",");
  if (commaIndex < 0) throw new ProcessingError("INVALID_IMAGE", "This file isn't a valid image.");
  const base64 = dataUrl.slice(commaIndex + 1);
  return new Uint8Array(Buffer.from(base64, "base64"));
}

/**
 * Runs the real background removal:
 * validate -> check credits (if authenticated) -> AI mask -> record job (if authenticated).
 */
export const startBackgroundRemoval = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: unknown) => StartInput.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { generateForegroundMask, AiProcessingError } = await import("./background-removal.server");

    // --- server-side validation (never trust the browser) ---
    const bytes = decodeDataUrl(data.imageDataUrl);
    if (bytes.byteLength === 0)
      throw new ProcessingError("EMPTY_FILE", "This file is empty. Please choose another image.");
    if (bytes.byteLength > MAX_FILE_SIZE_BYTES)
      throw new ProcessingError(
        "FILE_TOO_LARGE",
        "This image is larger than the 10 MB limit. Please choose a smaller image.",
      );
    const format = sniffImageFormat(bytes);
    if (!format)
      throw new ProcessingError(
        "UNSUPPORTED_FORMAT",
        "Please upload a JPG, PNG, or WEBP image.",
      );

    // Guest mode (unauthenticated user)
    if (!userId) {
      try {
        const maskDataUrl = await generateForegroundMask(data.imageDataUrl, bytes, format, data.filename);
        return {
          jobId: crypto.randomUUID(),
          maskDataUrl,
          creditsRemaining: undefined,
        };
      } catch (error) {
        if (error instanceof ProcessingError) throw error;
        if (error instanceof AiProcessingError) throw new ProcessingError(error.code, error.message);
        console.error("[snapcut] unexpected processing failure (guest)", error);
        throw new ProcessingError(
          "PROCESSING_FAILED",
          "We couldn't remove the background from this image. Please try again.",
        );
      }
    }

    // Authenticated user path
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // --- plan + credit check before spending AI capacity ---
    const { data: balance } = await supabaseAdmin
      .from("credit_balances")
      .select("balance, period_reset_at")
      .eq("user_id", userId)
      .maybeSingle();

    const periodExpired = balance?.period_reset_at
      ? new Date(balance.period_reset_at).getTime() <= Date.now()
      : false;
    if (!periodExpired && (balance?.balance ?? 0) < CREDIT_COST_PER_IMAGE) {
      throw new ProcessingError(
        "INSUFFICIENT_CREDITS",
        "You've used all your available credits. Upgrade your plan or purchase additional credits to continue.",
      );
    }

    const { data: job, error: jobError } = await supabaseAdmin
      .from("processing_jobs")
      .insert({
        user_id: userId,
        original_filename: data.filename.slice(0, 255),
        original_format: format,
        file_size: bytes.byteLength,
        width: data.width ?? null,
        height: data.height ?? null,
        status: "PROCESSING",
        processing_started_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (jobError || !job) {
      console.error("[snapcut] job insert failed", jobError?.message);
      throw new ProcessingError("JOB_CREATE_FAILED", "We couldn't start processing. Please try again.");
    }

    try {
      const maskDataUrl = await generateForegroundMask(data.imageDataUrl, bytes, format, data.filename);

      const { data: newBalance, error: creditError } = await supabaseAdmin.rpc("consume_credits", {
        _user_id: userId,
        _amount: CREDIT_COST_PER_IMAGE,
        _reference: job.id,
      });

      if (creditError || newBalance === null) {
        await supabaseAdmin
          .from("processing_jobs")
          .update({ status: "FAILED", error_code: "INSUFFICIENT_CREDITS" })
          .eq("id", job.id);
        throw new ProcessingError(
          "INSUFFICIENT_CREDITS",
          "You've used all your available credits. Upgrade your plan or purchase additional credits to continue.",
        );
      }

      return {
        jobId: job.id as string,
        maskDataUrl,
        creditsRemaining: newBalance as number,
      };
    } catch (error) {
      const code =
        error instanceof AiProcessingError
          ? error.code
          : error instanceof ProcessingError
            ? error.code
            : "PROCESSING_FAILED";
      if (code !== "INSUFFICIENT_CREDITS") {
        await supabaseAdmin
          .from("processing_jobs")
          .update({
            status: "FAILED",
            error_code: code,
            processing_completed_at: new Date().toISOString(),
          })
          .eq("id", job.id);
      }
      if (error instanceof ProcessingError) throw error;
      if (error instanceof AiProcessingError) throw new ProcessingError(error.code, error.message);
      console.error("[snapcut] unexpected processing failure", error);
      throw new ProcessingError(
        "PROCESSING_FAILED",
        "We couldn't remove the background from this image. Your credit was not charged. Please try again.",
      );
    }
  });

const FinalizeInput = z.object({
  jobId: z.string().uuid(),
  resultDataUrl: z.string().startsWith("data:image/png;base64,").max(30 * 1024 * 1024),
});

/** Stores the finished transparent PNG as a temporary asset and completes the job. */
export const finalizeBackgroundRemoval = createServerFn({ method: "POST" })
  .middleware([optionalSupabaseAuth])
  .inputValidator((input: unknown) => FinalizeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (!userId) {
      return { stored: false, expiresAt: null as string | null };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: job } = await supabaseAdmin
      .from("processing_jobs")
      .select("id, user_id, status")
      .eq("id", data.jobId)
      .maybeSingle();
    if (!job || job.user_id !== userId)
      throw new ProcessingError("NOT_FOUND", "That job could not be found.");

    const bytes = decodeDataUrl(data.resultDataUrl);
    const path = `${userId}/${data.jobId}.png`;
    const expiresAt = new Date(Date.now() + RESULT_RETENTION_HOURS * 3600 * 1000);

    const { error: uploadError } = await supabaseAdmin.storage
      .from(RESULT_BUCKET)
      .upload(path, bytes, { contentType: "image/png", upsert: true });

    if (uploadError) {
      console.error("[snapcut] result upload failed", uploadError.message);
      await supabaseAdmin
        .from("processing_jobs")
        .update({ status: "COMPLETED", error_code: "STORAGE_FAILED" })
        .eq("id", data.jobId);
      return { stored: false, expiresAt: null as string | null };
    }

    await supabaseAdmin
      .from("processing_jobs")
      .update({
        status: "COMPLETED",
        output_asset_id: path,
        credits_charged: CREDIT_COST_PER_IMAGE,
        processing_completed_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
      })
      .eq("id", data.jobId);

    return { stored: true, expiresAt: expiresAt.toISOString() };
  });

/** Signed, short-lived download link for a stored result the caller owns. */
export const getResultDownloadUrl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ jobId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: job } = await supabaseAdmin
      .from("processing_jobs")
      .select("id, user_id, output_asset_id, expires_at, status")
      .eq("id", data.jobId)
      .maybeSingle();

    if (!job || job.user_id !== context.userId)
      throw new ProcessingError("NOT_FOUND", "That result could not be found.");
    const expired = job.expires_at ? new Date(job.expires_at).getTime() <= Date.now() : true;
    if (!job.output_asset_id || expired) {
      if (job.status === "COMPLETED") {
        await supabaseAdmin.from("processing_jobs").update({ status: "EXPIRED" }).eq("id", job.id);
      }
      throw new ProcessingError(
        "RESULT_EXPIRED",
        "This result has expired. SnapCut AI keeps processed images for 24 hours only.",
      );
    }

    const { data: signed, error } = await supabaseAdmin.storage
      .from(RESULT_BUCKET)
      .createSignedUrl(job.output_asset_id, 60 * 10);
    if (error || !signed)
      throw new ProcessingError("DOWNLOAD_FAILED", "We couldn't prepare that download. Please try again.");
    return { url: signed.signedUrl };
  });

export interface JobSummary {
  id: string;
  original_filename: string;
  original_format: string;
  file_size: number;
  status: string;
  error_code: string | null;
  created_at: string;
  expires_at: string | null;
  hasResult: boolean;
}

function toSummary(row: {
  id: string;
  original_filename: string;
  original_format: string;
  file_size: number;
  status: string;
  error_code: string | null;
  created_at: string;
  expires_at: string | null;
  output_asset_id: string | null;
}): JobSummary {
  const expired = row.expires_at ? new Date(row.expires_at).getTime() <= Date.now() : true;
  const status = row.status === "COMPLETED" && expired ? "EXPIRED" : row.status;
  return {
    id: row.id,
    original_filename: row.original_filename,
    original_format: row.original_format,
    file_size: row.file_size,
    status,
    error_code: row.error_code,
    created_at: row.created_at,
    expires_at: row.expires_at,
    hasResult: Boolean(row.output_asset_id) && !expired,
  };
}

const PAGE_SIZE = 10;

export const listProcessingJobs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ page: z.number().int().min(1).max(500).default(1) }).parse(input ?? {}),
  )
  .handler(async ({ data, context }) => {
    const from = (data.page - 1) * PAGE_SIZE;
    const { data: rows, count } = await context.supabase
      .from("processing_jobs")
      .select(
        "id, original_filename, original_format, file_size, status, error_code, created_at, expires_at, output_asset_id",
        { count: "exact" },
      )
      .order("created_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    return {
      jobs: (rows ?? []).map(toSummary),
      total: count ?? 0,
      page: data.page,
      pageSize: PAGE_SIZE,
    };
  });

export const getAccountOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const [{ data: profile }, { data: balance }, { data: jobs }, { data: subscription }] =
      await Promise.all([
        context.supabase
          .from("profiles")
          .select("id, email, full_name, plan_id, created_at, plans(*)")
          .eq("id", context.userId)
          .maybeSingle(),
        context.supabase
          .from("credit_balances")
          .select("balance, period_used, lifetime_used, period_reset_at")
          .eq("user_id", context.userId)
          .maybeSingle(),
        context.supabase
          .from("processing_jobs")
          .select(
            "id, original_filename, original_format, file_size, status, error_code, created_at, expires_at, output_asset_id",
          )
          .order("created_at", { ascending: false })
          .limit(5),
        context.supabase
          .from("subscriptions")
          .select("id, plan_id, status, current_period_end, razorpay_subscription_id")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

    return {
      profile,
      balance,
      subscription,
      recentJobs: (jobs ?? []).map(toSummary),
    };
  });

export const listPlans = createServerFn({ method: "GET" }).handler(async () => {
  const { createClient } = await import("@supabase/supabase-js");
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data } = await client
    .from("plans")
    .select("id, name, description, price_amount, currency, billing_interval, monthly_credits, features, sort_order")
    .eq("is_active", true)
    .order("sort_order");
  return data ?? [];
});
