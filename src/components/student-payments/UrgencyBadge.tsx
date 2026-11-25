import React from "react";
import { AlertCircle, Calendar, CheckCircle2, Clock3 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { InstallmentUrgency, SOON_WITHIN_DAYS, URGENT_WITHIN_DAYS } from "../../utils/studentPayments";

/**
 * Installment colour coding.
 *
 * Semantic status colours use the green / red / yellow families on purpose:
 * the theme's accent switcher rewrites every brand-* class, which would turn
 * "paid = green" into the accent colour. Colour is never the only signal:
 * each state also has an icon and a text label.
 */
export interface UrgencyStyle {
  /** Row / card container */
  row: string;
  /** Left accent stripe */
  bar: string;
  /** Pill */
  badge: string;
  /** Emphasised text */
  text: string;
  icon: LucideIcon;
}

export const URGENCY_STYLES: Record<InstallmentUrgency, UrgencyStyle> = {
  paid: {
    row: "bg-green-50/70 dark:bg-green-950/40 border-green-200 dark:border-green-800",
    bar: "bg-green-500 dark:bg-green-400",
    badge: "bg-green-100 dark:bg-green-950/60 text-green-800 dark:text-green-300 border-green-200 dark:border-green-800",
    text: "text-green-700 dark:text-green-400",
    icon: CheckCircle2,
  },
  overdue: {
    row: "bg-red-50 dark:bg-rose-950/40 border-red-200 dark:border-rose-900",
    bar: "bg-red-600 dark:bg-rose-500",
    badge: "bg-red-100 dark:bg-rose-950/60 text-red-800 dark:text-rose-300 border-red-200 dark:border-rose-900",
    text: "text-red-700 dark:text-rose-400",
    icon: AlertCircle,
  },
  urgent: {
    row: "bg-red-50 dark:bg-rose-950/40 border-red-200 dark:border-rose-900",
    bar: "bg-red-500 dark:bg-rose-500",
    badge: "bg-red-100 dark:bg-rose-950/60 text-red-800 dark:text-rose-300 border-red-200 dark:border-rose-900",
    text: "text-red-700 dark:text-rose-400",
    icon: AlertCircle,
  },
  soon: {
    row: "bg-yellow-50 dark:bg-amber-950/40 border-yellow-300 dark:border-amber-800",
    bar: "bg-yellow-400 dark:bg-amber-400",
    badge: "bg-yellow-100 dark:bg-amber-950/60 text-yellow-900 dark:text-amber-300 border-yellow-300 dark:border-amber-800",
    text: "text-yellow-800 dark:text-amber-400",
    icon: Clock3,
  },
  normal: {
    row: "bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700",
    bar: "bg-slate-300 dark:bg-slate-600",
    badge: "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700",
    text: "text-slate-600 dark:text-slate-400",
    icon: Calendar,
  },
};

export function UrgencyBadge({ urgency, label }: { urgency: InstallmentUrgency; label: string }) {
  const style = URGENCY_STYLES[urgency];
  const Icon = style.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap ${style.badge}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

const LEGEND: { urgency: InstallmentUrgency; label: string }[] = [
  { urgency: "urgent", label: `Due within ${URGENT_WITHIN_DAYS} days, or overdue` },
  { urgency: "soon", label: `Due within a week` },
  { urgency: "normal", label: `Due later than ${SOON_WITHIN_DAYS} days` },
  { urgency: "paid", label: "Paid" },
];

export function UrgencyLegend() {
  return (
    <ul aria-label="Installment colour key" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600 dark:text-slate-400">
      {LEGEND.map(({ urgency, label }) => (
        <li key={urgency} className="flex items-center gap-2">
          <span aria-hidden="true" className={`w-3 h-3 rounded-sm ${URGENCY_STYLES[urgency].bar}`} />
          {label}
        </li>
      ))}
    </ul>
  );
}
