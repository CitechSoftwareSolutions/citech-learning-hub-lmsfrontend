"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, CheckCircle2, ChevronDown, ChevronUp, CreditCard } from "lucide-react";
import {
  StudentCoursePayments,
  StudentInstallmentItem,
  StudentPaymentItem,
  StudentPaymentStatus,
  StudentSlip,
} from "../../lib/student-payments-api";
import {
  describeDue,
  getInstallmentUrgency,
  slipForFeeBalance,
  slipsByPaymentId,
  summarizeCourse,
} from "../../utils/studentPayments";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { InstallmentTimeline } from "./InstallmentTimeline";
import { UrgencyBadge } from "./UrgencyBadge";
import { AwaitingApprovalPill, RejectedSlipNote, ViewSlipLink } from "./SlipStatus";

interface CoursePaymentCardProps {
  course: StudentCoursePayments;
  now: Date;
  symbol: string;
  onPay: (course: StudentCoursePayments, installment: StudentInstallmentItem) => void;
  /** Pay the remaining fee of a course that has no installment plan */
  onPayBalance: (course: StudentCoursePayments, amount: number) => void;
  /** Every bank slip the student has uploaded (matched to this course's rows here) */
  slips: StudentSlip[];
  onViewSlip: (slip: StudentSlip) => void;
}

const HISTORY_PREVIEW = 5;

const HISTORY_STATUS: Record<
  StudentPaymentStatus,
  { label: string; urgency: "paid" | "soon" | "overdue" }
> = {
  SUCCESS: { label: "Successful", urgency: "paid" },
  PENDING: { label: "Pending", urgency: "soon" },
  FAILED: { label: "Failed", urgency: "overdue" },
};

function HistoryRow({
  payment,
  symbol,
  slip,
  onViewSlip,
}: {
  payment: StudentPaymentItem;
  symbol: string;
  slip: StudentSlip | undefined;
  onViewSlip: (slip: StudentSlip) => void;
}) {
  const { formatDateTime } = useSystemDateFormat();
  const base = HISTORY_STATUS[payment.status] ?? HISTORY_STATUS.PENDING;
  // A pending bank slip is waiting for an administrator, not for the bank
  const status =
    slip && payment.status === "PENDING"
      ? { ...base, label: "Awaiting approval" }
      : slip && payment.status === "FAILED"
      ? { ...base, label: "Rejected" }
      : base;
  return (
    <tr className="text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
      <td className="py-3 pr-4 whitespace-nowrap text-slate-600 dark:text-slate-400">{formatDateTime(payment.paidAt)}</td>
      <td className="py-3 pr-4">
        <div className="font-medium text-slate-800 dark:text-slate-200">{payment.paymentMethod}</div>
        <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 break-all">{payment.transactionRef}</div>
        {slip && (
          <div className="mt-1 space-y-0.5">
            <ViewSlipLink slip={slip} onView={onViewSlip} />
            {payment.status === "FAILED" && slip.reviewNote && (
              <div className="text-[11px] text-red-700 dark:text-red-400">Reason: {slip.reviewNote}</div>
            )}
          </div>
        )}
      </td>
      <td className="py-3 pr-4">
        <UrgencyBadge urgency={status.urgency} label={status.label} />
      </td>
      <td className="py-3 text-right font-bold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
        {formatMoney(payment.amount, symbol)}
      </td>
    </tr>
  );
}

export function CoursePaymentCard({
  course,
  now,
  symbol,
  onPay,
  onPayBalance,
  slips,
  onViewSlip,
}: CoursePaymentCardProps) {
  const { formatDate } = useSystemDateFormat();
  const [showAllHistory, setShowAllHistory] = useState(false);

  const summary = useMemo(() => summarizeCourse(course, now), [course, now]);
  const paidOnByPaymentId = useMemo(() => {
    const map = new Map<number, string>();
    for (const p of course.payments) map.set(p.paymentId, p.paidAt);
    return map;
  }, [course.payments]);

  const slipByPayment = useMemo(() => slipsByPaymentId(slips), [slips]);
  const feeSlip = slipForFeeBalance(slips, course.enrollmentId);
  const feeAwaiting = feeSlip?.status === "PENDING";
  const feeRejected = feeSlip?.status === "REJECTED";

  const hasSchedule = course.installments.length > 0;
  const fullyPaid = summary.outstanding === 0 && (hasSchedule || course.coursePrice > 0);
  const visibleHistory = showAllHistory ? course.payments : course.payments.slice(0, HISTORY_PREVIEW);
  const hiddenHistory = course.payments.length - visibleHistory.length;

  // Course-level chip: worst state first
  let chip: React.ReactNode = null;
  if (fullyPaid) {
    chip = <UrgencyBadge urgency="paid" label="Fully paid" />;
  } else if (summary.feeBalance > 0) {
    chip = <UrgencyBadge urgency="normal" label={`${formatMoney(summary.feeBalance, symbol)} to pay`} />;
  } else if (summary.next) {
    const urgency = getInstallmentUrgency(summary.next, now);
    chip = (
      <UrgencyBadge
        urgency={urgency}
        label={
          summary.overdueCount > 0
            ? `${summary.overdueCount} overdue`
            : `Next: ${formatDate(summary.next.dueDate)} · ${describeDue(summary.next, now)}`
        }
      />
    );
  }

  return (
    <section
      aria-label={`Payments for ${course.courseName}`}
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors"
    >
      {/* Course header */}
      <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="p-2 bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-400 rounded-xl shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">{course.courseName}</h2>
            {course.batchName && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{course.batchName}</p>}
          </div>
        </div>
        {chip && <div className="sm:pt-0.5">{chip}</div>}
      </div>

      <div className="p-5 space-y-6">
        {/* Totals + progress */}
        <div className="space-y-3">
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Paid so far</dt>
              <dd className="mt-1 text-base font-bold text-green-700 dark:text-green-400 tabular-nums">{formatMoney(summary.paid, symbol)}</dd>
            </div>
            <div>
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Remaining</dt>
              <dd className="mt-1 text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {formatMoney(summary.outstanding, symbol)}
              </dd>
            </div>
            {course.coursePrice > 0 && (
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Course fee</dt>
                <dd className="mt-1 text-base font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(course.coursePrice, symbol)}
                </dd>
              </div>
            )}
          </dl>

          {hasSchedule && (
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 mb-1.5">
                <span>
                  <strong className="text-slate-900 dark:text-white">{summary.installmentCount}</strong> installments paid
                </span>
                <span className="tabular-nums">{summary.progressPct}%</span>
              </div>
              <div
                role="progressbar"
                aria-label="Installments paid"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={summary.progressPct}
                className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
              >
                <div
                  className="h-full rounded-full bg-green-500 dark:bg-green-500 transition-[width] duration-300"
                  style={{ width: `${summary.progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Installment schedule */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Installment schedule</h3>
          {hasSchedule ? (
            <InstallmentTimeline
              installments={course.installments}
              courseName={course.courseName}
              paidOnByPaymentId={paidOnByPaymentId}
              slips={slips}
              now={now}
              symbol={symbol}
              onPay={(inst) => onPay(course, inst)}
              onViewSlip={onViewSlip}
            />
          ) : summary.feeBalance > 0 ? (
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 p-3.5 pl-5 transition-colors">
              <span aria-hidden="true" className="absolute left-0 top-2.5 bottom-2.5 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-9 h-9 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 grid place-items-center text-slate-600 dark:text-slate-400 shrink-0">
                  <CreditCard className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Remaining course fee</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    No installment plan for this course, so the balance is paid in one payment.
                  </p>
                  {feeRejected && feeSlip && <RejectedSlipNote slip={feeSlip} />}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2">
                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(summary.feeBalance, symbol)}
                </span>
                {feeAwaiting && feeSlip ? (
                  <span className="flex flex-col items-end gap-1">
                    <AwaitingApprovalPill />
                    <ViewSlipLink slip={feeSlip} onView={onViewSlip} />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPayBalance(course, summary.feeBalance)}
                    aria-label={`Pay the remaining fee of ${course.courseName}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white text-xs font-semibold px-3.5 py-2 shadow-xs transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                  >
                    <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                    Pay now
                  </button>
                )}
              </div>
            </div>
          ) : fullyPaid ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-green-200 dark:border-green-800 bg-green-50/70 dark:bg-green-950/40 p-3.5 text-xs text-green-800 dark:text-green-300">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />
              The course fee has been paid in full.
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4">
              No fee or installment plan has been set up for this course.
            </p>
          )}
        </div>

        {/* Payment history */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Payment history</h3>
          {course.payments.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 p-4">
              No payments have been recorded for this course yet.
            </p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-200/90 dark:border-slate-800 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                      <th className="pb-2 pr-4">Date</th>
                      <th className="pb-2 pr-4">Method &amp; reference</th>
                      <th className="pb-2 pr-4">Status</th>
                      <th className="pb-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {visibleHistory.map((payment) => (
                      <HistoryRow
                        key={payment.paymentId}
                        payment={payment}
                        symbol={symbol}
                        slip={slipByPayment.get(payment.paymentId)}
                        onViewSlip={onViewSlip}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
              {course.payments.length > HISTORY_PREVIEW && (
                <button
                  type="button"
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 hover:underline cursor-pointer"
                >
                  {showAllHistory ? (
                    <>
                      Show fewer <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Show {hiddenHistory} more payment{hiddenHistory === 1 ? "" : "s"}{" "}
                      <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
