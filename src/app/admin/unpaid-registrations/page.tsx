"use client";

import React, { useEffect, useState } from "react";
import { Mail, Search } from "lucide-react";
import { apiRequest } from "@/services/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PaymentPaginationBar } from "@/components/payments/PaymentPaginationBar";
import { useSystemDateFormat } from "@/lib/date-utils";

type UnpaidType = "COURSE" | "WORKSHOP";

/** Someone who registered and has no accepted or waiting bank slip */
interface UnpaidRegistration {
  type: UnpaidType;
  id: number;
  fullName: string;
  email: string;
  phone: string | null;
  title: string;
  isBundle: boolean;
  bundleCourses: string | null;
  option: string | null;
  scheduleLabel: string | null;
  paymentPlanName: string | null;
  /** What they have to pay now: the whole fee, or the first installment */
  amount: number;
  /** What they were asked for when they registered, when the price has changed since */
  previousAmount: number | null;
  currencyCode: string;
  slipRejected: boolean;
  registeredAt: string;
  eventDate: string | null;
  lastReminderAt: string | null;
  reminderCount: number;
  /** Why they can no longer pay; null when a reminder can be sent */
  blockedReason: string | null;
}

interface UnpaidList {
  items: UnpaidRegistration[];
  counts: Record<UnpaidType, number>;
  pagination: { total: number; page: number; limit: number; totalPages: number };
}

const TABS: [UnpaidType | null, string][] = [
  [null, "All"],
  ["COURSE", "Courses"],
  ["WORKSHOP", "Workshops"],
];

const PANEL = "rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900";
const keyOf = (row: UnpaidRegistration) => `${row.type}-${row.id}`;
const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
const money = (n: number, c: string) => `${c} ${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

/**
 * People who registered for a course, bundle or workshop but have not sent a bank slip, with a
 * button that emails them the bank details and their upload link. Once a slip arrives they move
 * to Bank Slips.
 */
export default function UnpaidRegistrationsPage() {
  const { formatDate } = useSystemDateFormat();
  const [type, setType] = useState<UnpaidType | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [reload, setReload] = useState(0);
  const [state, setState] = useState<{ key: string; data: UnpaidList | null; error: string | null } | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirming, setConfirming] = useState<UnpaidRegistration[] | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<{ sent: number; problems: string[] } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const key = [type, search, page, limit, reload].join("|");
  useEffect(() => {
    let cancelled = false;
    const query = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (type) query.set("type", type);
    if (search) query.set("search", search);
    apiRequest<{ data: UnpaidList }>(`/api/admin/unpaid-registrations?${query}`).then(
      ({ data }) => {
        if (cancelled) return;
        // The last person on the last page may just have sent their slip
        if (data.items.length === 0 && page > 1) setPage(page - 1);
        else {
          setState({ key, data, error: null });
          // Only people on screen can be selected
          setSelected((keys) => keys.filter((k) => data.items.some((row) => keyOf(row) === k && !row.blockedReason)));
        }
      },
      (err: unknown) => {
        if (!cancelled) setState({ key, data: null, error: errorText(err, "Could not load unpaid registrations.") });
      }
    );
    return () => {
      cancelled = true;
    };
  }, [key, type, search, page, limit]);

  const loading = state?.key !== key;
  const data = state?.data ?? null;
  const rows = data?.items ?? [];
  const canRemind = rows.filter((row) => !row.blockedReason);
  const chosen = canRemind.filter((row) => selected.includes(keyOf(row)));

  const send = async (targets: UnpaidRegistration[]) => {
    let sent = 0;
    const problems: string[] = [];
    for (const [index, row] of targets.entries()) {
      setProgress(index + 1);
      try {
        await apiRequest(`/api/admin/unpaid-registrations/${row.type.toLowerCase()}/${row.id}/reminder`, { method: "POST" });
        sent += 1;
      } catch (err) {
        problems.push(`${row.fullName} (${row.title}): ${errorText(err, "not sent")}`);
      }
    }
    setProgress(null);
    setConfirming(null);
    setSelected([]);
    setResult({ sent, problems });
    setReload((n) => n + 1);
  };

  const checkbox = (row: UnpaidRegistration) => (
    <input
      type="checkbox"
      className="h-4 w-4 accent-brand-600 disabled:opacity-30"
      aria-label={`Select ${row.fullName}`}
      disabled={Boolean(row.blockedReason)}
      checked={selected.includes(keyOf(row))}
      onChange={(e) => setSelected(e.target.checked ? [...selected, keyOf(row)] : selected.filter((k) => k !== keyOf(row)))}
    />
  );
  const contact = (row: UnpaidRegistration) => (
    <div className="min-w-0">
      <p className="font-semibold text-slate-900 dark:text-white">{row.fullName}</p>
      <a href={`mailto:${row.email}`} className="block break-all text-xs text-slate-500 hover:underline dark:text-slate-400">
        {row.email}
      </a>
      {row.phone && (
        <a href={`tel:${row.phone}`} className="block text-xs text-slate-500 hover:underline dark:text-slate-400">
          {row.phone}
        </a>
      )}
    </div>
  );
  const item = (row: UnpaidRegistration) => (
    <div>
      <p className="text-slate-800 dark:text-slate-100">{row.title}</p>
      {row.bundleCourses && <p className="text-xs text-slate-500 dark:text-slate-400">{row.bundleCourses}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400">
        {[row.type === "WORKSHOP" ? "Workshop" : row.isBundle ? "Bundle" : "Course", row.option, row.scheduleLabel, row.eventDate && formatDate(row.eventDate)]
          .filter(Boolean)
          .join(" · ")}
      </p>
    </div>
  );
  const due = (row: UnpaidRegistration) => (
    <div>
      <p className="font-semibold tabular-nums text-slate-900 dark:text-white">{money(row.amount, row.currencyCode)}</p>
      {row.paymentPlanName && <p className="text-xs text-slate-500 dark:text-slate-400">{row.paymentPlanName}</p>}
      {row.previousAmount !== null && (
        <p className="text-xs text-amber-700 dark:text-amber-300">Was {money(row.previousAmount, row.currencyCode)} when registered</p>
      )}
    </div>
  );
  const badge = (row: UnpaidRegistration) => {
    const [label, tone] = row.blockedReason
      ? [row.blockedReason, "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"]
      : row.slipRejected
        ? ["Slip not accepted", "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"]
        : ["No slip yet", "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300"];
    return <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-semibold ${tone}`}>{label}</span>;
  };
  const reminded = (row: UnpaidRegistration) =>
    row.lastReminderAt ? `${row.reminderCount} sent, last ${formatDate(row.lastReminderAt)}` : "None sent";
  const remindButton = (row: UnpaidRegistration) =>
    !row.blockedReason && (
      <Button variant="outline" size="sm" className="whitespace-nowrap" onClick={() => setConfirming([row])} aria-label={`Send reminder to ${row.fullName}`}>
        Send reminder
      </Button>
    );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Unpaid Registrations</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          People who registered for a course, bundle or workshop but have not uploaded a bank slip. Send a reminder to email them the bank
          details and their upload link. Once they upload a slip, they move to Bank Slips.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1 text-xs dark:border-slate-800 dark:bg-slate-900" role="group" aria-label="Show">
          {TABS.map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={type === value}
              onClick={() => {
                setType(value);
                setPage(1);
              }}
              className={`rounded-lg px-3 py-1.5 font-semibold ${type === value ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"}`}
            >
              {label}
              {data && ` (${value ? data.counts[value] : data.counts.COURSE + data.counts.WORKSHOP})`}
            </button>
          ))}
        </div>
        <label className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            aria-label="Search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Name, email, phone or course"
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          />
        </label>
        <Button className="sm:ml-auto" leftIcon={<Mail className="h-4 w-4" />} disabled={chosen.length === 0} onClick={() => setConfirming(chosen)}>
          Send reminder{chosen.length ? ` (${chosen.length})` : ""}
        </Button>
      </div>

      {result && result.sent > 0 && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Reminder sent to {people(result.sent)}.
        </p>
      )}
      {result && result.problems.length > 0 && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          <p className="font-semibold">Not sent:</p>
          <ul className="list-disc pl-5">
            {result.problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </div>
      )}
      {state?.error && !loading && (
        <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {state.error}
        </p>
      )}

      {!data && loading && <p className="text-sm text-slate-500">Loading…</p>}
      {data && rows.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          {search || type ? "Nobody matches." : "Everyone who registered has sent a bank slip."}
        </p>
      )}

      {rows.length > 0 && (
        <div className={`${PANEL} overflow-hidden transition-opacity ${loading ? "opacity-50" : ""}`}>
          <table className="hidden w-full text-sm xl:table">
            <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-brand-600"
                    aria-label="Select everyone on this page"
                    disabled={canRemind.length === 0}
                    checked={canRemind.length > 0 && chosen.length === canRemind.length}
                    onChange={(e) => setSelected(e.target.checked ? canRemind.map(keyOf) : [])}
                  />
                </th>
                <th className="px-4 py-3">Person</th>
                <th className="px-4 py-3">Registered for</th>
                <th className="px-4 py-3">To pay now</th>
                <th className="px-4 py-3">Registered on</th>
                <th className="px-4 py-3">Bank slip</th>
                <th className="px-4 py-3">Reminders</th>
                <th className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => (
                <tr key={keyOf(row)}>
                  <td className="px-4 py-3">{checkbox(row)}</td>
                  <td className="px-4 py-3">{contact(row)}</td>
                  <td className="px-4 py-3">{item(row)}</td>
                  <td className="px-4 py-3">{due(row)}</td>
                  <td className="whitespace-nowrap px-4 py-3">{formatDate(row.registeredAt)}</td>
                  <td className="px-4 py-3">{badge(row)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{reminded(row)}</td>
                  <td className="px-4 py-3 text-right">{remindButton(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="divide-y divide-slate-100 text-sm dark:divide-slate-800 xl:hidden">
            {rows.map((row) => (
              <li key={keyOf(row)} className="flex gap-3 p-4">
                {checkbox(row)}
                <div className="min-w-0 flex-1 space-y-2.5">
                  {contact(row)}
                  {item(row)}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                    {due(row)}
                    {badge(row)}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Registered {formatDate(row.registeredAt)}. Reminders: {reminded(row)}
                  </p>
                  {remindButton(row)}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {data && data.pagination.total > 0 && (
        <PaymentPaginationBar
          page={page}
          limit={limit}
          total={data.pagination.total}
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
          noun="registrations"
        />
      )}

      {confirming && (
        <Modal
          isOpen
          onClose={progress === null ? () => setConfirming(null) : () => {}}
          title={`Send a reminder to ${confirming.length === 1 ? confirming[0].fullName : people(confirming.length)}?`}
        >
          <div className="space-y-4 text-sm text-slate-700 dark:text-slate-200">
            <p>Each email has what they registered for, the amount to pay, your bank details and a link to upload the slip.</p>
            <ul className="max-h-48 space-y-1 overflow-y-auto text-xs">
              {confirming.map((row) => (
                <li key={keyOf(row)} className="break-all">
                  {row.email}{" "}
                  <span className="text-slate-500 dark:text-slate-400">
                    ({row.title}, {money(row.amount, row.currencyCode)})
                  </span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <Button variant="ghost" onClick={() => setConfirming(null)} disabled={progress !== null}>
                Cancel
              </Button>
              <Button onClick={() => send(confirming)} disabled={progress !== null}>
                {progress === null ? "Send" : `Sending ${progress} of ${confirming.length}…`}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
