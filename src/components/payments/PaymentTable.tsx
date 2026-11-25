"use client";

import React from "react";
import { PaymentRecord } from "../../types/payment.types";
import { formatMoney, normalizeMethod, paymentKey, paymentRefLabel } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { Button } from "../ui/Button";
import { CreditCardIcon, EyeIcon } from "../ui/Icons";
import { PaymentStatusBadge } from "./PaymentStatusBadge";
import { PaymentSourceBadge } from "./PaymentSourceBadge";

interface PaymentListProps {
  payments: PaymentRecord[];
  isLoading: boolean;
  isFiltering: boolean;
  symbol: string;
  onView: (payment: PaymentRecord) => void;
}

function EmptyState({ isFiltering }: { isFiltering: boolean }) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-12 text-center">
      <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center mb-4">
        <CreditCardIcon className="w-6 h-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
        {isFiltering ? "No payments match your filters" : "No payments in this period"}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
        {isFiltering
          ? "Try a different status, search term, course or payment method."
          : "Payments recorded in the selected date range will appear here. Try widening the range."}
      </p>
    </div>
  );
}

function LoadingRows() {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
      <div className="p-6 space-y-4">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="animate-pulse flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0"
          >
            <div className="w-1/4 space-y-2">
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4" />
              <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2" />
            </div>
            <div className="w-1/4 h-4 bg-slate-100 dark:bg-slate-800 rounded" />
            <div className="w-1/6 h-4 bg-slate-100 dark:bg-slate-800 rounded" />
            <div className="w-16 h-6 bg-slate-100 dark:bg-slate-800 rounded-full" />
            <div className="w-20 h-4 bg-slate-100 dark:bg-slate-800 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PaymentTable({ payments, isLoading, isFiltering, symbol, onView }: PaymentListProps) {
  const { formatDateTime } = useSystemDateFormat();

  // Below lg the card list renders its own loading / empty states
  if (isLoading) {
    return (
      <div className="hidden lg:block">
        <LoadingRows />
      </div>
    );
  }
  if (payments.length === 0) {
    return (
      <div className="hidden lg:block">
        <EmptyState isFiltering={isFiltering} />
      </div>
    );
  }

  return (
    <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Payment</th>
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4">Course &amp; batch</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Paid on</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-right">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
            {payments.map((p) => (
              <tr
                key={paymentKey(p)}
                onClick={() => onView(p)}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-200 break-all">
                      {paymentRefLabel(p)}
                    </span>
                    <PaymentSourceBadge payment={p} />
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono break-all">
                    {p.transactionRef}
                  </div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-slate-900 dark:text-white">{p.enrollment.studentName || "—"}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{p.enrollment.studentCode || "—"}</div>
                </td>
                <td className="py-3.5 px-4">
                  <div className="font-medium text-slate-800 dark:text-slate-200">{p.enrollment.courseName || "—"}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{p.enrollment.batchName || "—"}</div>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">{normalizeMethod(p.paymentMethod)}</td>
                <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">{formatDateTime(p.paidAt)}</td>
                <td className="py-3.5 px-4">
                  <PaymentStatusBadge status={p.status} size="sm" />
                </td>
                <td className="py-3.5 px-4 text-right whitespace-nowrap">
                  <div className="font-bold text-slate-900 dark:text-white tabular-nums">{formatMoney(p.amount, symbol)}</div>
                  {p.discountAmount ? (
                    <div className="text-[11px] text-violet-600 dark:text-violet-400 mt-0.5 tabular-nums">
                      Discount {formatMoney(p.discountAmount, symbol)}
                    </div>
                  ) : null}
                </td>
                <td className="py-3.5 px-4 text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      onView(p);
                    }}
                    aria-label={`View payment ${p.transactionRef}`}
                    className="px-2 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <EyeIcon className="w-4 h-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Card layout for screens below the lg breakpoint */
export function PaymentCardsMobile({ payments, isLoading, isFiltering, symbol, onView }: PaymentListProps) {
  const { formatDateTime } = useSystemDateFormat();

  if (isLoading) {
    return (
      <div className="lg:hidden space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 p-4 animate-pulse space-y-3">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-1/2" />
            <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-3/4" />
            <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/3" />
          </div>
        ))}
      </div>
    );
  }
  if (payments.length === 0) {
    return (
      <div className="lg:hidden">
        <EmptyState isFiltering={isFiltering} />
      </div>
    );
  }

  return (
    <div className="lg:hidden space-y-3">
      {payments.map((p) => (
        <button
          key={paymentKey(p)}
          type="button"
          onClick={() => onView(p)}
          className="w-full text-left bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 space-y-2.5 cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {p.enrollment.studentName || "—"}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">{p.enrollment.studentCode || "—"}</div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <PaymentStatusBadge status={p.status} size="sm" />
              <PaymentSourceBadge payment={p} />
            </div>
          </div>
          <div className="text-xs text-slate-600 dark:text-slate-400">
            {p.enrollment.courseName || "—"}
            {p.enrollment.batchName ? ` · ${p.enrollment.batchName}` : ""}
          </div>
          <div className="flex items-end justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="min-w-0">
              <div className="font-mono text-[11px] text-slate-700 dark:text-slate-300 break-all">{p.transactionRef}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {normalizeMethod(p.paymentMethod)} · {formatDateTime(p.paidAt)}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{formatMoney(p.amount, symbol)}</div>
              {p.discountAmount ? (
                <div className="text-[11px] text-violet-600 dark:text-violet-400 tabular-nums">
                  Discount {formatMoney(p.discountAmount, symbol)}
                </div>
              ) : null}
            </div>
          </div>
        </button>
      ))}
    </div>
  );
}
