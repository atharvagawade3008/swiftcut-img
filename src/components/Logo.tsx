import { Link } from "@tanstack/react-router";

export function Logo({
  size = "md",
  showText = true,
  className = "",
}: {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  className?: string;
}) {
  const iconSizes = {
    sm: "h-7 w-7 rounded-lg",
    md: "h-9 w-9 rounded-xl",
    lg: "h-12 w-12 rounded-2xl",
  };

  const textSizes = {
    sm: "text-base",
    md: "text-lg",
    lg: "text-2xl",
  };

  return (
    <Link to="/" className={`flex items-center gap-2.5 group cursor-pointer ${className}`}>
      <div
        className={`flex ${iconSizes[size]} items-center justify-center bg-gradient-brand shadow-glow transition-transform group-hover:scale-105 shrink-0`}
      >
        <svg
          className="h-3/5 w-3/5 text-white"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <line x1="8.12" y1="8.12" x2="12" y2="12" />
          <line x1="12" y1="12" x2="20" y2="4" />
          <line x1="8.12" y1="15.88" x2="20" y2="20" />
          <circle cx="12" cy="12" r="0.8" fill="currentColor" />
        </svg>
      </div>
      {showText && (
        <span className={`${textSizes[size]} font-bold tracking-tight text-foreground`}>
          SnapCut<span className="text-gradient-brand">AI</span>
        </span>
      )}
    </Link>
  );
}
