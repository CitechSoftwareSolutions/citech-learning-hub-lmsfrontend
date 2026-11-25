"use client";

import React from "react";
import { BreakdownItem } from "../../types/payment.types";

interface BreakdownBarsProps {
  items: BreakdownItem[];
  formatMoney: (amount: number) => string;
  emptyText: string;
}

/**
 * Horizontal bars for nominal categories (courses, payment methods).
 * One series, one hue: bar length carries the value, so color is not reused
 * to re-encode it. The value sits at the row, so nothing depends on hover.
 */
export function BreakdownBars({ items, formatMoney, emptyText }: BreakdownBarsProps) {
  const total = items.reduce((sum, item) => sum + item.amount, 0);
  const max = items.reduce((m, item) => Math.max(m, item.amount), 0);

  if (items.length === 0 || total <= 0) {
    return <p className="text-xs text-slate-500 dark:text-slate-400 py-8 text-center">{emptyText}</p>;
  }

  return (
    <ul className="space-y-3.5">
      {items.map((item) => {
        const share = (item.amount / total) * 100;
        const width = max > 0 ? Math.max((item.amount / max) * 100, 2) : 0;
        return (
          <li
            key={item.key}
            tabIndex={0}
            title={`${item.label}: ${formatMoney(item.amount)} from ${item.count} payment${
              item.count === 1 ? "" : "s"
            } (${share.toFixed(1)}%)`}
            className="rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
          >
            <div className="flex items-baseline justify-between gap-3 text-xs">
              <span className="min-w-0 truncate font-medium text-slate-700 dark:text-slate-300">{item.label}</span>
              <span className="shrink-0 tabular-nums font-semibold text-slate-900 dark:text-white">
                {formatMoney(item.amount)}
                <span className="ml-1.5 font-normal text-slate-500 dark:text-slate-400">{share.toFixed(0)}%</span>
              </span>
            </div>
            <div
              className="mt-1.5 h-2 rounded-r-sm overflow-hidden"
              style={{ background: "var(--primary-soft-bg)" }}
            >
              <div
                className="h-full rounded-r-sm transition-[width] duration-300"
                style={{ width: `${width}%`, background: "var(--primary)" }}
              />
            </div>
            <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {item.count} payment{item.count === 1 ? "" : "s"}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
