import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Wand2,
  History,
  ImageIcon,
  TrendingUp,
  Zap,
  Crown,
  LogOut,
  User,
  Sparkles,
  ArrowRight,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";
import { requireAuth } from "@/lib/auth-guard";
import { getHistory } from "@/lib/history-storage";
import { getAccountOverview } from "@/lib/processing.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — SnapCut AI" },
      { name: "description", content: "Manage your SnapCut AI account, view usage, and access your history." },
    ],
  }),
  beforeLoad: requireAuth,
  component: DashboardPage,
});

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  color = "primary",
}: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  color?: "primary" | "blue" | "accent" | "success";
}) {
  const colorMap = {
    primary: "bg-primary/10 text-primary",
    blue: "bg-brand-blue/10 text-brand-blue",
    accent: "bg-accent/10 text-accent",
    success: "bg-success/10 text-success",
  };
  return (
    <div className="rounded-2xl border border-border/60 bg-card shadow-soft p-6 flex flex-col gap-4 hover:shadow-lift transition-shadow">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colorMap[color]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-bold text-foreground tracking-tight">{value}</p>
        <p className="text-sm font-medium text-foreground mt-0.5">{label}</p>
        {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
      </div>
    </div>
  );
}

type AccountOverview = {
  profile: {
    email: string | null;
    full_name: string | null;
    plan_id: string | null;
    plans?: { name?: string | null } | null;
  } | null;
  balance: { balance: number } | null;
  recentJobs: Array<{ id: string; status: string }>;
};

function DashboardPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [overview, setOverview] = useState<AccountOverview | null>(null);

  useEffect(() => {
    let active = true;
    getAccountOverview()
      .then((data) => {
        if (active) setOverview(data as AccountOverview);
      })
      .catch((err) => {
        console.error("[snapcut] account overview failed", err);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const history = getHistory();
  const recentItems = history.slice(0, 4);
  const planName = overview?.profile?.plans?.name ?? "Free";
  const creditsRemaining = overview?.balance?.balance;

  const initials =
    user?.email && typeof user.email === "string"
      ? user.email.split("@")[0]?.slice(0, 2).toUpperCase() ?? "SC"
      : "SC";

  const username = user?.email?.split("@")[0] ?? "User";
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString("en-US", { month: "long", year: "numeric" })
    : "Recently";

  const handleSignOut = async () => {
    await signOut();
    toast.success("Signed out successfully");
    navigate({ to: "/" });
  };

  return (
    <div className="container-page py-10 md:py-14 max-w-6xl mx-auto space-y-10">

      {/* ── Header Banner ── */}
      <div className="relative overflow-hidden rounded-3xl border border-border/60 bg-card shadow-lift">
        <div className="absolute inset-0 bg-gradient-brand opacity-[0.07]" />
        <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="relative p-8 md:p-10 flex flex-col sm:flex-row sm:items-center gap-6 justify-between">
          <div className="flex items-center gap-5">
            <Avatar className="h-16 w-16 ring-4 ring-primary/20">
              <AvatarFallback className="bg-gradient-brand text-primary-foreground text-xl font-bold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-xs eyebrow mb-1">Welcome back</p>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground tracking-tight">
                {username}
              </h1>
              <p className="text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5" />
                {user?.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20">
              <Crown className="h-3.5 w-3.5" />
              {planName} Plan
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-secondary text-muted-foreground text-xs font-medium border border-border/60">
              <Clock className="h-3.5 w-3.5" />
              Member since {memberSince}
            </span>
            <Button
              id="dashboard-signout-btn"
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 gap-2"
              onClick={handleSignOut}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <section>
        <h2 className="text-lg font-semibold text-foreground mb-4">Usage Overview</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={ImageIcon}
            label="Images Processed"
            value={history.length}
            sub="Saved in your browser"
            color="primary"
          />
          <StatCard
            icon={TrendingUp}
            label="This Month"
            value={history.filter((h) => {
              const d = new Date(h.timestamp);
              const now = new Date();
              return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
            }).length}
            sub="Background removals"
            color="blue"
          />
          <StatCard
            icon={Zap}
            label="Credits Remaining"
            value={creditsRemaining ?? "—"}
            sub={overview ? "Synced with your account" : "Sign in to see your balance"}
            color="accent"
          />
          <StatCard
            icon={Sparkles}
            label="Plan"
            value={planName}
            sub="Upgrade for team features"
            color="success"
          />
        </div>
      </section>

      {/* ── Quick Actions ── */}
      <section>
        <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Link to="/" search={{ start: true }}>
            <div
              id="dashboard-remove-bg-card"
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-6 shadow-soft hover:shadow-lift transition-all cursor-pointer hover:border-primary/30"
            >
              <div className="absolute inset-0 bg-gradient-brand opacity-0 group-hover:opacity-[0.04] transition-opacity" />
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                  <Wand2 className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">Remove Background</h3>
                  <p className="text-sm text-muted-foreground mt-0.5">Upload a new image for AI processing</p>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
              </div>
            </div>
          </Link>

          <Link to="/history">
            <div
              id="dashboard-history-card"
              className="group relative overflow-hidden rounded-2xl border border-border/60 bg-card p-6 shadow-soft hover:shadow-lift transition-all cursor-pointer hover:border-brand-blue/30"
            >
              <div className="absolute inset-0 bg-brand-blue/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue group-hover:bg-brand-blue group-hover:text-white transition-all">
                  <History className="h-6 w-6" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-foreground">View History</h3>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {history.length > 0 ? `${history.length} image${history.length !== 1 ? "s" : ""} processed` : "No history yet"}
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground group-hover:text-brand-blue group-hover:translate-x-1 transition-all" />
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* ── Recent Activity ── */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
          {history.length > 0 && (
            <Link to="/history" className="text-sm text-primary hover:underline underline-offset-2 font-medium">
              View all →
            </Link>
          )}
        </div>

        {recentItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/80 bg-card p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary mx-auto mb-4">
              <ImageIcon className="h-7 w-7" />
            </div>
            <h3 className="font-semibold text-foreground">No images yet</h3>
            <p className="text-sm text-muted-foreground mt-1 mb-6 max-w-xs mx-auto">
              Process your first image to see your activity here.
            </p>
            <Link to="/" search={{ start: true }}>
              <Button size="sm" className="bg-gradient-brand shadow-glow gap-2">
                <Wand2 className="h-4 w-4" />
                Remove Your First Background
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentItems.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-border/60 bg-card overflow-hidden shadow-soft hover:shadow-lift transition-shadow group"
              >
                <div className="aspect-square bg-checkerboard relative overflow-hidden">
                  <img
                    src={item.resultDataUrl}
                    alt={item.filename}
                    className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="p-3">
                  <p className="text-xs font-medium text-foreground truncate">{item.filename}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {new Date(item.timestamp).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ── Upgrade Banner ── */}
      <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-card shadow-soft p-8 md:p-10">
        <div className="absolute inset-0 bg-gradient-brand opacity-[0.06]" />
        <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold border border-primary/20 mb-1">
              <Crown className="h-3 w-3" />
              Pro Plan
            </div>
            <h3 className="text-xl font-bold text-foreground">Unlock team features & priority processing</h3>
            <p className="text-sm text-muted-foreground max-w-md">
              Get API access, bulk processing, custom integrations, and priority support.
            </p>
          </div>
          <Button
            id="dashboard-upgrade-btn"
            size="lg"
            className="bg-gradient-brand hover:opacity-90 shadow-glow whitespace-nowrap gap-2 shrink-0"
          >
            <Crown className="h-4 w-4" />
            Upgrade to Pro
          </Button>
        </div>
      </section>
    </div>
  );
}
