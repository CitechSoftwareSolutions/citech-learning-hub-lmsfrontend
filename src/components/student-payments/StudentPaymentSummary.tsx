"use client";

import React, { useMemo } from "react";
import { AlertCircle, CheckCircle2, CreditCard, Layers, Wallet } from "lucide-react";
import { StudentCoursePayments, StudentSlip } from "../../lib/student-payments-api";
import type { PayTarget } from "./payTarget";
import {
  describeDue,
  findFeeBalanceDue,
  findNextInstallment,
  getInstallmentUrgency,
  slipForFeeBalance,
  slipForInstallment,
  summarizeAll,
} from "../../utils/studentPayments";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { URGENCY_STYLES } from "./UrgencyBadge";
import { AwaitingApprovalPill, ViewSlipLink } from "./SlipStatus";

interface StudentPaymentSummaryProps {
  courses: StudentCoursePayments[];
  now: Date;
  symbol: string;
  onPay: (target: PayTarget) => void;
  slips: StudentSlip[];
  onViewSlip: (slip: StudentSlip) => void;
}

function StatCard({
  label,
  icon,
  chipClass,
  children,
}: {
  label: string;
  icon: React.ReactNode;
  chipClass: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col justify-between gap-3 transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</span>
        <div className={`p-2 rounded-xl ${chipClass}`}>{icon}</div>
      </div>
      <div>{children}</div>
    </div>
  );
}

export function StudentPaymentSummary({ courses, now, symbol, onPay, slips, onViewSlip }: StudentPaymentSummaryProps) {
  const { formatDate } = useSystemDateFormat();
  const next = useMemo(() => findNextInstallment(courses), [courses]);
  const feeDue = useMemo(() => findFeeBalanceDue(courses, now), [courses, now]);
  const totals = useMemo(() => summarizeAll(courses, now), [courses, now]);

  const nextSlip = next ? slipForInstallment(slips, next.installment.installmentId) : null;
  const feeSlip = feeDue ? slipForFeeBalance(slips, feeDue.course.enrollmentId) : null;
  const nextAwaiting = nextSlip?.status === "PENDING";
  const feeAwaiting = feeSlip?.status === "PENDING";

  const hasSchedule = totals.installmentCount > 0;
  // Something to be "paid up" about: an installment plan, or a course that carries a fee
  const hasFees = hasSchedule || courses.some((c) => c.coursePrice > 0);

  return (
    <div className="space-y-4">
      {/* Next installment: coloured by how soon it is due */}
      {next ? (
        (() => {
          const urgency = getInstallmentUrgency(next.installment, now);
          const style = URGENCY_STYLES[urgency];
          const Icon = style.icon;
          return (
            <section
              aria-label="Next installment"
              className={`relative overflow-hidden rounded-2xl border p-5 pl-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${style.row}`}
            >
              <span aria-hidden="true" className={`absolute left-0 top-0 bottom-0 w-1.5 ${style.bar}`} />
              <div className="flex items-start gap-3.5 min-w-0">
                <div className={`p-2.5 rounded-xl shrink-0 border ${style.badge}`}>
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Next installment</p>
                  <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                    {formatDate(next.installment.dueDate)}
                    <span className={`ml-2 text-sm font-semibold ${style.text}`}>
                      {describeDue(next.installment, now)}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 truncate">
                    {next.course.courseName} · Installment {next.installment.installmentNo}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between md:justify-end gap-5 shrink-0">
                <div className="md:text-right">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Amount due</p>
                  <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatMoney(next.installment.amountDue, symbol)}
                  </p>
                </div>
                {nextAwaiting && nextSlip ? (
                  <span className="flex flex-col items-end gap-1">
                    <AwaitingApprovalPill />
                    <ViewSlipLink slip={nextSlip} onView={onViewSlip} />
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPay({ kind: "installment", course: next.course, installment: next.installment })}
                    className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white text-sm font-semibold px-5 py-2.5 shadow-xs transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                  >
                    <CreditCard className="w-4 h-4" aria-hidden="true" />
                    Pay now
                  </button>
                )}
              </div>
            </section>
          );
        })()
      ) : feeDue ? (
        <section
          aria-label="Course fee due"
          className={`relative overflow-hidden rounded-2xl border p-5 pl-6 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${URGENCY_STYLES.normal.row}`}
        >
          <span aria-hidden="true" className={`absolute left-0 top-0 bottom-0 w-1.5 ${URGENCY_STYLES.normal.bar}`} />
          <div className="flex items-start gap-3.5 min-w-0">
            <div className={`p-2.5 rounded-xl shrink-0 border ${URGENCY_STYLES.normal.badge}`}>
              <CreditCard className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Course fee due</p>
              <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mt-0.5">Remaining course fee</p>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 truncate">{feeDue.course.courseName} · no installment plan</p>
            </div>
          </div>
          <div className="flex items-center justify-between md:justify-end gap-5 shrink-0">
            <div className="md:text-right">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Amount due</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white tabular-nums">{formatMoney(feeDue.amount, symbol)}</p>
            </div>
            {feeAwaiting && feeSlip ? (
              <span className="flex flex-col items-end gap-1">
                <AwaitingApprovalPill />
                <ViewSlipLink slip={feeSlip} onView={onViewSlip} />
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onPay({ kind: "balance", course: feeDue.course, amount: feeDue.amount })}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white text-sm font-semibold px-5 py-2.5 shadow-xs transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
              >
                <CreditCard className="w-4 h-4" aria-hidden="true" />
                Pay now
              </button>
            )}
          </div>
        </section>
      ) : hasFees ? (
        <section
          aria-label="Payment status"
          className={`rounded-2xl border p-5 flex items-center gap-3.5 transition-colors ${URGENCY_STYLES.paid.row}`}
        >
          <div className={`p-2.5 rounded-xl border ${URGENCY_STYLES.paid.badge}`}>
            <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold text-green-900 dark:text-green-200">You&apos;re all paid up</p>
            <p className="text-xs text-green-800/80 dark:text-green-300/80 mt-0.5">Everything owed on your courses has been paid.</p>
          </div>
        </section>
      ) : null}

      <section aria-label="Payment summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total paid" icon={<Wallet className="w-4 h-4" />} chipClass="bg-green-50 dark:bg-green-950/60 text-green-700 dark:text-green-400">
          <p className="text-2xl font-bold text-green-700 dark:text-green-400 tabular-nums">{formatMoney(totals.paid, symbol)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Across {courses.length} course{courses.length === 1 ? "" : "s"}</p>
        </StatCard>

        <StatCard label="Still to pay" icon={<Layers className="w-4 h-4" />} chipClass="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
          <p className="text-2xl font-bold text-slate-900 dark:text-white tabular-nums">{formatMoney(totals.outstanding, symbol)}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {hasSchedule
              ? `${totals.paidInstallmentCount} of ${totals.installmentCount} installments paid`
              : "Remaining course fee"}
          </p>
        </StatCard>

        <StatCard
          label="Overdue"
          icon={<AlertCircle className="w-4 h-4" />}
          chipClass={totals.overdueCount > 0 ? "bg-red-50 dark:bg-rose-950/60 text-red-700 dark:text-rose-400" : "bg-green-50 dark:bg-green-950/60 text-green-700 dark:text-green-400"}
        >
          {totals.overdueCount > 0 ? (
            <>
              <p className="text-2xl font-bold text-red-700 dark:text-rose-400 tabular-nums">
                {formatMoney(totals.overdueAmount, symbol)}
              </p>
              <p className="text-xs text-red-700/90 dark:text-rose-400/90 mt-1">
                {totals.overdueCount} installment{totals.overdueCount === 1 ? "" : "s"} past due
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">None</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Nothing is past its due date</p>
            </>
          )}
        </StatCard>
      </section>
    </div>
  );
}
