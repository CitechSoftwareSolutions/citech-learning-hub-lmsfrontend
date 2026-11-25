"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { PaymentDetail, PaymentInstallmentInfo, PaymentRecord } from "../../types/payment.types";
import { getPaymentById } from "../../services/payment.service";
import {
  formatMoney,
  isEventPayment,
  normalizeMethod,
  paymentRefLabel,
} from "../../utils/paymentAnalytics";
import { useSystemDateFormat } from "../../lib/date-utils";
import { Drawer } from "../ui/Drawer";
import { Button } from "../ui/Button";
import { AlertCircleIcon, ExternalLinkIcon } from "../ui/Icons";
import { PaymentStatusBadge, StatusPill } from "./PaymentStatusBadge";
import { PaymentSourceBadge } from "./PaymentSourceBadge";

interface PaymentDetailDrawerProps {
  payment: PaymentRecord | null;
  symbol: string;
  onClose: () => void;
}

interface DetailResult {
  id: number;
  detail: PaymentDetail | null;
  failed: boolean;
}

function InstallmentBadge({ status }: { status: PaymentInstallmentInfo["status"] }) {
  if (status === "PAID") return <StatusPill tone="green" size="sm">Paid</StatusPill>;
  if (status === "OVERDUE") return <StatusPill tone="rose" size="sm">Overdue</StatusPill>;
  return <StatusPill tone="amber" size="sm">Unpaid</StatusPill>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="mt-1 text-sm text-slate-900 dark:text-white wrap-break-word">{children}</dd>
    </div>
  );
}

export function PaymentDetailDrawer({ payment, symbol, onClose }: PaymentDetailDrawerProps) {
  const { formatDate, formatDateTime } = useSystemDateFormat();
  const isEvent = payment ? isEventPayment(payment) : false;
  // Workshop and mock exam bookings have no row in `payments`, so there is nothing to fetch
  const paymentId = isEvent ? undefined : payment?.paymentId ?? undefined;
  const [result, setResult] = useState<DetailResult | null>(null);

  useEffect(() => {
    if (paymentId === undefined) return;
    let cancelled = false;
    getPaymentById(paymentId)
      .then((detail) => {
        if (!cancelled) setResult({ id: paymentId, detail, failed: false });
      })
      .catch(() => {
        if (!cancelled) setResult({ id: paymentId, detail: null, failed: true });
      });
    return () => {
      cancelled = true;
    };
  }, [paymentId]);

  const isCurrent = result !== null && result.id === paymentId;
  const detail = isCurrent ? result.detail : null;
  const failed = isCurrent && result.failed;
  const isLoading = paymentId !== undefined && !isCurrent;

  // Fall back to the list row while (or if) the detail request is unavailable
  const base = detail ?? payment;
  const enrollment = base?.enrollment;
  const event = base?.event;
  const booking = base?.booking;

  return (
    <Drawer
      isOpen={Boolean(payment)}
      onClose={onClose}
      title="Payment details"
      subtitle={base ? `${paymentRefLabel(base)} · ${base.transactionRef}` : undefined}
      width="lg"
      footer={
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
      }
    >
      {base && enrollment && (
        <>
          <div className="rounded-xl border border-slate-200/90 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50 p-5 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Amount</div>
                <PaymentSourceBadge payment={base} size="md" />
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white mt-1">
                {formatMoney(base.amount, symbol)}
                {base.currencyCode && base.currencyCode !== "LKR" ? (
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400 ml-2">{base.currencyCode}</span>
                ) : null}
              </div>
              {base.discountAmount ? (
                <div className="text-xs text-violet-600 dark:text-violet-400 mt-1">
                  Includes a {formatMoney(base.discountAmount, symbol)} discount
                </div>
              ) : null}
            </div>
            <PaymentStatusBadge status={base.status} />
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
            <Field label="Transaction reference">
              <span className="font-mono text-[13px]">{base.transactionRef}</span>
            </Field>
            <Field label="Payment method">{normalizeMethod(base.paymentMethod)}</Field>
            <Field label="Paid on">{formatDateTime(base.paidAt)}</Field>
            {isEvent ? (
              <Field label="Booking reference">
                <span className="font-mono text-[13px]">{booking?.reference || "—"}</span>
              </Field>
            ) : (
              <Field label="Enrollment">#{base.enrollmentId}</Field>
            )}
          </dl>

          {isEvent ? (
            <>
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {event?.kind === "WORKSHOP" ? "Workshop" : "Mock exam"}
                </h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                  <Field label="Title">{event?.title || "—"}</Field>
                  <Field label="When">{event?.startsAt ? formatDateTime(event.startsAt) : "—"}</Field>
                  <Field label="Venue">{event?.venue || "—"}</Field>
                  <Field label="Seat number">{booking?.slotNumber ?? "—"}</Field>
                </dl>
                <Link
                  href={
                    event?.kind === "WORKSHOP"
                      ? `/admin/workshops/${event.eventId}`
                      : `/admin/mock-exams/${event?.eventId}`
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 hover:underline"
                >
                  Open in {event?.kind === "WORKSHOP" ? "Workshops" : "Mock exams"}
                  <ExternalLinkIcon className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Attendee</h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                  <Field label="Name">{enrollment.studentName || "—"}</Field>
                  <Field label="Email">{enrollment.studentEmail || "—"}</Field>
                  <Field label="Booked from">
                    {booking?.source === "WEBSITE" ? "Public website" : booking?.source === "LMS" ? "LMS portal" : "—"}
                  </Field>
                  <Field label="Category">
                    {event?.kind === "WORKSHOP" ? "Workshop" : "Mock exam"}
                  </Field>
                </dl>
              </div>
            </>
          ) : (
            <>
              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Student</h3>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                  <Field label="Name">{enrollment.studentName || "—"}</Field>
                  <Field label="Student code">{enrollment.studentCode || "—"}</Field>
                  <Field label="Email">{enrollment.studentEmail || "—"}</Field>
                  <Field label="Course &amp; batch">
                    {enrollment.courseName || "—"}
                    {enrollment.batchName ? (
                      <span className="block text-xs text-slate-500 dark:text-slate-400 mt-0.5">{enrollment.batchName}</span>
                    ) : null}
                  </Field>
                </dl>
                {enrollment.studentId ? (
                  <Link
                    href={`/admin/students/${enrollment.studentId}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 hover:underline"
                  >
                    View student profile
                    <ExternalLinkIcon className="w-3.5 h-3.5" />
                  </Link>
                ) : null}
              </div>

              <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Installments settled</h3>

                {isLoading && (
                  <div className="space-y-2 animate-pulse">
                    <div className="h-9 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                    <div className="h-9 bg-slate-100 dark:bg-slate-800 rounded-lg" />
                  </div>
                )}

                {failed && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200/80 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-800 dark:text-amber-300">
                    <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>Could not load the installments this payment covered. The details above are still accurate.</span>
                  </div>
                )}

                {detail && detail.paymentInstallments.length === 0 && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">This payment was not applied to any installment.</p>
                )}

                {detail && detail.paymentInstallments.length > 0 && (
                  <div className="overflow-hidden rounded-lg border border-slate-200/80 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <tr>
                          <th className="py-2 px-3">Installment</th>
                          <th className="py-2 px-3">Due date</th>
                          <th className="py-2 px-3 text-right">Amount due</th>
                          <th className="py-2 px-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                        {detail.paymentInstallments.map((inst) => (
                          <tr key={inst.installmentId}>
                            <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">#{inst.installmentNo}</td>
                            <td className="py-2 px-3">{formatDate(inst.dueDate)}</td>
                            <td className="py-2 px-3 text-right tabular-nums">{formatMoney(inst.amountDue, symbol)}</td>
                            <td className="py-2 px-3">
                              <InstallmentBadge status={inst.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </Drawer>
  );
}
