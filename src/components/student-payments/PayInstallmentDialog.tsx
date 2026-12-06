"use client";

import React, { useState } from "react";
import { describeDue, getInstallmentUrgency } from "../../utils/studentPayments";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { Modal } from "../ui/Modal";
import { BankDetailsCard } from "../payments/BankDetailsCard";
import { UrgencyBadge } from "./UrgencyBadge";
import { SlipUploadForm } from "./SlipUploadForm";
import { PayTarget, payTargetAmount } from "./payTarget";

interface PayInstallmentDialogProps {
  studentId: number;
  target: PayTarget;
  now: Date;
  symbol: string;
  onClose: () => void;
  /** Kept for callers; card payment is switched off, so it is never called */
  onPaid?: (message?: string) => void;
  /** A bank slip was uploaded; the payment now waits for an administrator */
  onSlipUploaded: (message: string) => void;
}

/**
 * Pay an installment or a course fee by bank transfer: the bank details, then upload the
 * slip (approved by an administrator). Mount it with a `key` per target (see payTargetKey)
 * so its state resets for each one.
 */
export function PayInstallmentDialog({
  studentId,
  target,
  now,
  symbol,
  onClose,
  onSlipUploaded,
}: PayInstallmentDialogProps) {
  const { formatDate } = useSystemDateFormat();
  const [slipBusy, setSlipBusy] = useState(false);

  const { course } = target;
  const isBalance = target.kind === "balance";
  const amount = payTargetAmount(target);
  const amountLabel = formatMoney(amount, symbol);
  const isBusy = slipBusy;

  return (
    <Modal
      isOpen
      onClose={isBusy ? () => undefined : onClose}
      title={isBalance ? "Pay course fee" : "Pay installment"}
      subtitle={course.courseName}
      maxWidth="md"
    >
      <div className="space-y-5">
        <dl className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 divide-y divide-slate-200/70 dark:divide-slate-800 text-sm transition-colors">
          {target.kind === "installment" ? (
            <>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-slate-500 dark:text-slate-400">Installment</dt>
                <dd className="font-semibold text-slate-900 dark:text-white">
                  #{target.installment.installmentNo}
                  {target.installment.planName ? (
                    <span className="font-normal text-slate-500 dark:text-slate-400"> · {target.installment.planName}</span>
                  ) : null}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <dt className="text-slate-500 dark:text-slate-400">Due date</dt>
                <dd className="flex flex-wrap items-center justify-end gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">{formatDate(target.installment.dueDate)}</span>
                  <UrgencyBadge
                    urgency={getInstallmentUrgency(target.installment, now)}
                    label={describeDue(target.installment, now)}
                  />
                </dd>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <dt className="text-slate-500 dark:text-slate-400">Paying</dt>
              <dd className="font-semibold text-slate-900 dark:text-white">Remaining course fee</dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 px-4 py-3">
            <dt className="text-slate-500 dark:text-slate-400">Amount to pay</dt>
            <dd className="text-lg font-bold text-slate-900 dark:text-white tabular-nums">{amountLabel}</dd>
          </div>
        </dl>

        <BankDetailsCard amountLabel={amountLabel} />

        <SlipUploadForm
          studentId={studentId}
          target={target}
          amountLabel={amountLabel}
          onSubmitted={onSlipUploaded}
          onCancel={onClose}
          onBusyChange={setSlipBusy}
        />
      </div>
    </Modal>
  );
}
