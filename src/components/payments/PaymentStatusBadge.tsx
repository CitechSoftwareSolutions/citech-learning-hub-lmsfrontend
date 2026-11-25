import React from "react";
import { PaymentStatus } from "../../types/payment.types";
import { STATUS_LABELS } from "../../utils/paymentAnalytics";

/**
 * Status pills use fixed green / amber / rose classes rather than the UI kit's
 * brand-based "success" badge: the theme's accent switcher rewrites every
 * brand-* class, which would recolour "Successful" to the accent colour.
 */
type Tone = "green" | "amber" | "rose";

const TONES: Record<Tone, { pill: string; dot: string }> = {
  green: { pill: "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-300 border-green-200/80 dark:border-green-900/50", dot: "bg-green-500" },
  amber: { pill: "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/50", dot: "bg-amber-500" },
  rose: { pill: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-900/50", dot: "bg-rose-500" },
};

export function StatusPill({
  tone,
  size = "md",
  children,
}: {
  tone: Tone;
  size?: "sm" | "md";
  children: React.ReactNode;
}) {
  const t = TONES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 border font-medium tracking-tight shrink-0 select-none ${
        size === "sm" ? "text-[11px] px-1.5 py-0.5 rounded" : "text-xs px-2 py-0.5 rounded-md"
      } ${t.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${t.dot}`} />
      {children}
    </span>
  );
}

export function PaymentStatusBadge({ status, size = "md" }: { status: PaymentStatus; size?: "sm" | "md" }) {
  const tone: Tone = status === "SUCCESS" ? "green" : status === "PENDING" ? "amber" : "rose";
  return (
    <StatusPill tone={tone} size={size}>
      {STATUS_LABELS[status] ?? status}
    </StatusPill>
  );
}
