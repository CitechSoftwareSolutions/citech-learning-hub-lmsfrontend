import { StudentCoursePayments, StudentInstallmentItem } from "../../lib/student-payments-api";

/** What the student is paying: one installment, or the remaining fee of a course with no plan */
export type PayTarget =
  | { kind: "installment"; course: StudentCoursePayments; installment: StudentInstallmentItem }
  | { kind: "balance"; course: StudentCoursePayments; amount: number };

/** A stable key per target, so a dialog's state resets when the target changes */
export function payTargetKey(target: PayTarget): string {
  return target.kind === "installment"
    ? `installment-${target.installment.installmentId}`
    : `balance-${target.course.enrollmentId}`;
}

export function payTargetAmount(target: PayTarget): number {
  return target.kind === "installment" ? target.installment.amountDue : target.amount;
}
