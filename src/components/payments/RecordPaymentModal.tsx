"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import {
  getRecordOptions,
  recordPayment,
  PlanType,
  RecordOptions,
} from "../../services/manualPayment.service";

const inputClass =
  "w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500";

const money = (n: number, currency: string) =>
  `${currency} ${Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Today in Sri Lanka, as YYYY-MM-DD */
function todayLocal() {
  const d = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 10);
}

/**
 * Record money a student paid the academy directly (cash, a checked bank transfer...).
 * Nothing paid yet: choose full payment or an installment plan. A plan in place: records the
 * next installment. It then counts in the dashboard and the Payments pages.
 */
export function RecordPaymentModal({
  enrollmentId,
  onClose,
  onRecorded,
}: {
  enrollmentId: number | null;
  onClose: () => void;
  onRecorded?: (message: string) => void;
}) {
  const [options, setOptions] = useState<RecordOptions | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [paymentType, setPaymentType] = useState<PlanType>("FULL_PAYMENT");
  const [method, setMethod] = useState("Cash");
  const [reference, setReference] = useState("");
  const [paidAt, setPaidAt] = useState(todayLocal());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enrollmentId) return;
    let ignore = false;
    setOptions(null);
    setLoadError(null);
    setError(null);
    setMethod("Cash");
    setReference("");
    setPaidAt(todayLocal());
    getRecordOptions(enrollmentId)
      .then((o) => {
        if (ignore) return;
        setOptions(o);
        setPaymentType(o.plans[0]?.paymentType ?? "FULL_PAYMENT");
      })
      .catch((e: Error) => !ignore && setLoadError(e.message || "Could not load this course's fee"));
    return () => {
      ignore = true;
    };
  }, [enrollmentId]);

  const plan = options?.plans.find((p) => p.paymentType === paymentType) ?? options?.plans[0];
  const amountNow =
    options?.mode === "NEW" ? plan?.amountNow ?? 0 : options?.mode === "INSTALLMENT" ? options.nextInstallment?.amount ?? 0 : options?.balance ?? 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollmentId || !options) return;
    setSaving(true);
    setError(null);
    try {
      const res = await recordPayment(enrollmentId, {
        paymentType: options.mode === "NEW" ? plan?.paymentType : undefined,
        paymentMethod: method,
        reference: reference.trim() || undefined,
        paidAt,
      });
      onRecorded?.(
        `${money(res.payment.amount, options.currencyCode)} recorded for ${options.courseName} (${res.recorded}).`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The payment could not be recorded");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={Boolean(enrollmentId)}
      onClose={onClose}
      title="Record payment"
      subtitle={options ? `${options.studentName ?? "Student"} · ${options.courseName} (${options.batchName})` : undefined}
      maxWidth="lg"
    >
      {!options && !loadError && <p className="text-sm text-slate-500">Loading…</p>}
      {loadError && <p className="text-sm text-rose-600">{loadError}</p>}

      {options && options.mode === "PAID" && (
        <div className="space-y-4">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            This course is already paid in full ({money(options.paid, options.currencyCode)}).
          </p>
          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      )}

      {options && options.mode !== "PAID" && (
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-xs">
            <div>
              <span className="block text-slate-500">Course fee</span>
              <span className="font-bold text-slate-900 dark:text-white">{money(options.total, options.currencyCode)}</span>
              {options.priceSource === "OFFER" && <span className="block text-[10px] text-emerald-600">offer price</span>}
            </div>
            <div>
              <span className="block text-slate-500">Paid so far</span>
              <span className="font-bold text-slate-900 dark:text-white">{money(options.paid, options.currencyCode)}</span>
            </div>
            <div>
              <span className="block text-slate-500">Still to pay</span>
              <span className="font-bold text-slate-900 dark:text-white">{money(options.balance, options.currencyCode)}</span>
            </div>
          </div>

          {options.pendingSlip && (
            <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300">
              This student has a bank slip for this course waiting in Bank Slips. Approve or reject it first, so the
              payment isn&apos;t counted twice.
            </p>
          )}

          {options.mode === "NEW" && (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-xs font-bold text-slate-700 dark:text-slate-300">How is the student paying?</legend>
              {options.plans.map((p) => (
                <label
                  key={p.paymentType}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${
                    plan?.paymentType === p.paymentType
                      ? "border-brand-500 bg-brand-50/60 dark:bg-brand-950/30"
                      : "border-slate-200 dark:border-slate-700"
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentType"
                    className="mt-1"
                    checked={plan?.paymentType === p.paymentType}
                    onChange={() => setPaymentType(p.paymentType)}
                  />
                  <span>
                    <span className="block font-semibold text-slate-900 dark:text-white">{p.label}</span>
                    <span className="block text-xs text-slate-500">
                      {p.parts.length === 1
                        ? `${money(p.amountNow, options.currencyCode)} now`
                        : p.paymentType === "CURRENT"
                          ? `${money(p.amountNow, options.currencyCode)} now, then ${p.parts
                              .slice(1)
                              .map((x) => money(x.amount, options.currencyCode))
                              .join(", ")} on the dates already set`
                          : `${money(p.amountNow, options.currencyCode)} now, then ${p.parts
                              .slice(1)
                              .map((x) => money(x.amount, options.currencyCode))
                              .join(", ")} every 30 days`}
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>
          )}

          {options.mode === "INSTALLMENT" && options.nextInstallment && (
            <p className="text-sm text-slate-700 dark:text-slate-300">
              Recording installment {options.nextInstallment.installmentNo} of {options.nextInstallment.of}.
            </p>
          )}
          {options.mode === "BALANCE" && (
            <p className="text-sm text-slate-700 dark:text-slate-300">Recording the rest of the fee.</p>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">Paid by</span>
              <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
                {options.methods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">Date paid</span>
              <input
                type="date"
                value={paidAt}
                max={todayLocal()}
                onChange={(e) => setPaidAt(e.target.value)}
                required
                className={inputClass}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">Reference (optional)</span>
              <input
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={60}
                placeholder="Receipt or transfer no."
                className={inputClass}
              />
            </label>
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <span className="text-sm text-slate-600 dark:text-slate-400">
              Amount received: <strong className="text-slate-900 dark:text-white">{money(amountNow, options.currencyCode)}</strong>
            </span>
            <div className="flex gap-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" isLoading={saving} disabled={options.pendingSlip}>
                Record payment
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
