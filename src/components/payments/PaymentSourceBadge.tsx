import React from "react";
import { PaymentRecord, PaymentSource } from "../../types/payment.types";

/**
 * Fixed colours per payment category so the three kinds of money stay
 * distinguishable in a mixed list. They are deliberately not brand-*: the
 * theme's accent switcher rewrites those, which would merge the categories.
 */
export const SOURCE_STYLES: Record<
  PaymentSource,
  { label: string; short: string; pill: string; dot: string; bar: string; tint: string }
> = {
  COURSE: {
    label: "Courses",
    short: "Course",
    pill: "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-900/50",
    dot: "bg-blue-500",
    bar: "bg-blue-500",
    tint: "bg-blue-50/40 dark:bg-blue-950/20",
  },
  WORKSHOP: {
    label: "Workshops",
    short: "Workshop",
    pill: "bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-900/50",
    dot: "bg-violet-500",
    bar: "bg-violet-500",
    tint: "bg-violet-50/40 dark:bg-violet-950/20",
  },
  MOCK_EXAM: {
    label: "Mock exams",
    short: "Mock exam",
    pill: "bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200/80 dark:border-amber-900/50",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    tint: "bg-amber-50/40 dark:bg-amber-950/20",
  },
};

/** The category of a payment row; older course rows have no `source` field */
export function sourceOf(payment: PaymentRecord): PaymentSource {
  return payment.source ?? "COURSE";
}

export function PaymentSourceBadge({ payment, size = "sm" }: { payment: PaymentRecord; size?: "sm" | "md" }) {
  const source = sourceOf(payment);
  const style = SOURCE_STYLES[source];
  return (
    <span
      className={`inline-flex items-center gap-1.5 border font-medium tracking-tight shrink-0 select-none ${
        size === "sm" ? "text-[10px] px-1.5 py-0.5 rounded" : "text-xs px-2 py-0.5 rounded-md"
      } ${style.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`} />
      {style.short}
    </span>
  );
}
