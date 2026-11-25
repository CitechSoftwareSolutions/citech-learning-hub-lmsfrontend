"use client";

import React, { useState } from "react";
import { AdminSlip, SlipReviewResult } from "../../types/paymentSlip.types";
import { approveSlip, rejectSlip } from "../../services/paymentSlip.service";
import { formatMoney } from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { SlipViewer } from "../common/SlipViewer";
import { Drawer } from "../ui/Drawer";
import { Button } from "../ui/Button";
import { AlertCircleIcon, CheckCircleIcon } from "../ui/Icons";
import { SlipStatusBadge, slipTargetLabel } from "./SlipStatusBadge";

const MAX_NOTE = 500;
const MIN_REASON = 3;

interface SlipReviewDrawerProps {
  slip: AdminSlip | null;
  symbol: string;
  onClose: () => void;
  onReviewed: (result: SlipReviewResult) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900 dark:text-white wrap-break-word">{children}</dd>
    </div>
  );
}

function CountedTextarea({
  id,
  label,
  value,
  onChange,
  placeholder,
  required,
  disabled,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-semibold text-slate-700 dark:text-slate-300">
        {label}
        {required && <span className="text-rose-500 ml-0.5">*</span>}
      </label>
      <textarea
        id={id}
        value={value}
        maxLength={MAX_NOTE}
        rows={3}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 disabled:bg-slate-50 disabled:dark:bg-slate-900"
      />
      <div className="text-[11px] text-slate-400 dark:text-slate-500 text-right tabular-nums">
        {value.length}/{MAX_NOTE}
      </div>
    </div>
  );
}

type Mode = "idle" | "approve" | "reject";

/** The body is keyed by slip id so its form state resets for every slip */
function ReviewBody({
  slip,
  symbol,
  onReviewed,
}: {
  slip: AdminSlip;
  symbol: string;
  onReviewed: (result: SlipReviewResult) => void;
}) {
  const { formatDateTime } = useSystemDateFormat();
  const [mode, setMode] = useState<Mode>("idle");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPending = slip.status === "PENDING";
  const amount = formatMoney(slip.amount, symbol);
  const target = slipTargetLabel(slip);

  const reasonTooShort = reason.trim().length < MIN_REASON;

  const run = async (action: () => Promise<SlipReviewResult>) => {
    setBusy(true);
    setError(null);
    try {
      const result = await action();
      setMode("idle");
      setNote("");
      setReason("");
      onReviewed(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-5 flex items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Amount to record</div>
          <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">{amount}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{target}</div>
        </div>
        <SlipStatusBadge status={slip.status} />
      </div>

      <SlipViewer slipId={slip.slipId} mimeType={slip.mimeType} fileName={slip.fileName} className="h-[50vh]" />

      {slip.studentNote && (
        <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">Note from the student</div>
          <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap wrap-break-word">{slip.studentNote}</p>
        </div>
      )}

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
        <Field label="Student">
          {slip.student.fullName || "—"}
          <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{slip.student.studentCode || "—"}</span>
        </Field>
        <Field label="Contact">
          {slip.student.email || "—"}
          {slip.student.phone ? <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{slip.student.phone}</span> : null}
        </Field>
        <Field label="Course & batch">
          {slip.course.courseName || "—"}
          <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{slip.batch.batchName || "—"}</span>
        </Field>
        <Field label="Paying for">{target}</Field>
        <Field label="Uploaded">{formatDateTime(slip.uploadedAt)}</Field>
        <Field label="Reference">
          <span className="font-mono text-[13px]">{slip.transactionRef}</span>
        </Field>
      </dl>

      {!isPending && (
        <div
          className={`rounded-xl border p-4 text-sm ${
            slip.status === "APPROVED"
              ? "border-green-200 dark:border-green-900/60 bg-green-50/70 dark:bg-green-950/40 text-green-900 dark:text-green-300"
              : "border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-300"
          }`}
        >
          <div className="font-semibold">
            {slip.status === "APPROVED" ? "Approved" : "Rejected"}
            {slip.reviewedBy ? ` by ${slip.reviewedBy.fullName}` : ""}
            {slip.reviewedAt ? ` on ${formatDateTime(slip.reviewedAt)}` : ""}
          </div>
          {slip.reviewNote && (
            <p className="mt-1 whitespace-pre-wrap wrap-break-word">
              {slip.status === "REJECTED" ? "Reason: " : "Note: "}
              {slip.reviewNote}
            </p>
          )}
        </div>
      )}

      {isPending && (
        <section aria-label="Review this slip" className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
          {mode === "idle" && (
            <>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Check the slip against your bank statement. Approving records {amount} as received
                {slip.target === "INSTALLMENT" ? ` and marks ${target.toLowerCase()} as paid` : " towards the course fee"}.
                Rejecting sends your reason to the student so they can upload a new slip.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="primary"
                  onClick={() => setMode("approve")}
                  leftIcon={<CheckCircleIcon className="w-4 h-4" />}
                >
                  Approve payment
                </Button>
                <Button variant="outline" onClick={() => setMode("reject")} className="text-rose-700 dark:text-rose-400 hover:text-rose-800 dark:hover:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                  Reject slip
                </Button>
              </div>
            </>
          )}

          {mode === "approve" && (
            <>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Approve {amount}?</p>
              <CountedTextarea
                id="approve-note"
                label="Note (optional)"
                value={note}
                onChange={setNote}
                placeholder="e.g. Matched on the 20 Sep bank statement"
                disabled={busy}
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <Button variant="primary" isLoading={busy} onClick={() => run(() => approveSlip(slip.slipId, note))}>
                  Confirm approval
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => setMode("idle")}>
                  Cancel
                </Button>
              </div>
            </>
          )}

          {mode === "reject" && (
            <>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">Reject this slip</p>
              <CountedTextarea
                id="reject-reason"
                label="Reason for the student"
                value={reason}
                onChange={setReason}
                placeholder="e.g. The transferred amount does not match the installment"
                required
                disabled={busy}
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  variant="danger"
                  isLoading={busy}
                  disabled={reasonTooShort}
                  onClick={() => run(() => rejectSlip(slip.slipId, reason))}
                >
                  Reject slip
                </Button>
                <Button variant="ghost" disabled={busy} onClick={() => setMode("idle")}>
                  Cancel
                </Button>
              </div>
            </>
          )}

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-800 dark:text-rose-300">
              <AlertCircleIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </section>
      )}
    </>
  );
}

export function SlipReviewDrawer({ slip, symbol, onClose, onReviewed }: SlipReviewDrawerProps) {
  return (
    <Drawer
      isOpen={Boolean(slip)}
      onClose={onClose}
      title="Bank slip"
      subtitle={slip ? `${slip.student.fullName || "Student"} · ${slipTargetLabel(slip)}` : undefined}
      width="xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {slip && <ReviewBody key={slip.slipId} slip={slip} symbol={symbol} onReviewed={onReviewed} />}
    </Drawer>
  );
}
