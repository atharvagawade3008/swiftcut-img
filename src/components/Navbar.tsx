import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Scissors, Menu, X, LayoutDashboard, History, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/hooks/useAuth";

export function Navbar() {
  const { user, loading, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials =
    user?.email && typeof user.email === "string"
      ? user.email.split("@")[0]?.slice(0, 2).toUpperCase() ?? "SC"
      : "SC";

  const authNav = [
    { label: "Home", href: "/" },
    { label: "Dashboard", href: "/dashboard" },
    { label: "History", href: "/history" },
    { label: "Pricing", href: "/#pricing" },
  ];
  const guestNav = [
    { label: "How It Works", href: "/#how-it-works" },
    { label: "History", href: "/history" },
    { label: "Pricing", href: "/#pricing" },
  ];
  const navLinks = user ? authNav : guestNav;

  const renderNavLink = (l: { label: string; href: string }) => {
    if (l.href === "/") {
      return (
        <Link
          key={l.href}
          to="/"
          className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          {l.label}
        </Link>
      );
    }
    return (
      <a
        key={l.href}
        href={l.href}
        className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        {l.label}
      </a>
    );
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container-page flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-brand shadow-glow transition-transform group-hover:scale-105">
            <Scissors className="h-5 w-5 text-white" strokeWidth={2.4} />
          </div>
          <span className="text-lg font-semibold tracking-tight text-foreground">
            SnapCut<span className="text-gradient-brand">AI</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map(renderNavLink)}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {loading ? null : user ? (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full h-9 w-9 p-0">
                    <Avatar className="h-9 w-9">
                      <AvatarFallback className="bg-gradient-brand text-primary-foreground text-sm font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="flex items-center gap-2 p-2 border-b border-border/60 mb-1">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-gradient-brand text-primary-foreground text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col overflow-hidden">
                      <span className="text-sm font-medium truncate">{user.email ?? ""}</span>
                    </div>
                  </div>
                  <DropdownMenuItem asChild>
                    <a href="/dashboard" className="cursor-pointer">
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Dashboard
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="/history" className="cursor-pointer">
                      <History className="h-4 w-4 mr-2" />
                      History
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href="/settings" className="cursor-pointer">
                      <Settings className="h-4 w-4 mr-2" />
                      Settings
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={signOut} className="text-destructive cursor-pointer">
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Link to="/" search={{ start: true }}>
                <Button size="sm">Remove Background</Button>
              </Link>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <a href="/login">Login</a>
              </Button>
              <Link to="/" search={{ start: true }}>
                <Button size="sm">Remove Background</Button>
              </Link>
            </>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-border/60 bg-background">
          <div className="container-page py-4 flex flex-col gap-2">
            {navLinks.map((l) =>
              l.href === "/" ? (
                <Link
                  key={l.href}
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  {l.label}
                </Link>
              ) : (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
                >
                  {l.label}
                </a>
              ),
            )}
            <div className="flex flex-col gap-2 pt-3 border-t border-border/60 mt-2">
              {loading ? null : user ? (
                <>
                  <div className="flex items-center gap-3 px-3 py-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-gradient-brand text-primary-foreground text-xs font-semibold">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-sm font-medium truncate">{user.email ?? ""}</span>
                  </div>
                  <a href="/dashboard" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full">
                      <LayoutDashboard className="h-4 w-4 mr-2" />
                      Dashboard
                    </Button>
                  </a>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="justify-start text-destructive"
                    onClick={signOut}
                  >
                    Sign out
                  </Button>
                </>
              ) : (
                <a href="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="outline" size="sm" className="w-full">
                    Login
                  </Button>
                </a>
              )}
              <Link to="/" search={{ start: true }} onClick={() => setMobileOpen(false)}>
                <Button size="sm" className="w-full">
                  Remove Background
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
