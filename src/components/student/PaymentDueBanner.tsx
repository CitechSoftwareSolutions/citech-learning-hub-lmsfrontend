"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BellRing, X } from "lucide-react";
import type { UpcomingInstallmentNotice } from "@/lib/student-payments-api";
import { useSystemDateFormat } from "@/lib/date-utils";

/**
 * Warns a student, on every LMS page, that an installment is due soon. Once it is overdue the
 * LMS is paused until it is paid, so this comes first. Dismissible for the visit.
 */
export function PaymentDueBanner({ items }: { items: UpcomingInstallmentNotice[] }) {
  const { formatDate } = useSystemDateFormat();
  const [dismissed, setDismissed] = useState(false);
  const due = items.filter((i) => !i.slipWaiting);
  if (dismissed || due.length === 0) return null;

  return (
    <div role="alert" className="border-b border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30">
      <div className="mx-auto flex max-w-7xl items-start gap-3 px-4 py-2.5 text-xs sm:px-6">
        <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        <div className="flex-1 space-y-0.5 text-amber-900 dark:text-amber-200">
          {due.map((i) => (
            <p key={i.installmentId}>
              <strong>
                {i.currencyCode} {i.amountDue.toLocaleString("en-US")}
              </strong>{" "}
              for {i.courseName ?? "your course"} (installment {i.installmentNo}) is due{" "}
              {i.daysLeft === 0 ? "today" : i.daysLeft === 1 ? "tomorrow" : `on ${formatDate(i.dueDate)}`}. Pay before then to
              keep your access.
            </p>
          ))}
          <Link href="/student/payments" className="inline-block font-semibold underline underline-offset-2">
            Pay now
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="cursor-pointer rounded-md p-1 text-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/40"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
