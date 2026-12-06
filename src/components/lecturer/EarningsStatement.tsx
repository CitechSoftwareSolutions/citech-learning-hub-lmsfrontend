"use client";

import React, { useState } from "react";
import { Trash2 } from "lucide-react";
import {
  describeRate,
  formatAmount,
  formatMoney,
  periodFor,
  type Period,
  type PeriodKey,
  type Statement,
} from "@/services/lecturerPay.service";

const fieldClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

const dateLabel = (iso: string) => new Date(iso).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** This month / last month / this year / all time / custom dates */
export function PeriodPicker({ onChange }: { onChange: (p: Period) => void }) {
  const [key, setKey] = useState<PeriodKey>("this-month");
  const [custom, setCustom] = useState<Period>({});
  const options: [PeriodKey, string][] = [
    ["this-month", "This month"],
    ["last-month", "Last month"],
    ["this-year", "This year"],
    ["all", "All time"],
    ["custom", "Custom"],
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 text-sm dark:border-slate-800 dark:bg-slate-900">
        {options.map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setKey(k);
              if (k !== "custom") onChange(periodFor(k));
              else if (custom.from || custom.to) onChange(custom);
            }}
            className={`rounded-lg px-3 py-1.5 font-semibold transition-colors ${
              key === k ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {key === "custom" && (
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
          <input
            type="date"
            className={fieldClass}
            value={custom.from || ""}
            onChange={(e) => {
              const next = { ...custom, from: e.target.value || undefined };
              setCustom(next);
              onChange(next);
            }}
          />
          to
          <input
            type="date"
            className={fieldClass}
            value={custom.to || ""}
            onChange={(e) => {
              const next = { ...custom, to: e.target.value || undefined };
              setCustom(next);
              onChange(next);
            }}
          />
        </div>
      )}
    </div>
  );
}

export function StatCard({ label, value, tone = "slate", hint }: { label: string; value: string; tone?: "slate" | "brand" | "emerald" | "amber"; hint?: string }) {
  const tones = {
    slate: "text-slate-900 dark:text-white",
    brand: "text-brand-700 dark:text-brand-300",
    emerald: "text-emerald-700 dark:text-emerald-400",
    amber: "text-amber-600 dark:text-amber-400",
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className={`mt-1 text-xl font-bold ${tones[tone]}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const REASON: Record<string, string> = {
  CHOSEN: "Assigned",
  STARTED: "Started the class",
  HOSTED: "Hosted the class",
  ONLY_LECTURER: "Batch lecturer",
};

interface AdminControls {
  lecturers: { instructorId: number; fullName: string }[];
  onReassign: (sessionId: number, instructorId: number | null) => void;
  onDeletePayout: (payoutId: number) => void;
}

/** Earnings for one lecturer: totals, classes taught (hourly), revenue share by batch, payouts */
export function StatementView({ statement: s, admin }: { statement: Statement; admin?: AdminControls }) {
  const hasHourly = s.hourly.length > 0;
  const hasShare = s.revenueShare.length > 0;
  const missing = s.missingRate.classes + s.missingRate.payments;
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Pay method" value={describeRate(s.currentRate)} tone={s.currentRate ? "brand" : "amber"} hint={s.hasFutureRate ? "A new rate starts later" : undefined} />
        <StatCard label="Earned in period" value={formatMoney(s.earned)} tone="emerald" hint={hasHourly ? `${s.hours} hours taught` : undefined} />
        <StatCard label="Paid in period" value={formatMoney(s.paidOut)} />
        <StatCard
          label="Balance to pay"
          value={formatMoney(s.balance)}
          tone={Object.values(s.balance).some((v) => v > 0) ? "amber" : "slate"}
          hint="All time: earned minus paid"
        />
      </div>

      {missing > 0 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
          {s.missingRate.classes > 0 && `${s.missingRate.classes} class${s.missingRate.classes === 1 ? "" : "es"}`}
          {s.missingRate.classes > 0 && s.missingRate.payments > 0 && " and "}
          {s.missingRate.payments > 0 && `${s.missingRate.payments} student payment${s.missingRate.payments === 1 ? "" : "s"}`} in this
          period happened before a pay rate was set, so {missing === 1 ? "it is" : "they are"} not counted.
          {admin && " Set a rate with no start date to include them."}
        </p>
      )}

      <section>
        <h2 className="mb-2 text-base font-semibold text-slate-900 dark:text-white">Classes taught (hourly pay)</h2>
        {!hasHourly ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No hourly-paid classes in this period.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-2">Held</th>
                  <th className="px-4 py-2">Class</th>
                  <th className="px-4 py-2 text-right">Hours</th>
                  <th className="px-4 py-2 text-right">Rate</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                  {admin && <th className="px-4 py-2">Paid to</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {s.hourly.map((c) => (
                  <tr key={c.sessionId}>
                    <td className="whitespace-nowrap px-4 py-2 text-slate-600 dark:text-slate-300">
                      {dateLabel(c.startAt)}
                      <span className="block text-xs text-slate-500">
                        {timeLabel(c.startAt)} – {timeLabel(c.endAt)}
                      </span>
                      <span className="block text-[11px] text-slate-400">
                        Scheduled {timeLabel(c.scheduledStartAt)} – {timeLabel(c.scheduledEndAt)}
                      </span>
                    </td>
                    <td className="min-w-[14rem] px-4 py-2">
                      <p className="font-medium text-slate-800 dark:text-slate-100">{c.title || `Session ${c.sessionNumber}`}</p>
                      <p className="text-xs text-slate-500">
                        {c.courseName} – {c.batchName} · {REASON[c.reason]}
                      </p>
                    </td>
                    <td className="px-4 py-2 text-right">{c.hours}</td>
                    <td className="whitespace-nowrap px-4 py-2 text-right">{formatAmount(c.hourlyRate, c.currencyCode)}</td>
                    <td className="whitespace-nowrap px-4 py-2 text-right font-semibold">{formatAmount(c.amount, c.currencyCode)}</td>
                    {admin && (
                      <td className="px-4 py-2">
                        <LecturerSelect value={s.instructorId} lecturers={admin.lecturers} onChange={(id) => admin.onReassign(c.sessionId, id)} />
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold text-slate-900 dark:text-white">Revenue share by batch</h2>
        {!hasShare ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No revenue-share earnings in this period.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[560px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60">
                <tr>
                  <th className="px-4 py-2">Batch</th>
                  <th className="px-4 py-2 text-right">Student payments</th>
                  <th className="px-4 py-2 text-right">Collected</th>
                  <th className="px-4 py-2 text-right">Share</th>
                  <th className="px-4 py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {s.revenueShare.map((b) => (
                  <tr key={b.batchId}>
                    <td className="px-4 py-2">
                      <p className="font-medium text-slate-800 dark:text-slate-100">{b.batchName}</p>
                      <p className="text-xs text-slate-500">{b.courseName}</p>
                    </td>
                    <td className="px-4 py-2 text-right">{b.payments}</td>
                    <td className="whitespace-nowrap px-4 py-2 text-right">{formatAmount(b.collected, b.currencyCode)}</td>
                    <td className="px-4 py-2 text-right">{b.percents.map((p) => `${p}%`).join(", ")}</td>
                    <td className="whitespace-nowrap px-4 py-2 text-right font-semibold">{formatAmount(b.amount, b.currencyCode)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-2 text-base font-semibold text-slate-900 dark:text-white">Payments received</h2>
        {s.payouts.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
            No payments recorded yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {s.payouts.map((p) => (
              <li key={p.payoutId} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                <span className="w-28 text-slate-600 dark:text-slate-300">{dateLabel(p.paidOn)}</span>
                <span className="font-semibold text-slate-900 dark:text-white">{formatAmount(p.amount, p.currencyCode)}</span>
                <span className="min-w-0 flex-1 truncate text-slate-500">
                  {[p.method, p.reference, p.note].filter(Boolean).join(" · ")}
                </span>
                {admin && (
                  <button
                    type="button"
                    aria-label="Delete payment"
                    onClick={() => admin.onDeletePayout(p.payoutId)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function LecturerSelect({
  value,
  lecturers,
  onChange,
  placeholder = "Automatic",
}: {
  value: number | null;
  lecturers: { instructorId: number; fullName: string }[];
  onChange: (id: number | null) => void;
  placeholder?: string;
}) {
  return (
    <select
      className={`${fieldClass} max-w-[12rem]`}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
    >
      <option value="">{placeholder}</option>
      {lecturers.map((l) => (
        <option key={l.instructorId} value={l.instructorId}>
          {l.fullName}
        </option>
      ))}
    </select>
  );
}
