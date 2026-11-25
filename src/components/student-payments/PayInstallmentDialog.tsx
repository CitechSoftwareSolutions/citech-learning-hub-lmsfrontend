"use client";

import React, { useState } from "react";
import { AlertCircle, Info } from "lucide-react";
import {
  OnlinePaymentUnavailableError,
  startEnrollmentPayment,
  startInstallmentPayment,
} from "../../lib/student-payments-api";
import { describeDue, getInstallmentUrgency } from "../../utils/studentPayments";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { SegmentedControl } from "../payments/SegmentedControl";
import { UrgencyBadge } from "./UrgencyBadge";
import { SlipUploadForm } from "./SlipUploadForm";
import { PayTarget, payTargetAmount } from "./payTarget";

interface PayInstallmentDialogProps {
  studentId: number;
  target: PayTarget;
  now: Date;
  symbol: string;
  onClose: () => void;
  /** An online payment finished without leaving the page */
  onPaid: (message?: string) => void;
  /** A bank slip was uploaded; the payment now waits for an administrator */
  onSlipUploaded: (message: string) => void;
}

type Method = "slip" | "online";
type OnlinePhase = "confirm" | "submitting" | "error" | "unavailable";

/** Only follow gateway links that are https (or local http while developing) */
function isSafeCheckoutUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "localhost");
  } catch {
    return false;
  }
}

/**
 * Pay an installment or a course fee: upload a bank slip (approved by an
 * administrator) or pay online. Mount it with a `key` per target (see
 * payTargetKey) so its state resets for each one.
 */
export function PayInstallmentDialog({
  studentId,
  target,
  now,
  symbol,
  onClose,
  onPaid,
  onSlipUploaded,
}: PayInstallmentDialogProps) {
  const { formatDate } = useSystemDateFormat();
  const [method, setMethod] = useState<Method>("slip");
  const [phase, setPhase] = useState<OnlinePhase>("confirm");
  const [errorMessage, setErrorMessage] = useState("");
  const [unavailableMessage, setUnavailableMessage] = useState("");
  const [slipBusy, setSlipBusy] = useState(false);

  const { course } = target;
  const isBalance = target.kind === "balance";
  const amount = payTargetAmount(target);
  const amountLabel = formatMoney(amount, symbol);
  const isBusy = phase === "submitting" || slipBusy;

  const handlePayOnline = async () => {
    setPhase("submitting");
    setErrorMessage("");
    try {
      const result =
        target.kind === "installment"
          ? await startInstallmentPayment(studentId, target.installment.installmentId)
          : await startEnrollmentPayment(studentId, course.enrollmentId);
      if (result.checkoutUrl) {
        if (!isSafeCheckoutUrl(result.checkoutUrl)) {
          throw new Error("The payment page address was not recognised. Please contact support.");
        }
        window.location.assign(result.checkoutUrl);
        return;
      }
      onPaid(result.message);
    } catch (err: unknown) {
      if (err instanceof OnlinePaymentUnavailableError) {
        setUnavailableMessage(err.message);
        setPhase("unavailable");
        return;
      }
      setErrorMessage(err instanceof Error ? err.message : "We couldn't start this payment. Please try again.");
      setPhase("error");
    }
  };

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

        <div className="flex justify-center">
          <SegmentedControl<Method>
            ariaLabel="How would you like to pay?"
            value={method}
            onChange={(value) => {
              if (!isBusy) setMethod(value);
            }}
            options={[
              { value: "slip", label: "Upload bank slip" },
              { value: "online", label: "Pay online" },
            ]}
          />
        </div>

        {method === "slip" ? (
          <SlipUploadForm
            studentId={studentId}
            target={target}
            amountLabel={amountLabel}
            onSubmitted={onSlipUploaded}
            onCancel={onClose}
            onBusyChange={setSlipBusy}
          />
        ) : (
          <>
            {phase === "unavailable" && (
              <div role="status" className="flex items-start gap-2.5 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 p-3.5 text-xs text-sky-900 dark:text-sky-200">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="font-semibold">Online payment isn&apos;t available yet</p>
                  <p className="leading-relaxed">
                    {unavailableMessage && unavailableMessage !== "Online payment is not available yet."
                      ? unavailableMessage
                      : "You can still pay by bank transfer: choose \"Upload bank slip\" above."}
                  </p>
                </div>
              </div>
            )}

            {phase === "error" && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-rose-900 bg-red-50 dark:bg-rose-950/40 p-3.5 text-xs text-red-800 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-rose-400" aria-hidden="true" />
                <p className="leading-relaxed">{errorMessage}</p>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <Button variant="outline" onClick={onClose} disabled={phase === "submitting"}>
                {phase === "unavailable" ? "Close" : "Cancel"}
              </Button>
              {phase !== "unavailable" && (
                <Button variant="primary" onClick={handlePayOnline} isLoading={phase === "submitting"}>
                  {phase === "error" ? "Try again" : `Pay ${amountLabel}`}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
