import React from "react";
import { AlertCircle, Clock3, Eye } from "lucide-react";
import { StudentSlip } from "../../lib/student-payments-api";

/** Shown instead of "Pay now" while an uploaded slip waits for an administrator */
export function AwaitingApprovalPill() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 px-2 py-1 text-[11px] font-semibold text-sky-800 dark:text-sky-300 whitespace-nowrap">
      <Clock3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      Slip awaiting approval
    </span>
  );
}

export function ViewSlipLink({ slip, onView }: { slip: StudentSlip; onView: (slip: StudentSlip) => void }) {
  return (
    <button
      type="button"
      onClick={() => onView(slip)}
      className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 hover:underline cursor-pointer"
    >
      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
      View slip
    </button>
  );
}

/** Why the last slip was refused, so the student knows what to fix */
export function RejectedSlipNote({ slip }: { slip: StudentSlip }) {
  // The admin may or may not end the reason with punctuation
  const reason = slip.reviewNote?.trim().replace(/[.!?\s]+$/, "");
  return (
    <p className="mt-1.5 flex items-start gap-1.5 text-xs text-red-700 dark:text-rose-400">
      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      <span>
        Your last slip was rejected{reason ? `: ${reason}` : ""}. You can upload a new one.
      </span>
    </p>
  );
}
