"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { extendInstallment, extendStudentOverdue } from "@/services/payment.service";
import { useSystemDateFormat } from "@/lib/date-utils";
import { formatCurrency } from "@/utils/currency";

/** The part of an installment the dialog needs */
export interface ExtendableInstallment {
  installmentId: number;
  installmentNo: number;
  courseName: string;
  amountDue: number | string;
  dueDate: string;
  currencyCode?: string | null;
}

export type ExtendTarget =
  | { kind: "installment"; installment: ExtendableInstallment }
  | { kind: "student"; studentId: number; studentName: string; installments: ExtendableInstallment[] };

interface ExtendDeadlineModalProps {
  /** What is being extended; null keeps the dialog closed */
  target: ExtendTarget | null;
  onClose: () => void;
  /** Called after a successful change, with a message to show the admin */
  onDone: (message: string) => void;
}

const QUICK_DAYS = [7, 14, 30];
const NOTE_MAX = 500;

/** YYYY-MM-DD for a day offset from today, in the admin's own calendar */
function dateInDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}

/** Rendered only while open, so each opening starts with an empty form */
export function ExtendDeadlineModal(props: ExtendDeadlineModalProps) {
  if (!props.target) return null;
  return <ExtendForm key={props.target.kind === "installment" ? props.target.installment.installmentId : `student-${props.target.studentId}`} {...props} target={props.target} />;
}

function ExtendForm({ target, onClose, onDone }: ExtendDeadlineModalProps & { target: ExtendTarget }) {
  const { formatDate } = useSystemDateFormat();
  const [openedAt] = useState(() => Date.now());
  const isStudent = target.kind === "student";
  const installments = target.kind === "student" ? target.installments : [target.installment];

  // A single installment can only move later than its current due date
  const currentDue = target.kind === "installment" ? new Date(target.installment.dueDate) : null;
  const minDate = (() => {
    const tomorrow = dateInDays(1);
    if (!currentDue || currentDue.getTime() < openedAt) return tomorrow;
    const next = new Date(currentDue);
    next.setDate(next.getDate() + 1);
    const iso = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`;
    return iso > tomorrow ? iso : tomorrow;
  })();

  const [date, setDate] = useState(() => (minDate > dateInDays(7) ? minDate : dateInDays(7)));
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const total = installments.reduce((sum, i) => sum + (Number(i.amountDue) || 0), 0);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!date) {
      setError("Choose the new deadline");
      return;
    }
    if (date < minDate) {
      setError(currentDue ? "The new deadline must be after the current due date, and in the future" : "The new deadline must be in the future");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const input = { dueDate: date, note: note.trim() || undefined };
      if (target.kind === "student") {
        const result = await extendStudentOverdue(target.studentId, input);
        onDone(
          `LMS reopened for ${target.studentName}: ${result.extendedCount} installment${result.extendedCount === 1 ? "" : "s"} now due ${formatDate(result.dueDate)}.`
        );
      } else {
        const result = await extendInstallment(target.installment.installmentId, input);
        onDone(`Installment ${result.installmentNo} extended to ${formatDate(result.dueDate)}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not extend the deadline");
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={saving ? () => undefined : onClose}
      title={isStudent ? "Reopen LMS with a payment extension" : `Extend installment ${installments[0].installmentNo}`}
      subtitle={
        isStudent
          ? `${target.kind === "student" ? target.studentName : ""} · ${installments.length} overdue installment${installments.length === 1 ? "" : "s"}`
          : installments[0].courseName
      }
      maxWidth="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 text-xs">
          {installments.map((i) => (
            <div key={i.installmentId} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                  Installment {i.installmentNo} · {i.courseName}
                </p>
                <p className="text-slate-500 dark:text-slate-400">Due {formatDate(i.dueDate)}</p>
              </div>
              <span className="font-bold text-slate-800 dark:text-slate-100 shrink-0">{formatCurrency(i.amountDue, i.currencyCode)}</span>
            </div>
          ))}
          {installments.length > 1 && (
            <div className="flex items-center justify-between px-3.5 py-2 bg-slate-50 dark:bg-slate-800/50 font-semibold">
              <span>Total overdue</span>
              <span>{formatCurrency(total, installments[0].currencyCode)}</span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">New payment deadline</p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DAYS.map((days) => {
              const value = dateInDays(days);
              const allowed = value >= minDate;
              return (
                <button
                  key={days}
                  type="button"
                  disabled={!allowed}
                  onClick={() => setDate(value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    date === value
                      ? "bg-primary text-white border-primary"
                      : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {days} days
                </button>
              );
            })}
          </div>
          <Input
            label="Or pick a date"
            type="date"
            min={minDate}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setError(null);
            }}
            helperText={date ? `Student can pay until the end of ${formatDate(date)} (Sri Lanka time). They are locked out again after that if still unpaid.` : undefined}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="extension-note" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Note <span className="font-normal text-slate-400">(optional, only admins see it)</span>
          </label>
          <textarea
            id="extension-note"
            rows={2}
            maxLength={NOTE_MAX}
            placeholder="e.g. Called on 23 Oct, will pay after salary on the 28th"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>

        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            {isStudent ? "Reopen LMS" : "Extend deadline"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
