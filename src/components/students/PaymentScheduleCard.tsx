"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CalendarClock, CheckCircle2, Clock, Unlock } from "lucide-react";
import type { StudentRecord } from "@/lib/student-api";
import { useSystemDateFormat } from "@/lib/date-utils";
import { formatCurrency } from "@/utils/currency";
import { ExtendDeadlineModal, type ExtendTarget, type ExtendableInstallment } from "./ExtendDeadlineModal";

interface PaymentScheduleCardProps {
  student: StudentRecord;
  /** Reload the student after a change */
  onChanged: () => void | Promise<void>;
  onToast: (type: "success" | "error", message: string) => void;
}

interface Row extends ExtendableInstallment {
  status: "PAID" | "UNPAID" | "OVERDUE";
  originalDueDate: string | null;
  extendedAt: string | null;
  extensionNote: string | null;
  isOverdue: boolean;
  isExtended: boolean;
}

/**
 * Every installment of a student, with the admin's tools for agreeing more time:
 * extend one installment, or reopen the LMS for a student locked out by overdue ones.
 */
export function PaymentScheduleCard({ student, onChanged, onToast }: PaymentScheduleCardProps) {
  const { formatDate } = useSystemDateFormat();
  const [target, setTarget] = useState<ExtendTarget | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // The moment this page was opened; a change reloads the student, which re-sorts the rows
  const [now] = useState(() => Date.now());

  const rows = useMemo<Row[]>(() => {
    return (student.enrollments ?? []).flatMap((enrollment) =>
      (enrollment.paymentInstallments ?? []).map((inst) => {
        const unpaid = inst.status !== "PAID";
        return {
          installmentId: inst.installmentId,
          installmentNo: inst.installmentNo,
          courseName: enrollment.batch?.course?.courseName ?? "Course",
          amountDue: inst.amountDue,
          dueDate: inst.dueDate,
          currencyCode: enrollment.batch?.course?.currencyCode ?? null,
          status: inst.status,
          originalDueDate: inst.originalDueDate ?? null,
          extendedAt: inst.extendedAt ?? null,
          extensionNote: inst.extensionNote ?? null,
          isOverdue: unpaid && new Date(inst.dueDate).getTime() < now,
          isExtended: unpaid && Boolean(inst.extendedAt) && new Date(inst.dueDate).getTime() >= now,
        };
      })
    );
  }, [student, now]);

  // Arriving from the student directory's "Overdue" badge (…/edit#payment-schedule)
  const hasRows = rows.length > 0;
  useEffect(() => {
    if (hasRows && window.location.hash === "#payment-schedule") {
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [hasRows]);

  if (rows.length === 0) return null;

  const overdue = rows.filter((r) => r.isOverdue);
  const overdueTotal = overdue.reduce((sum, r) => sum + (Number(r.amountDue) || 0), 0);
  const studentName = student.user?.fullName ?? "this student";

  const done = async (message: string) => {
    setTarget(null);
    onToast("success", message);
    await onChanged();
  };

  return (
    <div
      id="payment-schedule"
      ref={cardRef}
      className="scroll-mt-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs"
    >
      <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-t-2xl flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
          <CalendarClock className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Payment Schedule &amp; Extensions</h2>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Give a student more time to pay. They are locked out again automatically if the new date passes unpaid.
          </p>
        </div>
      </div>

      <div className="p-6 space-y-5">
        {overdue.length > 0 && (
          <div
            role="alert"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 p-4"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold text-rose-800 dark:text-rose-200">
                  Locked out of the LMS: {overdue.length} overdue installment{overdue.length === 1 ? "" : "s"} (
                  {formatCurrency(overdueTotal, rows[0].currencyCode)})
                </p>
                <p className="text-rose-700/90 dark:text-rose-300/90 mt-0.5">
                  The student sees a locked screen until they pay, or you give them more time.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTarget({ kind: "student", studentId: student.studentId, studentName, installments: overdue })}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer shrink-0"
            >
              <Unlock className="w-4 h-4" />
              Reopen LMS with extension
            </button>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <tr>
                <th className="text-left font-semibold px-4 py-2.5">Installment</th>
                <th className="text-right font-semibold px-4 py-2.5">Amount</th>
                <th className="text-left font-semibold px-4 py-2.5">Due date</th>
                <th className="text-left font-semibold px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map((row) => (
                <tr key={row.installmentId} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-800 dark:text-slate-100">Installment {row.installmentNo}</p>
                    <p className="text-slate-500 dark:text-slate-400 max-w-[220px] truncate" title={row.courseName}>
                      {row.courseName}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold whitespace-nowrap text-slate-800 dark:text-slate-100">
                    {formatCurrency(row.amountDue, row.currencyCode)}
                  </td>
                  <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                    <p className="whitespace-nowrap">{formatDate(row.dueDate)}</p>
                    {row.originalDueDate && (
                      <p className="text-[11px] text-slate-400">Originally {formatDate(row.originalDueDate)}</p>
                    )}
                    {row.extendedAt && (
                      <p className="text-[11px] text-slate-400 max-w-[240px]">
                        Extended {formatDate(row.extendedAt)}
                        {row.extensionNote ? ` · ${row.extensionNote}` : ""}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {row.status === "PAID" ? (
                      <span className="inline-flex items-center gap-1 text-brand-700 dark:text-brand-400 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Paid
                      </span>
                    ) : row.isOverdue ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 px-2 py-0.5 font-semibold">
                        Overdue
                      </span>
                    ) : row.isExtended ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 px-2 py-0.5 font-semibold">
                        <Clock className="w-3 h-3" /> Extended
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400 font-medium">Upcoming</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {row.status !== "PAID" && (
                      <button
                        type="button"
                        onClick={() => setTarget({ kind: "installment", installment: row })}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {row.isExtended ? "Extend again" : "Extend"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ExtendDeadlineModal
        target={target}
        onClose={() => setTarget(null)}
        onDone={(message) => {
          void done(message);
        }}
      />
    </div>
  );
}
