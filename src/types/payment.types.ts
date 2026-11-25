/**
 * Payment domain types for the admin Payments module.
 * Shapes mirror the backend GET /api/payments and GET /api/payments/:id responses.
 */

export type PaymentStatus = "SUCCESS" | "PENDING" | "FAILED";

/**
 * What the money was for. Course payments come from the `payments` table; workshop and
 * mock exam bookings come from their own booking tables and are merged into the same list.
 */
export type PaymentSource = "COURSE" | "WORKSHOP" | "MOCK_EXAM";

export type InstallmentStatus = "PAID" | "UNPAID" | "OVERDUE";

export interface PaymentEnrollmentSummary {
  enrollmentId: number | null;
  studentId: number | null;
  studentName: string | null;
  studentEmail: string | null;
  studentCode: string | null;
  batchId: number | null;
  batchName: string | null;
  courseId: number | null;
  courseName: string | null;
}

/** The workshop or mock exam a booking paid for */
export interface PaymentEventSummary {
  kind: "WORKSHOP" | "MOCK_EXAM";
  eventId: number;
  title: string;
  /** ISO start time, when the event takes place */
  startsAt: string | null;
  venue: string | null;
}

/** The booking behind an event payment (no enrollment exists for it) */
export interface PaymentBookingSummary {
  bookingId: number;
  reference: string;
  slotNumber: number | null;
  source: "WEBSITE" | "LMS" | null;
}

export interface PaymentRecord {
  /** Stable list key for a booking (`WORKSHOP-12`); course payments use their id */
  id?: string;
  /** Null for a workshop or mock exam booking: it has no row in `payments` */
  paymentId: number | null;
  source?: PaymentSource;
  enrollmentId?: number | null;
  amount: number;
  /** Set on event payments only */
  currencyCode?: string | null;
  paymentMethod: string;
  transactionRef: string;
  status: PaymentStatus;
  paidAt: string;
  discountOfferId: string | null;
  discountAmount: number | null;
  enrollment: PaymentEnrollmentSummary;
  /** Set on workshop / mock exam payments only */
  event?: PaymentEventSummary | null;
  booking?: PaymentBookingSummary | null;
  student?: {
    studentId: number | null;
    studentCode: string | null;
    fullName: string | null;
    email: string | null;
  } | null;
}

export interface PaymentInstallmentInfo {
  installmentId: number;
  installmentNo: number;
  amountDue: number;
  dueDate: string;
  status: InstallmentStatus;
}

export interface PaymentDetail extends PaymentRecord {
  paymentInstallments: PaymentInstallmentInfo[];
}

export interface PaymentPagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaymentListParams {
  page?: number;
  limit?: number;
  status?: PaymentStatus;
  paymentMethod?: string;
  transactionRef?: string;
  courseId?: number;
  batchId?: number;
  /** ISO 8601 timestamp, inclusive lower bound on paidAt */
  startDate?: string;
  /** ISO 8601 timestamp, inclusive upper bound on paidAt */
  endDate?: string;
  sortBy?: "paidAt" | "amount" | "paymentId";
  sortOrder?: "asc" | "desc";
}

export interface PaymentListResult {
  data: PaymentRecord[];
  pagination: PaymentPagination;
}

export interface PaymentApiResponse<T> {
  status: string;
  message?: string;
  data: T;
  pagination?: PaymentPagination;
}

/** Inclusive calendar range, both ends as local YYYY-MM-DD */
export interface DateRange {
  from: string;
  to: string;
}

export type RangePreset = "today" | "7d" | "30d" | "month" | "90d" | "year" | "custom";

/** The active date filter: which preset is highlighted, plus the resolved days */
export interface RangeState extends DateRange {
  preset: RangePreset;
}

export type PaymentStatusFilter = "ALL" | PaymentStatus;

/** Which kind of payment the list is showing */
export type PaymentSourceFilter = "ALL" | PaymentSource;

export type TrendGranularity = "day" | "month";

export type TrendChartType = "bar" | "line";

export interface TrendPoint {
  /** YYYY-MM-DD for days, YYYY-MM for months */
  key: string;
  /** Short axis label */
  label: string;
  /** Long tooltip / table label */
  fullLabel: string;
  amount: number;
  count: number;
}

export interface PaymentKpis {
  collected: number;
  successCount: number;
  averagePayment: number;
  largestPayment: number;
  pendingCount: number;
  pendingAmount: number;
  failedCount: number;
  failedAmount: number;
  totalCount: number;
  /** 0–100, successful ÷ all records; null when there are no records */
  successRate: number | null;
  discountTotal: number;
  discountCount: number;
}

export interface BreakdownItem {
  key: string;
  label: string;
  amount: number;
  count: number;
}

export interface OutstandingSnapshot {
  collectedAllTime: number;
  upcomingAmount: number;
  upcomingCount: number;
  overdueAmount: number;
  overdueCount: number;
}

/** A choice in a filter dropdown */
export interface FilterOption {
  value: string;
  label: string;
}

/** GET /api/payments/methods */
export interface PaymentMethodOption {
  value: string;
  label: string;
  /** How many recorded payments used this method */
  count: number;
  isStandard: boolean;
}

/** GET /api/payments/summary: collected money plus upcoming / overdue installments as of now */
export interface PaymentSummaryResponse {
  scope: { courseId: number | null; batchId: number | null };
  asOf: string;
  collected: { amount: number; count: number };
  upcoming: { amount: number; count: number };
  overdue: { amount: number; count: number };
}

/** GET /api/payments/batch-summary: one row per batch */
export interface BatchFinancialRow {
  batchId: number;
  batchName: string;
  batchType: string | null;
  batchStatus: string;
  courseId: number;
  courseName: string | null;
  enrolledStudents: number;
  /** Successful payments inside the requested period */
  collectedAmount: number;
  successfulPayments: number;
  pendingPayments: number;
  failedPayments: number;
  discountAmount: number;
  /** Installment snapshots as of today (not period-limited) */
  upcomingAmount: number;
  upcomingCount: number;
  overdueAmount: number;
  overdueCount: number;
  studentsOverdue: number;
}

export interface BatchSummaryResult {
  batches: BatchFinancialRow[];
  meta: {
    asOf: string;
    courseId: number | null;
    startDate: string | null;
    endDate: string | null;
  };
}

/** GET /api/payments/overdue: one row per overdue installment */
export interface OverdueInstallmentRow {
  installmentId: number;
  installmentNo: number;
  amountDue: number;
  dueDate: string;
  status: InstallmentStatus;
  daysOverdue: number;
  enrollmentId: number;
  studentId: number;
  studentName: string | null;
  studentCode: string | null;
  studentEmail: string | null;
  studentPhone: string | null;
  batchId: number | null;
  batchName: string | null;
  courseId: number | null;
  courseName: string | null;
}

export interface OverdueSummary {
  asOf: string;
  totalOverdueAmount: number;
  totalOverdueInstallments: number;
  studentsAffected: number;
}

export interface OverdueListParams {
  page?: number;
  limit?: number;
  courseId?: number;
  batchId?: number;
  /** Matches a student's name or student code */
  search?: string;
  sortBy?: "dueDate" | "amountDue";
  sortOrder?: "asc" | "desc";
}

export interface OverdueListResult {
  installments: OverdueInstallmentRow[];
  summary: OverdueSummary;
  pagination: PaymentPagination;
}
