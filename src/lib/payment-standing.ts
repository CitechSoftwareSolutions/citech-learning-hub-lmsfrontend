import type { EnrollmentDetail } from "@/lib/student-api";

export interface PaymentStanding {
  /** OVERDUE locks the student out of the LMS; EXTENDED means an admin gave them more time */
  state: "OK" | "OVERDUE" | "EXTENDED";
  overdueCount: number;
  overdueAmount: number;
  currencyCode: string | null;
  /** Earliest due date among the overdue installments */
  overdueSince: string | null;
  /** Latest deadline among installments still within an admin's extension */
  extendedUntil: string | null;
}

/**
 * A student's payment standing, worked out the same way the backend decides the
 * LMS lock: an installment that is unpaid and past its due date is overdue.
 * Overdue wins over extended when a student has both.
 */
export function getPaymentStanding(enrollments: EnrollmentDetail[] | undefined, now: number): PaymentStanding {
  let overdueCount = 0;
  let overdueAmount = 0;
  let currencyCode: string | null = null;
  let overdueSince: string | null = null;
  let extendedUntil: string | null = null;

  for (const enrollment of enrollments ?? []) {
    for (const inst of enrollment.paymentInstallments ?? []) {
      if (inst.status === "PAID") continue;
      const due = new Date(inst.dueDate).getTime();
      if (Number.isNaN(due)) continue;

      if (due < now) {
        overdueCount += 1;
        overdueAmount += Number(inst.amountDue) || 0;
        currencyCode = currencyCode ?? enrollment.batch?.course?.currencyCode ?? null;
        if (!overdueSince || due < new Date(overdueSince).getTime()) overdueSince = inst.dueDate;
      } else if (inst.extendedAt && (!extendedUntil || due > new Date(extendedUntil).getTime())) {
        extendedUntil = inst.dueDate;
      }
    }
  }

  const state = overdueCount > 0 ? "OVERDUE" : extendedUntil ? "EXTENDED" : "OK";
  return { state, overdueCount, overdueAmount, currencyCode, overdueSince, extendedUntil };
}
