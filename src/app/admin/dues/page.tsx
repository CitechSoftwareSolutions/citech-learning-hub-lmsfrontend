"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BellRing, CalendarClock, Mail, Search } from "lucide-react";
import { apiRequest } from "@/services/api";
import { Button } from "@/components/ui/Button";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";

type View = "overdue" | "upcoming" | "all";

interface DueRow {
  installmentId: number;
  installmentNo: number;
  amountDue: number;
  currencyCode: string;
  dueDate: string;
  overdue: boolean;
  daysOverdue: number;
  daysLeft: number;
  lastReminderAt: string | null;
  slipWaiting: boolean;
  student: { studentId: number; studentCode: string; fullName: string; email: string; phone: string | null };
  course: { courseId: number | null; courseName: string | null };
  batch: { batchId: number | null; batchName: string | null };
}

interface DuesResult {
  view: View;
  upcomingDays: number;
  items: DueRow[];
  summary: { overdue: { count: number; amount: number }; upcoming: { count: number; amount: number } };
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

const money = (n: number, c = "LKR") => `${c} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const dateText = (iso: string) => new Date(iso).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

/**
 * Students with payments to make: overdue installments (their LMS access is paused) and ones due
 * soon. Select any and send a reminder email (one per student, listing what they owe).
 */
export default function AdminDuesPage() {
  const [view, setView] = useState<View>("overdue");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<DuesResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [confirm, setConfirm] = useState<number[] | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setError(null);
    try {
      const qs = new URLSearchParams({ view, page: String(page), limit: "50", ...(query ? { search: query } : {}) });
      const res = await apiRequest<{ success: boolean; data: DuesResult }>(`/api/admin/dues?${qs}`);
      setData(res.data);
      setSelected(new Set());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load dues.");
    }
  }, [view, page, query]);
  useEffect(() => {
    load();
  }, [load]);

  const rows = data?.items ?? [];
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.installmentId));
  const students = useMemo(() => {
    const ids = new Set(rows.filter((r) => selected.has(r.installmentId)).map((r) => r.student.studentId));
    return ids.size;
  }, [rows, selected]);

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const send = async () => {
    if (!confirm) return;
    setSending(true);
    setError(null);
    try {
      const res = await apiRequest<{ success: boolean; data: { students: number; sent: number; failed: { fullName: string }[] } }>(
        "/api/admin/dues/remind",
        { method: "POST", body: JSON.stringify({ installmentIds: confirm }) }
      );
      const d = res.data;
      setNotice(
        `Reminder sent to ${d.sent} student${d.sent === 1 ? "" : "s"}.` +
          (d.failed.length ? ` Could not email: ${d.failed.map((f) => f.fullName).join(", ")}.` : "")
      );
      setConfirm(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the reminders.");
      setConfirm(null);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Dues &amp; Reminders</h1>
        <p className="mt-1 text-sm text-slate-500">
          Students with installments to pay. An overdue installment pauses the student&apos;s LMS access until it is paid;
          students also see a warning in the LMS before a payment is due. Select students and send them a reminder email.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setView("overdue")}
          className={`rounded-2xl border p-4 text-left transition-colors ${
            view === "overdue" ? "border-rose-300 bg-rose-50 dark:border-rose-800 dark:bg-rose-950/30" : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-rose-700 dark:text-rose-300">
            <AlertTriangle className="h-4 w-4" /> Overdue (access paused)
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{data ? money(data.summary.overdue.amount) : "…"}</p>
          <p className="text-xs text-slate-500">{data?.summary.overdue.count ?? 0} {(data?.summary.overdue.count ?? 0) === 1 ? "installment" : "installments"}</p>
        </button>
        <button
          type="button"
          onClick={() => setView("upcoming")}
          className={`rounded-2xl border p-4 text-left transition-colors ${
            view === "upcoming" ? "border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30" : "border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          }`}
        >
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
            <CalendarClock className="h-4 w-4" /> Due in the next {data?.upcomingDays ?? 7} days
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{data ? money(data.summary.upcoming.amount) : "…"}</p>
          <p className="text-xs text-slate-500">{data?.summary.upcoming.count ?? 0} {(data?.summary.upcoming.count ?? 0) === 1 ? "installment" : "installments"}</p>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              ["overdue", "Overdue"],
              ["upcoming", "Due soon"],
              ["all", "All unpaid"],
            ] as [View, string][]
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setView(v);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 font-semibold ${view === v ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or code"
            className="w-64 rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </label>
        <Button
          className="ml-auto"
          leftIcon={<Mail className="h-4 w-4" />}
          disabled={selected.size === 0}
          onClick={() => setConfirm([...selected])}
        >
          Send reminder{selected.size ? ` (${students})` : ""}
        </Button>
      </div>

      {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      {error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

      {!data ? (
        <p className="text-sm text-slate-500">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          {view === "overdue" ? "No overdue payments." : view === "upcoming" ? "Nothing due soon." : "No unpaid installments."}
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all"
                    checked={allSelected}
                    onChange={(e) => setSelected(e.target.checked ? new Set(rows.map((r) => r.installmentId)) : new Set())}
                  />
                </th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3">Last reminder</th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((r) => (
                <tr key={r.installmentId} className={selected.has(r.installmentId) ? "bg-brand-50/50 dark:bg-brand-950/20" : ""}>
                  <td className="px-4 py-3">
                    <input type="checkbox" aria-label={`Select ${r.student.fullName}`} checked={selected.has(r.installmentId)} onChange={() => toggle(r.installmentId)} />
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900 dark:text-white">{r.student.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {r.student.studentCode} · {r.student.email}
                      {r.student.phone && ` · ${r.student.phone}`}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-800 dark:text-slate-100">{r.course.courseName}</p>
                    <p className="text-xs text-slate-500">
                      {r.batch.batchName} · installment {r.installmentNo}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{money(r.amountDue, r.currencyCode)}</td>
                  <td className="whitespace-nowrap px-4 py-3">
                    <p>{dateText(r.dueDate)}</p>
                    <p className={`text-xs font-semibold ${r.overdue ? "text-rose-600" : "text-amber-600"}`}>
                      {r.overdue ? `${r.daysOverdue} day${r.daysOverdue === 1 ? "" : "s"} overdue` : r.daysLeft === 0 ? "due today" : `in ${r.daysLeft} day${r.daysLeft === 1 ? "" : "s"}`}
                    </p>
                    {r.slipWaiting && <p className="text-xs text-brand-600">Slip waiting for approval</p>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-500">{r.lastReminderAt ? dateText(r.lastReminderAt) : "Never"}</td>
                  <td className="px-2">
                    <button
                      type="button"
                      aria-label={`Remind ${r.student.fullName}`}
                      onClick={() => setConfirm([r.installmentId])}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-brand-50 hover:text-brand-600"
                    >
                      <BellRing className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pagination.totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-slate-500">
            Page {page} of {data.pagination.totalPages}
          </span>
          <Button size="sm" variant="outline" disabled={page >= data.pagination.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={send}
        isLoading={sending}
        variant="primary"
        title="Send payment reminders?"
        message={
          confirm
            ? `Each selected student gets one email listing what they owe, the due dates and the bank details (${new Set(
                rows.filter((r) => confirm.includes(r.installmentId)).map((r) => r.student.studentId)
              ).size} student(s)).`
            : ""
        }
        confirmText="Send"
      />
    </div>
  );
}
