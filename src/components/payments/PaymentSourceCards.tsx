"use client";

import React, { useMemo } from "react";
import { PaymentRecord, PaymentSource, PaymentSourceFilter } from "../../types/payment.types";
import { formatMoney } from "../../utils/paymentAnalytics";
import { SOURCE_STYLES, sourceOf } from "./PaymentSourceBadge";

interface PaymentSourceCardsProps {
  /** Every payment in the chosen period, before the category filter is applied */
  payments: PaymentRecord[];
  sourceFilter: PaymentSourceFilter;
  onSelect: (source: PaymentSourceFilter) => void;
  symbol: string;
  isLoading: boolean;
  /** Explains why no workshop / mock exam money is listed, when a course or batch filter is on */
  eventsHiddenNote?: string | null;
}

const ORDER: PaymentSource[] = ["COURSE", "WORKSHOP", "MOCK_EXAM"];

const RING: Record<PaymentSource, string> = {
  COURSE: "ring-blue-500/60",
  WORKSHOP: "ring-violet-500/60",
  MOCK_EXAM: "ring-amber-500/60",
};

/**
 * The period's money split by what it was for: courses, workshops, mock exams.
 * Clicking a card filters the rest of the page to that category.
 */
export function PaymentSourceCards({
  payments,
  sourceFilter,
  onSelect,
  symbol,
  isLoading,
  eventsHiddenNote,
}: PaymentSourceCardsProps) {
  const totals = useMemo(() => {
    const map: Record<PaymentSource, { amount: number; count: number }> = {
      COURSE: { amount: 0, count: 0 },
      WORKSHOP: { amount: 0, count: 0 },
      MOCK_EXAM: { amount: 0, count: 0 },
    };
    for (const p of payments) {
      if (p.status !== "SUCCESS") continue;
      const entry = map[sourceOf(p)];
      entry.amount += p.amount;
      entry.count += 1;
    }
    return map;
  }, [payments]);

  const all = ORDER.reduce(
    (sum, source) => ({ amount: sum.amount + totals[source].amount, count: sum.count + totals[source].count }),
    { amount: 0, count: 0 }
  );

  return (
    <section aria-label="Payments by category" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Payments by category</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All money collected in this period, split by what it was for. Select a card to filter the page.
          </p>
        </div>
        {sourceFilter !== "ALL" && (
          <button
            type="button"
            onClick={() => onSelect("ALL")}
            className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white underline underline-offset-2 cursor-pointer"
          >
            Show all categories ({formatMoney(all.amount, symbol)})
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {ORDER.map((source) => {
          const style = SOURCE_STYLES[source];
          const selected = sourceFilter === source;
          return (
            <button
              key={source}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(selected ? "ALL" : source)}
              className={`relative overflow-hidden rounded-2xl border text-left p-4 transition-all cursor-pointer ${
                selected
                  ? `border-transparent ring-2 ${RING[source]} ${style.tint} shadow-sm`
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm"
              }`}
            >
              <span className={`absolute inset-x-0 top-0 h-1 ${style.bar}`} aria-hidden="true" />
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${style.dot}`} aria-hidden="true" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  {style.label}
                </span>
              </div>
              <div className="mt-2 text-xl font-black text-slate-900 dark:text-white tabular-nums">
                {isLoading ? "…" : formatMoney(totals[source].amount, symbol)}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isLoading
                  ? " "
                  : `${totals[source].count.toLocaleString("en-US")} payment${totals[source].count === 1 ? "" : "s"}`}
              </div>
            </button>
          );
        })}
      </div>

      {eventsHiddenNote && (
        <p className="text-[11px] text-amber-700 dark:text-amber-400">{eventsHiddenNote}</p>
      )}
    </section>
  );
}
