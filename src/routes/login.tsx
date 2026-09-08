import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Scissors, Mail, Lock, Eye, EyeOff, Chrome, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { redirectIfAuth } from "@/lib/auth-guard";
import { Logo } from "@/components/Logo";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In — SnapCut AI" },
      { name: "description", content: "Sign in or create an account to access SnapCut AI background removal." },
    ],
  }),
  beforeLoad: redirectIfAuth,
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const { signIn, signUp, signInWithGoogle } = useAuth();

  // Sign-in state
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [signInShowPw, setSignInShowPw] = useState(false);
  const [signInLoading, setSignInLoading] = useState(false);

  // Sign-up state
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpConfirm, setSignUpConfirm] = useState("");
  const [signUpShowPw, setSignUpShowPw] = useState(false);
  const [signUpLoading, setSignUpLoading] = useState(false);

  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signInEmail || !signInPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    setSignInLoading(true);
    const { error } = await signIn(signInEmail, signInPassword);
    setSignInLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Welcome back!");
      navigate({ to: "/dashboard" });
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signUpEmail || !signUpPassword || !signUpConfirm) {
      toast.error("Please fill in all fields");
      return;
    }
    if (signUpPassword !== signUpConfirm) {
      toast.error("Passwords do not match");
      return;
    }
    if (signUpPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setSignUpLoading(true);
    const { error } = await signUp(signUpEmail, signUpPassword);
    setSignUpLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Account created! Welcome aboard.");
      navigate({ to: "/dashboard" });
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
    const { error } = await signInWithGoogle();
    if (error) {
      setGoogleLoading(false);
      toast.error(error.message);
    }
    // On success, browser redirects to /dashboard via OAuth callback — no manual nav needed
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-stretch">
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-gradient-brand flex-col items-center justify-center p-16">
        {/* Noise / glow overlays */}
        <div className="absolute inset-0 bg-veil opacity-60" />
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-80 h-80 rounded-full bg-white/10 blur-3xl" />

        <div className="relative z-10 text-center text-white max-w-sm space-y-8">
          {/* Logo */}
          <div className="flex items-center justify-center mb-10">
            <Logo size="lg" className="[&_span]:text-white [&_span_span]:text-white/70" />
          </div>

          <h2 className="text-3xl font-bold leading-tight">
            Remove backgrounds in one click
          </h2>
          <p className="text-white/75 text-lg leading-relaxed">
            Professional-quality AI cutouts. No Photoshop. No fuss. Just upload and go.
          </p>

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-3 pt-4">
            {["⚡ Instant results", "🔒 Private & secure", "✨ HD quality", "♾ Unlimited exports"].map((f) => (
              <span
                key={f}
                className="px-4 py-1.5 rounded-full bg-white/15 backdrop-blur-sm text-sm font-medium text-white border border-white/20"
              >
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right auth panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-background">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile logo */}
          <div className="lg:hidden flex items-center justify-center mb-2">
            <Logo size="md" />
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Welcome</h1>
            <p className="text-muted-foreground text-sm">Sign in to your account or create a new one</p>
          </div>

          {/* Google OAuth */}
          <Button
            id="google-signin-btn"
            variant="outline"
            className="w-full h-11 gap-3 border-border/80 hover:bg-secondary/60 transition-all"
            onClick={handleGoogle}
            disabled={googleLoading}
          >
            {googleLoading ? (
              <span className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            ) : (
              <Chrome className="h-4 w-4 text-foreground" />
            )}
            Continue with Google
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/60" />
            </div>
            <div className="relative flex justify-center text-xs text-muted-foreground">
              <span className="bg-background px-3">or continue with email</span>
            </div>
          </div>

          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 h-11 bg-secondary/60 p-1 rounded-xl">
              <TabsTrigger
                value="signin"
                id="signin-tab"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-soft transition-all"
              >
                Sign In
              </TabsTrigger>
              <TabsTrigger
                value="signup"
                id="signup-tab"
                className="rounded-lg text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-soft transition-all"
              >
                Sign Up
              </TabsTrigger>
            </TabsList>

            {/* ── SIGN IN ── */}
            <TabsContent value="signin">
              <form id="signin-form" onSubmit={handleSignIn} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signin-email" className="text-sm font-medium">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signin-email"
                      type="email"
                      placeholder="you@example.com"
                      value={signInEmail}
                      onChange={(e) => setSignInEmail(e.target.value)}
                      className="pl-10 h-11"
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signin-password" className="text-sm font-medium">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signin-password"
                      type={signInShowPw ? "text" : "password"}
                      placeholder="••••••••"
                      value={signInPassword}
                      onChange={(e) => setSignInPassword(e.target.value)}
                      className="pl-10 pr-10 h-11"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setSignInShowPw(!signInShowPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={signInShowPw ? "Hide password" : "Show password"}
                    >
                      {signInShowPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <Button
                  id="signin-submit-btn"
                  type="submit"
                  className="w-full h-11 bg-gradient-brand hover:opacity-90 shadow-glow text-sm font-semibold gap-2 group"
                  disabled={signInLoading}
                >
                  {signInLoading ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      Sign In
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </Button>
              </form>
            </TabsContent>

            {/* ── SIGN UP ── */}
            <TabsContent value="signup">
              <form id="signup-form" onSubmit={handleSignUp} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="signup-email" className="text-sm font-medium">Email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={signUpEmail}
                      onChange={(e) => setSignUpEmail(e.target.value)}
                      className="pl-10 h-11"
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-password" className="text-sm font-medium">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-password"
                      type={signUpShowPw ? "text" : "password"}
                      placeholder="Min. 8 characters"
                      value={signUpPassword}
                      onChange={(e) => setSignUpPassword(e.target.value)}
                      className="pl-10 pr-10 h-11"
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setSignUpShowPw(!signUpShowPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      aria-label={signUpShowPw ? "Hide password" : "Show password"}
                    >
                      {signUpShowPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-confirm" className="text-sm font-medium">Confirm Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="signup-confirm"
                      type={signUpShowPw ? "text" : "password"}
                      placeholder="Repeat your password"
                      value={signUpConfirm}
                      onChange={(e) => setSignUpConfirm(e.target.value)}
                      className="pl-10 h-11"
                      autoComplete="new-password"
                      required
                    />
                  </div>
                </div>

                <Button
                  id="signup-submit-btn"
                  type="submit"
                  className="w-full h-11 bg-gradient-brand hover:opacity-90 shadow-glow text-sm font-semibold gap-2 group"
                  disabled={signUpLoading}
                >
                  {signUpLoading ? (
                    <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      Create Account
                    </>
                  )}
                </Button>

                <p className="text-xs text-muted-foreground text-center leading-relaxed">
                  By signing up you agree to our{" "}
                  <a href="#" className="underline underline-offset-2 hover:text-foreground transition-colors">
                    Terms of Service
                  </a>{" "}
                  and{" "}
                  <a href="#" className="underline underline-offset-2 hover:text-foreground transition-colors">
                    Privacy Policy
                  </a>
                  .
                </p>
              </form>
            </TabsContent>
          </Tabs>

          <p className="text-center text-xs text-muted-foreground">
            <Link to="/" className="underline underline-offset-2 hover:text-foreground transition-colors">
              ← Back to home
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
