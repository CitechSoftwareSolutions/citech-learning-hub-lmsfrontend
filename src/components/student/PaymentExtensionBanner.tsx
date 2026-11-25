"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CalendarClock, X } from "lucide-react";
import type { PaymentExtensionNotice } from "@/lib/student-payments-api";
import { useSystemDateFormat } from "@/lib/date-utils";

/**
 * Shown to a student whose payment deadline an admin has extended, so they know
 * the date they now have to pay by. Dismissible for the visit.
 */
export function PaymentExtensionBanner({ extensions }: { extensions: PaymentExtensionNotice[] }) {
  const { formatDate } = useSystemDateFormat();
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || extensions.length === 0) return null;

  return (
    <div role="status" className="border-b border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-2.5 flex items-start gap-3 text-xs">
        <CalendarClock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1 text-amber-900 dark:text-amber-200 space-y-0.5">
          {extensions.map((e) => (
            <p key={e.installmentId}>
              Your payment deadline{e.courseName ? ` for ${e.courseName}` : ""} (installment {e.installmentNo}) has been
              extended to <strong>{formatDate(e.dueDate)}</strong>. Please pay before then to keep your access.
            </p>
          ))}
          <Link href="/student/payments" className="inline-block font-semibold underline underline-offset-2">
            Go to payments
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="p-1 rounded-md text-amber-700 hover:bg-amber-100 dark:hover:bg-amber-900/40 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
