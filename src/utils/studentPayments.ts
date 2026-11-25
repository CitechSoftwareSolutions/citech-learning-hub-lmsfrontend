/**
 * Pure helpers for the student Payments page: installment urgency (the
 * red / yellow / normal / green rules) and per-course / overall summaries.
 */
import {
  StudentCoursePayments,
  StudentInstallmentItem,
  StudentSlip,
} from "../lib/student-payments-api";

/** Due today up to this many days ahead → red */
export const URGENT_WITHIN_DAYS = 3;
/** Due after the urgent window, up to this many days ahead → yellow */
export const SOON_WITHIN_DAYS = 7;

export type InstallmentUrgency =
  /** Settled: green */
  | "paid"
  /** Unpaid and past its due date: red */
  | "overdue"
  /** Unpaid, due within 3 days: red */
  | "urgent"
  /** Unpaid, due within a week: yellow */
  | "soon"
  /** Unpaid, due later: normal */
  | "normal";

/** Calendar day (local midnight) of a timestamp, or null when unparseable */
function toLocalDay(input: Date | string): Date | null {
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/**
 * Whole calendar days from today until the due date.
 * 0 = due today, 1 = tomorrow, negative = already past due.
 */
export function calendarDaysUntil(dueDate: string, now: Date = new Date()): number | null {
  const due = toLocalDay(dueDate);
  const today = toLocalDay(now);
  if (!due || !today) return null;
  return Math.round((due.getTime() - today.getTime()) / 86_400_000);
}

type InstallmentLike = Pick<StudentInstallmentItem, "status" | "dueDate">;

export function isPayable(installment: InstallmentLike): boolean {
  return installment.status !== "PAID";
}

export function getInstallmentUrgency(installment: InstallmentLike, now: Date = new Date()): InstallmentUrgency {
  if (installment.status === "PAID") return "paid";

  const days = calendarDaysUntil(installment.dueDate, now);
  if (installment.status === "OVERDUE" || (days !== null && days < 0)) return "overdue";
  if (days === null) return "normal";
  if (days <= URGENT_WITHIN_DAYS) return "urgent";
  if (days <= SOON_WITHIN_DAYS) return "soon";
  return "normal";
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Short human phrase shown beside the colour: "Due in 2 days", "Overdue by 1 day" */
export function describeDue(installment: InstallmentLike, now: Date = new Date()): string {
  if (installment.status === "PAID") return "Paid";

  const days = calendarDaysUntil(installment.dueDate, now);
  if (days === null) return installment.status === "OVERDUE" ? "Overdue" : "Upcoming";
  if (days < 0) return `Overdue by ${plural(-days, "day")}`;
  if (installment.status === "OVERDUE") return "Overdue";
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${plural(days, "day")}`;
}

/* ------------------------------------------------------------------ */
/* Bank slips                                                          */
/* ------------------------------------------------------------------ */

function newestFirst(slips: StudentSlip[]): StudentSlip[] {
  return [...slips].sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
}

/** The most recent slip uploaded for one installment */
export function slipForInstallment(slips: StudentSlip[], installmentId: number): StudentSlip | null {
  return newestFirst(slips.filter((s) => s.installmentId === installmentId))[0] ?? null;
}

/** The most recent slip uploaded for the fee of a course that has no installment plan */
export function slipForFeeBalance(slips: StudentSlip[], enrollmentId: number): StudentSlip | null {
  return newestFirst(slips.filter((s) => s.installmentId === null && s.enrollmentId === enrollmentId))[0] ?? null;
}

/** Slips keyed by the payment they created, for the payment history */
export function slipsByPaymentId(slips: StudentSlip[]): Map<number, StudentSlip> {
  return new Map(slips.map((s) => [s.paymentId, s]));
}

/* ------------------------------------------------------------------ */
/* Summaries                                                           */
/* ------------------------------------------------------------------ */

export interface CoursePaymentSummary {
  /** Money actually received: successful payments only */
  paid: number;
  /** Still to pay: unpaid installments, or price minus paid when there is no schedule */
  outstanding: number;
  installmentCount: number;
  paidInstallmentCount: number;
  overdueCount: number;
  /**
   * What is still owed on a course with NO installment plan (fee minus paid).
   * 0 when the course has a plan: those are paid installment by installment.
   */
  feeBalance: number;
  /** Soonest installment that still has to be paid */
  next: StudentInstallmentItem | null;
  /** 0–100, by installments settled */
  progressPct: number;
}

function sortByDueDate(items: StudentInstallmentItem[]): StudentInstallmentItem[] {
  return [...items].sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
}

export function summarizeCourse(course: StudentCoursePayments, now: Date = new Date()): CoursePaymentSummary {
  const paid = course.payments
    .filter((p) => p.status === "SUCCESS")
    .reduce((sum, p) => sum + p.amount, 0);

  const unpaid = sortByDueDate(course.installments.filter(isPayable));
  const paidInstallmentCount = course.installments.length - unpaid.length;

  const outstanding =
    course.installments.length > 0
      ? unpaid.reduce((sum, i) => sum + i.amountDue, 0)
      : Math.max(0, course.coursePrice - paid);

  return {
    paid,
    outstanding,
    installmentCount: course.installments.length,
    paidInstallmentCount,
    overdueCount: unpaid.filter((i) => getInstallmentUrgency(i, now) === "overdue").length,
    feeBalance: course.installments.length === 0 ? outstanding : 0,
    next: unpaid[0] ?? null,
    progressPct:
      course.installments.length > 0
        ? Math.round((paidInstallmentCount / course.installments.length) * 100)
        : 0,
  };
}

export interface NextInstallment {
  course: StudentCoursePayments;
  installment: StudentInstallmentItem;
}

/** The soonest unpaid installment across every course */
export function findNextInstallment(courses: StudentCoursePayments[]): NextInstallment | null {
  let best: NextInstallment | null = null;
  for (const course of courses) {
    for (const installment of course.installments) {
      if (!isPayable(installment)) continue;
      if (
        !best ||
        new Date(installment.dueDate).getTime() < new Date(best.installment.dueDate).getTime()
      ) {
        best = { course, installment };
      }
    }
  }
  return best;
}

/** The first course that still owes its fee but has no installment plan to pay it through */
export function findFeeBalanceDue(
  courses: StudentCoursePayments[],
  now: Date = new Date()
): { course: StudentCoursePayments; amount: number } | null {
  for (const course of courses) {
    const { feeBalance } = summarizeCourse(course, now);
    if (feeBalance > 0) return { course, amount: feeBalance };
  }
  return null;
}

export interface OverallPaymentSummary {
  paid: number;
  outstanding: number;
  overdueCount: number;
  overdueAmount: number;
  installmentCount: number;
  paidInstallmentCount: number;
}

export function summarizeAll(courses: StudentCoursePayments[], now: Date = new Date()): OverallPaymentSummary {
  const total: OverallPaymentSummary = {
    paid: 0,
    outstanding: 0,
    overdueCount: 0,
    overdueAmount: 0,
    installmentCount: 0,
    paidInstallmentCount: 0,
  };
  for (const course of courses) {
    const s = summarizeCourse(course, now);
    total.paid += s.paid;
    total.outstanding += s.outstanding;
    total.installmentCount += s.installmentCount;
    total.paidInstallmentCount += s.paidInstallmentCount;
    for (const inst of course.installments) {
      if (getInstallmentUrgency(inst, now) === "overdue") {
        total.overdueCount += 1;
        total.overdueAmount += inst.amountDue;
      }
    }
  }
  return total;
}

/** Courses that still owe something first (soonest due date first), settled ones after */
export function sortCoursesForDisplay(courses: StudentCoursePayments[]): StudentCoursePayments[] {
  const nextDue = (course: StudentCoursePayments): number => {
    const unpaid = course.installments.filter(isPayable);
    if (unpaid.length === 0) {
      // No plan but a balance still owed: after dated installments, before settled courses
      return summarizeCourse(course).feeBalance > 0 ? Number.MAX_SAFE_INTEGER - 1 : Number.POSITIVE_INFINITY;
    }
    return Math.min(...unpaid.map((i) => new Date(i.dueDate).getTime()));
  };
  return [...courses].sort((a, b) => nextDue(a) - nextDue(b));
}
