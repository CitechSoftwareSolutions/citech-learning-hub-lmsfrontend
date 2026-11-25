"use client";

import React from "react";
import { CreditCard } from "lucide-react";
import { StudentInstallmentItem, StudentSlip } from "../../lib/student-payments-api";
import { describeDue, getInstallmentUrgency, isPayable, slipForInstallment } from "../../utils/studentPayments";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { URGENCY_STYLES } from "./UrgencyBadge";
import { AwaitingApprovalPill, RejectedSlipNote, ViewSlipLink } from "./SlipStatus";

interface InstallmentTimelineProps {
  installments: StudentInstallmentItem[];
  courseName: string;
  /** An installment's settling payment id -> when it was paid */
  paidOnByPaymentId: Map<number, string>;
  /** Every bank slip the student has uploaded; matched here by installment */
  slips: StudentSlip[];
  now: Date;
  symbol: string;
  onPay: (installment: StudentInstallmentItem) => void;
  onViewSlip: (slip: StudentSlip) => void;
}

export function InstallmentTimeline({
  installments,
  courseName,
  paidOnByPaymentId,
  slips,
  now,
  symbol,
  onPay,
  onViewSlip,
}: InstallmentTimelineProps) {
  const { formatDate } = useSystemDateFormat();

  // The first unpaid installment is the one to pay next; it gets a highlighted ring
  const nextPayableId = installments.find(isPayable)?.installmentId ?? null;

  return (
    <ol className="space-y-0">
      {installments.map((installment, idx) => {
        const urgency = getInstallmentUrgency(installment, now);
        const style = URGENCY_STYLES[urgency];
        const Icon = style.icon;
        const isLast = idx === installments.length - 1;
        const paid = installment.status === "PAID";
        const isNext = installment.installmentId === nextPayableId;

        const paidOn = paid && installment.paymentId ? paidOnByPaymentId.get(installment.paymentId) ?? null : null;
        const slip = slipForInstallment(slips, installment.installmentId);
        const payable = isPayable(installment);
        const awaitingApproval = payable && slip?.status === "PENDING";
        const rejected = payable && slip?.status === "REJECTED";

        return (
          <li key={installment.installmentId} className="relative flex gap-4">
            {/* Node + connecting line */}
            <div className="flex flex-col items-center shrink-0">
              <span
                className={`relative z-10 w-9 h-9 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
                  paid
                    ? "bg-green-500 dark:bg-green-500 border-green-500 dark:border-green-500 text-white"
                    : `bg-white dark:bg-slate-900 ${style.text} ${
                        urgency === "overdue" || urgency === "urgent"
                          ? "border-red-400 dark:border-rose-500"
                          : urgency === "soon"
                          ? "border-yellow-400 dark:border-amber-500"
                          : "border-slate-300 dark:border-slate-600"
                      }`
                } ${isNext ? "ring-4 ring-offset-1 ring-brand-100 dark:ring-brand-900/50" : ""}`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
              </span>
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`w-0.5 flex-1 min-h-7 transition-colors ${
                    paid ? "bg-green-500 dark:bg-green-500" : "bg-slate-200 dark:bg-slate-700"
                  }`}
                />
              )}
            </div>

            {/* Card content */}
            <div className={`flex-1 min-w-0 ${isLast ? "pb-0" : "pb-5"}`}>
              <div
                className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-xl border p-3.5 transition-colors ${
                  isNext ? "border-brand-300 dark:border-brand-700 bg-brand-50/40 dark:bg-brand-950/20" : style.row
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    Installment {installment.installmentNo}
                    {installment.planName ? (
                      <span className="font-normal text-slate-500 dark:text-slate-400"> · {installment.planName}</span>
                    ) : null}
                    {isNext && (
                      <span className="ml-2 inline-block align-middle text-[10px] font-bold uppercase tracking-wider text-brand-700 dark:text-brand-400">
                        Pay next
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Due <span className="font-semibold text-slate-800 dark:text-slate-200">{formatDate(installment.dueDate)}</span>
                    {paidOn ? <span className="text-slate-500 dark:text-slate-400"> · Paid on {formatDate(paidOn)}</span> : null}
                    <span className={`ml-2 font-medium ${style.text}`}>· {describeDue(installment, now)}</span>
                  </p>
                  {rejected && slip && <RejectedSlipNote slip={slip} />}
                </div>

                <div className="flex flex-wrap items-center justify-between sm:justify-end gap-x-4 gap-y-2 shrink-0">
                  <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatMoney(installment.amountDue, symbol)}
                  </span>
                  {awaitingApproval && slip ? (
                    <span className="flex flex-col items-end gap-1">
                      <AwaitingApprovalPill />
                      <ViewSlipLink slip={slip} onView={onViewSlip} />
                    </span>
                  ) : (
                    payable && (
                      <button
                        type="button"
                        onClick={() => onPay(installment)}
                        aria-label={`Pay installment ${installment.installmentNo} of ${courseName}`}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 active:bg-brand-800 text-white text-xs font-semibold px-3.5 py-2 shadow-xs transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
                      >
                        <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                        Pay now
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
