"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Banknote, Percent, Trash2 } from "lucide-react";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { PeriodPicker, StatementView } from "@/components/lecturer/EarningsStatement";
import { getLecturers } from "@/services/live.service";
import {
  addPayRate,
  addPayout,
  deletePayRate,
  deletePayout,
  describeRate,
  formatMoney,
  getLecturerStatement,
  periodFor,
  setClassLecturer,
  ymd,
  type PayType,
  type Period,
  type Statement,
} from "@/services/lecturerPay.service";

const input =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";
const card = "rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900";

export default function LecturerStatementPage() {
  const { id } = useParams<{ id: string }>();
  const instructorId = Number(id);
  const [period, setPeriod] = useState<Period>(() => periodFor("this-month"));
  const [statement, setStatement] = useState<Statement | null>(null);
  const [lecturers, setLecturers] = useState<{ instructorId: number; fullName: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; message: string; run: () => Promise<void> } | null>(null);

  const load = useCallback(async () => {
    try {
      setStatement(await getLecturerStatement(instructorId, period));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load this lecturer.");
    }
  }, [instructorId, period]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    getLecturers().then(setLecturers, () => undefined);
  }, []);

  const act = async (fn: () => Promise<unknown>): Promise<boolean> => {
    setError(null);
    try {
      await fn();
      await load();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
      return false;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/lecturer-earnings" className="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-brand-600">
          <ArrowLeft className="h-4 w-4" /> Lecturer Earnings
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{statement?.fullName ?? "Lecturer"}</h1>
        {statement && <p className="text-sm text-slate-500">{statement.email}</p>}
      </div>

      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {statement && (
        <div className="grid gap-4 lg:grid-cols-2">
          <PayRateCard statement={statement} onSave={(input) => act(() => addPayRate(instructorId, input))} onDelete={(rateId) =>
            setConfirm({
              title: "Delete this rate?",
              message: "Earnings that used it will be worked out with the rate before it (or not counted if there is none).",
              run: async () => void (await act(() => deletePayRate(rateId))),
            })
          } />
          <PayoutCard balance={statement.balance} onSave={(input) => act(() => addPayout(instructorId, input))} />
        </div>
      )}

      <PeriodPicker onChange={setPeriod} />

      {!statement ? (
        !error && <p className="text-sm text-slate-500">Loading…</p>
      ) : (
        <StatementView
          statement={statement}
          admin={{
            lecturers,
            onReassign: (sessionId, to) => void act(() => setClassLecturer(sessionId, to)),
            onDeletePayout: (payoutId) =>
              setConfirm({
                title: "Delete this payment?",
                message: "The amount will be added back to the lecturer's balance.",
                run: async () => void (await act(() => deletePayout(payoutId))),
              }),
          }}
        />
      )}

      <ConfirmationModal
        isOpen={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          const c = confirm;
          setConfirm(null);
          await c?.run();
        }}
        title={confirm?.title ?? ""}
        message={confirm?.message ?? ""}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}

function PayRateCard({
  statement,
  onSave,
  onDelete,
}: {
  statement: Statement;
  onSave: (input: { payType: PayType; hourlyRate?: number; revenuePercent?: number; effectiveFrom?: string; note?: string }) => Promise<boolean>;
  onDelete: (rateId: number) => void;
}) {
  const hasRates = statement.rates.length > 0;
  const [open, setOpen] = useState(!hasRates);
  const [payType, setPayType] = useState<PayType>(statement.currentRate?.payType ?? "HOURLY");
  const [value, setValue] = useState("");
  const [from, setFrom] = useState(hasRates ? ymd(new Date()) : "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const ok = await onSave({
      payType,
      ...(payType === "HOURLY" ? { hourlyRate: Number(value) } : { revenuePercent: Number(value) }),
      effectiveFrom: from || undefined,
      note: note || undefined,
    });
    setSaving(false);
    if (!ok) return;
    setValue("");
    setNote("");
    setOpen(false);
  };

  return (
    <section className={card}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">How this lecturer is paid</h2>
          <p className={`mt-1 text-lg font-bold ${statement.currentRate ? "text-brand-700 dark:text-brand-300" : "text-amber-600"}`}>
            {describeRate(statement.currentRate)}
          </p>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
            {hasRates ? "Change pay" : "Set pay"}
          </button>
        )}
      </div>

      {open && (
        <form onSubmit={submit} className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                ["HOURLY", "Per hour", Banknote, "A fixed amount for each hour taught"],
                ["REVENUE_SHARE", "Revenue share", Percent, "A percentage of what students pay for their batches"],
              ] as const
            ).map(([key, label, Icon, hint]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPayType(key)}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  payType === key
                    ? "border-brand-500 bg-brand-50 ring-2 ring-brand-500/20 dark:bg-brand-950/40"
                    : "border-slate-200 hover:border-brand-300 dark:border-slate-700"
                }`}
              >
                <Icon className="h-4 w-4 text-brand-600" />
                <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</p>
                <p className="text-xs text-slate-500">{hint}</p>
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {payType === "HOURLY" ? "Amount per hour (LKR)" : "Percentage of batch revenue"}
              <input
                className={input}
                type="number"
                min="0"
                step={payType === "HOURLY" ? "50" : "0.5"}
                max={payType === "HOURLY" ? undefined : 100}
                placeholder={payType === "HOURLY" ? "1000" : "30"}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                required
              />
            </label>
            <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
              Applies from
              <input className={input} type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
              <span className="mt-1 block text-xs font-normal text-slate-500">
                {from ? "Earlier work keeps the previous rate." : "Empty: applies to all past work too."}
              </span>
            </label>
          </div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
            Note (optional, only admins see it)
            <input className={input} value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          </label>
          <div className="flex justify-end gap-2">
            {hasRates && (
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
                Cancel
              </button>
            )}
            <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
              {saving ? "Saving…" : "Save pay"}
            </button>
          </div>
        </form>
      )}

      {hasRates && (
        <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Rate history</p>
          <ul className="mt-2 space-y-1.5">
            {statement.rates.map((r) => (
              <li key={r.rateId} className="flex items-center gap-2 text-sm">
                <span className="w-32 shrink-0 text-slate-500">
                  {r.effectiveFrom ? `From ${new Date(r.effectiveFrom).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}` : "From the start"}
                </span>
                <span className="min-w-0 flex-1 truncate font-medium text-slate-800 dark:text-slate-100">
                  {describeRate(r)}
                  {r.note && <span className="font-normal text-slate-500"> · {r.note}</span>}
                </span>
                <button type="button" aria-label="Delete rate" onClick={() => onDelete(r.rateId)} className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function PayoutCard({
  balance,
  onSave,
}: {
  balance: Record<string, number>;
  onSave: (input: { amount: number; paidOn?: string; method?: string; reference?: string; note?: string }) => Promise<boolean>;
}) {
  const owed = balance.LKR && balance.LKR > 0 ? balance.LKR : 0;
  const [form, setForm] = useState({ amount: "", paidOn: ymd(new Date()), method: "Bank transfer", reference: "", note: "" });
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setDone(false);
    const ok = await onSave({
      amount: Number(form.amount),
      paidOn: form.paidOn || undefined,
      method: form.method || undefined,
      reference: form.reference || undefined,
      note: form.note || undefined,
    });
    setSaving(false);
    if (!ok) return;
    setDone(true);
    setForm({ ...form, amount: "", reference: "", note: "" });
  };

  return (
    <section className={card}>
      <h2 className="font-semibold text-slate-900 dark:text-white">Record a payment to the lecturer</h2>
      <p className="mt-1 text-sm text-slate-500">
        Balance to pay: <span className="font-semibold text-amber-600">{formatMoney(balance)}</span>
      </p>
      <form onSubmit={submit} className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          <span className="flex items-center justify-between gap-2">
            Amount (LKR)
            {owed > 0 && (
              <button type="button" onClick={() => setForm({ ...form, amount: String(owed) })} className="text-xs font-semibold text-brand-600 hover:underline">
                Pay full balance
              </button>
            )}
          </span>
          <input className={input} type="number" min="0" step="0.01" value={form.amount} onChange={set("amount")} required />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Paid on
          <input className={input} type="date" value={form.paidOn} onChange={set("paidOn")} required />
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Method
          <select className={input} value={form.method} onChange={set("method")}>
            <option>Bank transfer</option>
            <option>Cash</option>
            <option>Cheque</option>
            <option>Other</option>
          </select>
        </label>
        <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
          Reference (optional)
          <input className={input} value={form.reference} onChange={set("reference")} maxLength={120} />
        </label>
        <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
          Note (optional, only admins see it)
          <input className={input} value={form.note} onChange={set("note")} maxLength={300} placeholder="e.g. November classes" />
        </label>
        <div className="flex items-center justify-end gap-3 sm:col-span-2">
          {done && <span className="text-sm text-emerald-700">Payment recorded</span>}
          <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
            {saving ? "Saving…" : "Record payment"}
          </button>
        </div>
      </form>
    </section>
  );
}
