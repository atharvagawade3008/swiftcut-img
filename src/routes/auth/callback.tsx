import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth/callback")({
  head: () => ({
    meta: [{ title: "Signing in — SnapCut AI" }],
  }),
  component: AuthCallbackPage,
});

/**
 * Handles the redirect from Supabase OAuth (Google) and email confirmation.
 * supabase-js exchanges the PKCE `code` automatically; this page waits for
 * the session and then sends the user to the dashboard.
 */
function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error_description") || params.get("error");
    if (error) {
      toast.error(error);
      navigate({ to: "/login", replace: true });
      return;
    }

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      navigate({ to: ok ? "/dashboard" : "/login", replace: true });
    };

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) finish(true);
    });

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) finish(true);
    });

    const timer = setTimeout(() => {
      supabase.auth
        .getSession()
        .then(({ data }) => finish(Boolean(data.session)))
        .catch(() => finish(false));
    }, 8000);

    return () => {
      clearTimeout(timer);
      sub.subscription.unsubscribe();
    };
  }, [navigate]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        Signing you in...
      </div>
    </div>
  );
}
