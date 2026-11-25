import {
  BatchFinancialRow,
  BatchSummaryResult,
  OverdueInstallmentRow,
  OverdueListParams,
  OverdueListResult,
  OverdueSummary,
  PaymentApiResponse,
  PaymentDetail,
  PaymentListParams,
  PaymentListResult,
  PaymentMethodOption,
  PaymentRecord,
  PaymentSummaryResponse,
} from "../types/payment.types";
import { apiRequest } from "./api";

function buildQuery(params: PaymentListParams): string {
  const query = new URLSearchParams();
  if (params.page) query.append("page", String(params.page));
  if (params.limit) query.append("limit", String(params.limit));
  if (params.status) query.append("status", params.status);
  if (params.paymentMethod) query.append("paymentMethod", params.paymentMethod);
  if (params.transactionRef) query.append("transactionRef", params.transactionRef);
  if (params.courseId) query.append("courseId", String(params.courseId));
  if (params.batchId) query.append("batchId", String(params.batchId));
  if (params.startDate) query.append("startDate", params.startDate);
  if (params.endDate) query.append("endDate", params.endDate);
  if (params.sortBy) query.append("sortBy", params.sortBy);
  if (params.sortOrder) query.append("sortOrder", params.sortOrder);
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Fetch a single page of payments.
 * Calls GET /api/payments
 */
export async function getPayments(params: PaymentListParams = {}): Promise<PaymentListResult> {
  const response = await apiRequest<PaymentApiResponse<PaymentRecord[]>>(
    `/api/payments${buildQuery(params)}`
  );
  const data = response.data || [];
  return {
    data,
    pagination: response.pagination || {
      total: data.length,
      page: params.page || 1,
      limit: params.limit || data.length || 10,
      totalPages: 1,
    },
  };
}

const ALL_PAYMENTS_PAGE_SIZE = 500;
const ALL_PAYMENTS_MAX_PAGES = 20;

export interface AllPaymentsResult {
  payments: PaymentRecord[];
  /** Total rows the server reports for the query */
  total: number;
  /** True when more rows exist than the page cap allowed us to load */
  truncated: boolean;
}

/**
 * Fetch every payment matching the query by walking the paginated endpoint.
 * The backend exposes no aggregate endpoint, so charts, stat cards and reports
 * are computed from this full in-range dataset.
 * Loads at most ALL_PAYMENTS_MAX_PAGES × ALL_PAYMENTS_PAGE_SIZE rows (newest first).
 */
export async function getAllPayments(
  params: Omit<PaymentListParams, "page" | "limit" | "sortBy" | "sortOrder"> = {}
): Promise<AllPaymentsResult> {
  const base: PaymentListParams = {
    ...params,
    limit: ALL_PAYMENTS_PAGE_SIZE,
    sortBy: "paidAt",
    sortOrder: "desc",
  };

  const first = await getPayments({ ...base, page: 1 });
  const payments: PaymentRecord[] = [...first.data];
  const totalPages = Math.min(first.pagination.totalPages, ALL_PAYMENTS_MAX_PAGES);

  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, i) => getPayments({ ...base, page: i + 2 }))
    );
    for (const page of rest) payments.push(...page.data);
  }

  return {
    payments,
    total: first.pagination.total,
    truncated: first.pagination.totalPages > ALL_PAYMENTS_MAX_PAGES,
  };
}

/**
 * Fetch one payment with its enrollment and the installments it settled.
 * Calls GET /api/payments/:id
 */
export async function getPaymentById(paymentId: number): Promise<PaymentDetail> {
  const response = await apiRequest<PaymentApiResponse<PaymentDetail>>(
    `/api/payments/${paymentId}`
  );
  return response.data;
}

/**
 * Payment methods for the filter: the standard set plus any already recorded.
 * Calls GET /api/payments/methods
 */
export async function getPaymentMethods(): Promise<PaymentMethodOption[]> {
  const response = await apiRequest<PaymentApiResponse<PaymentMethodOption[]>>("/api/payments/methods");
  return response.data || [];
}

/**
 * Collected money plus upcoming / overdue installments as of today,
 * optionally limited to one course and/or batch.
 * Calls GET /api/payments/summary
 */
export async function getPaymentSummary(
  scope: { courseId?: number; batchId?: number } = {}
): Promise<PaymentSummaryResponse> {
  const query = new URLSearchParams();
  if (scope.courseId) query.append("courseId", String(scope.courseId));
  if (scope.batchId) query.append("batchId", String(scope.batchId));
  const qs = query.toString();
  const response = await apiRequest<PaymentApiResponse<PaymentSummaryResponse>>(
    `/api/payments/summary${qs ? `?${qs}` : ""}`
  );
  return response.data;
}

/**
 * One financial row per batch (students, collected in the period, upcoming and overdue).
 * Calls GET /api/payments/batch-summary
 */
export async function getBatchSummary(
  params: { courseId?: number; startDate?: string; endDate?: string } = {}
): Promise<BatchSummaryResult> {
  const query = new URLSearchParams();
  if (params.courseId) query.append("courseId", String(params.courseId));
  if (params.startDate) query.append("startDate", params.startDate);
  if (params.endDate) query.append("endDate", params.endDate);
  const qs = query.toString();
  const response = await apiRequest<PaymentApiResponse<BatchFinancialRow[]> & { meta?: BatchSummaryResult["meta"] }>(
    `/api/payments/batch-summary${qs ? `?${qs}` : ""}`
  );
  return {
    batches: response.data || [],
    meta: response.meta ?? {
      asOf: new Date().toISOString(),
      courseId: params.courseId ?? null,
      startDate: params.startDate ?? null,
      endDate: params.endDate ?? null,
    },
  };
}

/**
 * Overdue installments across all students (flagged OVERDUE, or still UNPAID
 * past their due date) — one row per installment, for the admin "who owes
 * what" view. Calls GET /api/payments/overdue
 */
export async function getOverdueInstallments(params: OverdueListParams = {}): Promise<OverdueListResult> {
  const query = new URLSearchParams();
  if (params.page) query.append("page", String(params.page));
  if (params.limit) query.append("limit", String(params.limit));
  if (params.courseId) query.append("courseId", String(params.courseId));
  if (params.batchId) query.append("batchId", String(params.batchId));
  if (params.search) query.append("search", params.search);
  if (params.sortBy) query.append("sortBy", params.sortBy);
  if (params.sortOrder) query.append("sortOrder", params.sortOrder);
  const qs = query.toString();

  const response = await apiRequest<
    PaymentApiResponse<OverdueInstallmentRow[]> & { summary?: OverdueSummary }
  >(`/api/payments/overdue${qs ? `?${qs}` : ""}`);
  const data = response.data || [];

  return {
    installments: data,
    summary:
      response.summary ?? {
        asOf: new Date().toISOString(),
        totalOverdueAmount: 0,
        totalOverdueInstallments: data.length,
        studentsAffected: 0,
      },
    pagination: response.pagination || {
      total: data.length,
      page: params.page || 1,
      limit: params.limit || data.length || 20,
      totalPages: 1,
    },
  };
}

// ── Payment extensions ─────────────────────────────────────────────────────

/** Either a calendar date ("2026-10-28") or a number of days from today */
export interface ExtensionInput {
  dueDate?: string;
  days?: number;
  note?: string;
}

export interface ExtendedInstallment {
  installmentId: number;
  installmentNo: number;
  courseName: string | null;
  amountDue: number;
  status: string;
  dueDate: string;
  originalDueDate: string | null;
  extendedAt: string | null;
  extensionNote: string | null;
}

export interface ReopenResult {
  studentId: number;
  dueDate: string;
  extendedCount: number;
}

/** Calls PATCH /api/payments/installments/:id/extend */
export async function extendInstallment(installmentId: number, input: ExtensionInput): Promise<ExtendedInstallment> {
  const response = await apiRequest<PaymentApiResponse<ExtendedInstallment>>(
    `/api/payments/installments/${installmentId}/extend`,
    { method: "PATCH", body: JSON.stringify(input) }
  );
  return response.data;
}

/** Calls POST /api/payments/students/:id/extend-overdue: reopens the LMS for a student locked by overdue installments */
export async function extendStudentOverdue(studentId: number, input: ExtensionInput): Promise<ReopenResult> {
  const response = await apiRequest<PaymentApiResponse<ReopenResult>>(
    `/api/payments/students/${studentId}/extend-overdue`,
    { method: "POST", body: JSON.stringify(input) }
  );
  return response.data;
}

export interface EventRevenueTotal {
  amount: number;
  count: number;
}

export interface EventRevenueRow {
  kind: "WORKSHOP" | "MOCK_EXAM";
  eventId: number;
  title: string;
  revenue: number;
  bookings: number;
}

export interface EventRevenue {
  period: { workshops: EventRevenueTotal; mockExams: EventRevenueTotal; total: EventRevenueTotal };
  allTime: { workshops: EventRevenueTotal; mockExams: EventRevenueTotal; total: EventRevenueTotal };
  events: EventRevenueRow[];
  /** The same money as one finance payment row per paid booking */
  payments: PaymentRecord[];
}

/**
 * What workshops and mock exams earned in a date range (they are paid through their own bookings,
 * not through course payments).
 * Calls GET /api/payments/events
 */
export async function getEventRevenue(params: { startDate?: string; endDate?: string } = {}): Promise<EventRevenue> {
  const query = new URLSearchParams();
  if (params.startDate) query.append("startDate", params.startDate);
  if (params.endDate) query.append("endDate", params.endDate);
  const qs = query.toString();
  const response = await apiRequest<PaymentApiResponse<EventRevenue>>(`/api/payments/events${qs ? `?${qs}` : ""}`);
  return response.data;
}
