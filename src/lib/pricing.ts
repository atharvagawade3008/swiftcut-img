/**
 * Centralised pricing configuration.
 * Prices are authoritative in the database (`plans` table); this file only
 * describes presentation copy and fallbacks so no price is hardcoded in UI.
 */

export type PlanId = "free" | "pro" | "business";

export interface PlanCopy {
  id: PlanId;
  cta: string;
  highlight?: boolean;
  audience: string;
}

export const PLAN_COPY: Record<PlanId, PlanCopy> = {
  free: { id: "free", cta: "Start Free", audience: "Trying SnapCut AI out" },
  pro: { id: "pro", cta: "Upgrade to Pro", highlight: true, audience: "Creators and sellers" },
  business: { id: "business", cta: "Choose Business", audience: "Teams and high volume" },
};

export const CREDIT_COST_PER_IMAGE = 1;
export const RESULT_RETENTION_HOURS = 24;
export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"] as const;
export const ACCEPTED_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;

export function formatPrice(amountMinor: number, currency = "INR"): string {
  if (amountMinor === 0) return "Free";
  const value = amountMinor / 100;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `${currency} ${value}`;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
