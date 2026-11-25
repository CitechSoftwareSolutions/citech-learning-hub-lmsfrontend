"use client";

import React, { useEffect, useState } from "react";
import { getEventRevenue, type EventRevenue } from "@/services/payment.service";

interface EventRevenueSectionProps {
  /** ISO bounds of the date range chosen on the page */
  startDate: string;
  endDate: string;
  /** Changes when the page is refreshed */
  reloadToken: number;
  formatMoney: (amount: number) => string;
}

const KIND_LABEL = { WORKSHOP: "Workshop", MOCK_EXAM: "Mock exam" } as const;

/** What workshops and mock exams earned in the chosen range: they are paid outside the course payments */
export function EventRevenueSection({ startDate, endDate, reloadToken, formatMoney }: EventRevenueSectionProps) {
  const key = `${startDate}|${endDate}|${reloadToken}`;
  const [state, setState] = useState<{ key: string; data: EventRevenue | null; error: string | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    getEventRevenue({ startDate, endDate }).then(
      (data) => !cancelled && setState({ key, data, error: null }),
      (err: unknown) =>
        !cancelled &&
        setState((prev) => ({
          key,
          data: prev?.data ?? null,
          error: err instanceof Error ? err.message : "Unable to load workshop and mock exam revenue.",
        }))
    );
    return () => {
      cancelled = true;
    };
  }, [key, startDate, endDate]);

  const data = state?.data ?? null;
  const loading = state?.key !== key;

  const tiles = data
    ? [
        { label: "Workshops", value: data.period.workshops },
        { label: "Mock exams", value: data.period.mockExams },
        { label: "Total", value: data.period.total, strong: true },
      ]
    : [];

  return (
    <section aria-label="Workshop and mock exam revenue" className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">Workshops & mock exams</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Paid bookings in the chosen period, broken down by event. Included in the totals above.
        </p>
      </div>

      {state?.error && (
        <div className="p-3 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-xs text-rose-700 dark:text-rose-300">
          {state.error}
        </div>
      )}

      <div className={`grid grid-cols-1 sm:grid-cols-3 gap-4 ${loading ? "opacity-60" : ""}`}>
        {(data ? tiles : [{ label: "Workshops" }, { label: "Mock exams" }, { label: "Total" }]).map((tile) => {
          const value = "value" in tile ? tile.value : null;
          const strong = "strong" in tile && tile.strong;
          return (
            <div
              key={tile.label}
              className={`rounded-2xl border p-4 ${
                strong
                  ? "border-brand-200 dark:border-brand-900 bg-brand-50/60 dark:bg-brand-950/30"
                  : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
              }`}
            >
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{tile.label}</span>
              <span className="block text-xl font-black text-slate-900 dark:text-white mt-1">
                {value ? formatMoney(value.amount) : "…"}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {value ? `${value.count} paid booking${value.count === 1 ? "" : "s"}` : " "}
              </span>
            </div>
          );
        })}
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-x-auto">
        <table className="w-full min-w-[480px] text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
              <th className="py-3 pl-4 pr-3">Event</th>
              <th className="py-3 px-3">Type</th>
              <th className="py-3 px-3 text-right">Bookings</th>
              <th className="py-3 pl-3 pr-4 text-right">Revenue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {data && data.events.length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-400">
                  No paid workshop or mock exam bookings in this period.
                </td>
              </tr>
            )}
            {data?.events.map((event) => (
              <tr key={`${event.kind}-${event.eventId}`}>
                <td className="py-3 pl-4 pr-3 font-semibold text-slate-900 dark:text-white">{event.title}</td>
                <td className="py-3 px-3 text-slate-600 dark:text-slate-300">{KIND_LABEL[event.kind]}</td>
                <td className="py-3 px-3 text-right text-slate-600 dark:text-slate-300">{event.bookings}</td>
                <td className="py-3 pl-3 pr-4 text-right font-bold text-brand-600 dark:text-brand-400">
                  {formatMoney(event.revenue)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
