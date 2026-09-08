import { redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

/**
 * Call this inside a route's `beforeLoad` to protect it.
 * Redirects to /login if there is no active session.
 */
export async function requireAuth() {
  const { data } = await supabase.auth.getSession();
  if (!data.session) {
    throw redirect({ to: "/login" });
  }
}

/**
 * Redirect authenticated users away from guest-only pages (e.g. /login).
 */
export async function redirectIfAuth(destination = "/dashboard") {
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    throw redirect({ to: destination as "/" });
  }
}
