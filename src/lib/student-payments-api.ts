import { API_BASE, authFetch } from "./auth-api";

export type StudentPaymentStatus = "SUCCESS" | "PENDING" | "FAILED";
export type StudentInstallmentStatus = "PAID" | "UNPAID" | "OVERDUE";

export interface StudentPaymentItem {
  paymentId: number;
  amount: number;
  paymentMethod: string;
  transactionRef: string;
  status: StudentPaymentStatus;
  paidAt: string;
}

export interface StudentInstallmentItem {
  installmentId: number;
  installmentNo: number;
  dueDate: string;
  amountDue: number;
  status: StudentInstallmentStatus;
  /** The payment that settled this installment, when paid */
  paymentId: number | null;
  planName: string | null;
}

/** One enrollment: a course (in a batch) with its payments and installment schedule */
export interface StudentCoursePayments {
  enrollmentId: number;
  courseId: number | null;
  courseName: string;
  batchName: string | null;
  coursePrice: number;
  payments: StudentPaymentItem[];
  installments: StudentInstallmentItem[];
}

export interface StudentPaymentsData {
  courses: StudentCoursePayments[];
}

/* ------------------------------------------------------------------ */
/* Mapping                                                             */
/* ------------------------------------------------------------------ */

interface RawPayment {
  paymentId: number;
  amount: string | number;
  paymentMethod: string | null;
  transactionRef: string;
  status: StudentPaymentStatus;
  paidAt: string;
}

interface RawInstallment {
  installmentId: number;
  installmentNo: number;
  dueDate: string;
  amountDue: string | number;
  status: StudentInstallmentStatus;
  paymentId?: number | null;
  plan?: { planName?: string | null } | null;
}

interface RawEnrollment {
  enrollmentId: number;
  batch?: {
    batchName?: string | null;
    courseId?: number | null;
    course?: {
      courseId?: number;
      courseName?: string | null;
      price?: string | number | null;
    } | null;
  } | null;
  payments?: RawPayment[] | null;
  paymentInstallments?: RawInstallment[] | null;
}

function toNumber(value: unknown): number {
  const n = typeof value === "number" ? value : parseFloat(String(value));
  return Number.isFinite(n) ? n : 0;
}

function mapEnrollment(raw: RawEnrollment): StudentCoursePayments {
  const course = raw.batch?.course;
  return {
    enrollmentId: raw.enrollmentId,
    courseId: course?.courseId ?? raw.batch?.courseId ?? null,
    courseName: course?.courseName?.trim() || "Course",
    batchName: raw.batch?.batchName ?? null,
    coursePrice: toNumber(course?.price),
    payments: (raw.payments ?? [])
      .map((p) => ({
        paymentId: p.paymentId,
        amount: toNumber(p.amount),
        paymentMethod: (p.paymentMethod || "").trim() || "Unspecified",
        transactionRef: p.transactionRef,
        status: p.status,
        paidAt: p.paidAt,
      }))
      .sort((a, b) => new Date(b.paidAt).getTime() - new Date(a.paidAt).getTime()),
    installments: (raw.paymentInstallments ?? [])
      .map((i) => ({
        installmentId: i.installmentId,
        installmentNo: i.installmentNo,
        dueDate: i.dueDate,
        amountDue: toNumber(i.amountDue),
        status: i.status,
        paymentId: i.paymentId ?? null,
        planName: i.plan?.planName ?? null,
      }))
      .sort((a, b) => a.installmentNo - b.installmentNo),
  };
}

/* ------------------------------------------------------------------ */
/* Requests                                                            */
/* ------------------------------------------------------------------ */

/**
 * Load the signed-in student's enrollments with payment history and installments.
 * Uses GET /api/students/:id, which a student may call for their own record.
 */
export async function fetchStudentPayments(studentId: number): Promise<StudentPaymentsData> {
  const res = await authFetch(`${API_BASE}/students/${studentId}?_t=${Date.now()}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to load your payments");
  }

  const enrollments: RawEnrollment[] = json.data?.enrollments ?? [];
  return { courses: enrollments.map(mapEnrollment) };
}

/* ------------------------------------------------------------------ */
/* Bank slips                                                          */
/* ------------------------------------------------------------------ */

export type StudentSlipStatus = "PENDING" | "APPROVED" | "REJECTED";

/** A bank-transfer slip the student uploaded, with its review outcome */
export interface StudentSlip {
  slipId: number;
  paymentId: number;
  enrollmentId: number;
  /** The installment it pays; null when it pays a course fee that has no installment plan */
  installmentId: number | null;
  target: "INSTALLMENT" | "COURSE_FEE";
  installmentNo: number | null;
  status: StudentSlipStatus;
  amount: number;
  fileName: string;
  mimeType: string;
  fileSize: number;
  studentNote: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
  /** The admin's reason when a slip is rejected */
  reviewNote: string | null;
  courseName: string | null;
  batchName: string | null;
}

/** Accepted slip formats (the server checks the real file contents as well) */
export const SLIP_ACCEPT = "image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf";
export const SLIP_MAX_BYTES = 8 * 1024 * 1024;
export const SLIP_NOTE_MAX_LENGTH = 500;

const SLIP_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const SLIP_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];

/**
 * Friendly pre-check before uploading. Some phones report an empty file type,
 * so the extension is accepted too. Returns a message, or null when fine.
 */
export function validateSlipFile(file: File): string | null {
  if (file.size === 0) return "That file is empty. Please choose your slip again.";
  if (file.size > SLIP_MAX_BYTES) {
    return `That file is too large. Please choose one under ${SLIP_MAX_BYTES / (1024 * 1024)}MB.`;
  }
  const name = file.name.toLowerCase();
  const typeOk = SLIP_MIME_TYPES.includes(file.type) || (file.type === "" && SLIP_EXTENSIONS.some((e) => name.endsWith(e)));
  const extOk = SLIP_EXTENSIONS.some((e) => name.endsWith(e));
  if (!typeOk || !extOk) return "Please upload a JPG, PNG, WEBP or PDF file.";
  return null;
}

/**
 * The signed-in student's uploaded slips, newest first.
 * Calls GET /api/students/:id/payment-slips
 */
export async function fetchStudentSlips(studentId: number): Promise<StudentSlip[]> {
  const res = await authFetch(`${API_BASE}/students/${studentId}/payment-slips?_t=${Date.now()}`, {
    cache: "no-store",
  });
  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to load your bank slips");
  }
  return (json.data ?? []) as StudentSlip[];
}

export interface UploadSlipInput {
  /** Pay one installment... */
  installmentId?: number;
  /** ...or the remaining fee of a course with no installment plan */
  enrollmentId?: number;
  file: File;
  note?: string;
}

/**
 * Upload a bank slip. The payment it belongs to stays pending until an
 * administrator approves it.
 * Calls POST /api/students/:id/payment-slips (multipart, field "slip")
 */
export async function uploadPaymentSlip(studentId: number, input: UploadSlipInput): Promise<StudentSlip> {
  const form = new FormData();
  form.append("slip", input.file);
  if (input.installmentId !== undefined) form.append("installmentId", String(input.installmentId));
  if (input.enrollmentId !== undefined) form.append("enrollmentId", String(input.enrollmentId));
  if (input.note && input.note.trim()) form.append("note", input.note.trim());

  const res = await authFetch(`${API_BASE}/students/${studentId}/payment-slips`, {
    method: "POST",
    body: form,
  });

  let json: { success?: boolean; message?: string; data?: StudentSlip } | null = null;
  try {
    json = await res.json();
  } catch {
    /* not JSON */
  }
  if (!res.ok || !json || json.success === false || !json.data) {
    throw new Error(json?.message || "We couldn't upload your slip. Please try again.");
  }
  return json.data;
}

/** Thrown when the server does not offer online installment payment (yet) */
export class OnlinePaymentUnavailableError extends Error {
  constructor(message = "Online payment is not available yet.") {
    super(message);
    this.name = "OnlinePaymentUnavailableError";
  }
}

export interface StartPaymentResult {
  /** Present when payment continues on a hosted checkout page */
  checkoutUrl?: string;
  message?: string;
}

/**
 * Begin paying one installment (POST /api/students/:studentId/installments/:installmentId/pay)
 * or, for a course with no installment plan, its remaining fee
 * (POST /api/students/:studentId/enrollments/:enrollmentId/pay).
 *
 * Both answer the same way:
 *   201 → { success: true, message, data: { paymentId, transactionRef, status, completed, checkoutUrl? } }
 * With a checkoutUrl the browser continues on the gateway's hosted page; without
 * one the payment is already complete (completed: true).
 *
 * "Not available" (HTTP 501 because no gateway is configured, or a missing route)
 * is reported as OnlinePaymentUnavailableError so the UI can explain it instead
 * of showing a raw failure.
 */
export async function startInstallmentPayment(
  studentId: number,
  installmentId: number
): Promise<StartPaymentResult> {
  return postPayment(`${API_BASE}/students/${studentId}/installments/${installmentId}/pay`);
}

/** Pay the remaining course fee of an enrollment that has no installment plan */
export async function startEnrollmentPayment(
  studentId: number,
  enrollmentId: number
): Promise<StartPaymentResult> {
  return postPayment(`${API_BASE}/students/${studentId}/enrollments/${enrollmentId}/pay`);
}

async function postPayment(url: string): Promise<StartPaymentResult> {
  const res = await authFetch(url, { method: "POST" });

  const isJson = (res.headers.get("content-type") || "").includes("application/json");
  const json = isJson ? await res.json() : null;

  // 501: the server has no payment gateway configured. HTML 404 / 405: the route does not exist.
  if (res.status === 501 || (!isJson && (res.status === 404 || res.status === 405))) {
    throw new OnlinePaymentUnavailableError(json?.message || undefined);
  }

  if (!res.ok || json?.success === false) {
    throw new Error(json?.message || "We couldn't start this payment. Please try again.");
  }

  return {
    checkoutUrl: json?.data?.checkoutUrl,
    message: json?.message,
  };
}

export interface OverdueInstallmentSummary {
  installmentId: number;
  installmentNo: number;
  amountDue: number;
  dueDate: string;
  status: string;
  courseName: string;
  batchName: string;
  enrollmentId: number;
}

/** An unpaid installment whose deadline an admin extended and that is still within the new deadline */
export interface PaymentExtensionNotice {
  installmentId: number;
  installmentNo: number;
  courseName: string | null;
  dueDate: string;
  originalDueDate: string | null;
}

export interface StudentPaymentAccessStatus {
  hasOverdue: boolean;
  /** Absent from older backends */
  extensions?: PaymentExtensionNotice[];
  overdueCount: number;
  overdueAmount: number;
  overdueInstallments: OverdueInstallmentSummary[];
  message: string;
}

/**
 * Fetch current student's payment access & overdue status.
 * Used for top banners across learning pages and gating logic.
 */
export async function fetchPaymentAccessStatusApi(): Promise<StudentPaymentAccessStatus> {
  const res = await authFetch(`${API_BASE}/students/payment-access-status?_t=${Date.now()}`, {
    cache: "no-store",
    headers: {
      "Cache-Control": "no-cache, no-store, must-revalidate",
      Pragma: "no-cache",
    },
  });

  const json = await res.json();
  if (!res.ok || json.success === false) {
    throw new Error(json.message || "Failed to check payment access status");
  }

  return json.data as StudentPaymentAccessStatus;
}
