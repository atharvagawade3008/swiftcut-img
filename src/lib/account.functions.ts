import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ fullName: z.string().trim().max(120) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ full_name: data.fullName || null })
      .eq("id", context.userId);
    if (error) throw new Error("We couldn't save your details. Please try again.");
    return { saved: true };
  });

/** Deletes stored results and job history for the signed-in user. */
export const clearMyHistory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: jobs } = await supabaseAdmin
      .from("processing_jobs")
      .select("id, output_asset_id")
      .eq("user_id", context.userId);

    const paths = (jobs ?? [])
      .map((job) => job.output_asset_id)
      .filter((path): path is string => Boolean(path));
    if (paths.length > 0) {
      await supabaseAdmin.storage.from("snapcut-results").remove(paths);
    }
    await supabaseAdmin.from("processing_jobs").delete().eq("user_id", context.userId);
    return { cleared: (jobs ?? []).length };
  });

const ContactInput = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  subject: z.string().trim().min(3).max(160),
  message: z.string().trim().min(10).max(4000),
});

export const submitContactMessage = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => ContactInput.parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("contact_messages").insert({
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
    });
    if (error) {
      console.error("[snapcut] contact insert failed", error.message);
      throw new Error("We couldn't send your message. Please try again.");
    }
    return { sent: true };
  });
