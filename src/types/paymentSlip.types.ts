/**
 * Bank-transfer slips, as returned by the admin endpoints
 * (GET /api/payment-slips and the approve / reject actions).
 */
import { PaymentPagination } from "./payment.types";

/** Review state of a slip: the payment stays PENDING until an admin decides */
export type SlipStatus = "PENDING" | "APPROVED" | "REJECTED";

export type SlipStatusFilter = "ALL" | SlipStatus;

export interface AdminSlip {
  slipId: number;
  paymentId: number;
  enrollmentId: number;
  /** The installment this slip pays; null for the fee of a course with no installment plan */
  installmentId: number | null;
  target: "INSTALLMENT" | "COURSE_FEE";
  installmentNo: number | null;
  status: SlipStatus;
  amount: number;
  fileName: string;
  mimeType: string;
  fileSize: number;
  studentNote: string | null;
  uploadedAt: string;
  reviewedAt: string | null;
  reviewNote: string | null;
  transactionRef: string;
  paymentMethod: string;
  student: {
    studentId: number;
    studentCode: string | null;
    fullName: string | null;
    email: string | null;
    phone: string | null;
  };
  course: { courseId: number | null; courseName: string | null };
  batch: { batchId: number | null; batchName: string | null };
  reviewedBy: { userId: number; fullName: string } | null;
}

export interface SlipCounts {
  ALL: number;
  PENDING: number;
  APPROVED: number;
  REJECTED: number;
}

export interface SlipListParams {
  status?: SlipStatusFilter;
  search?: string;
  courseId?: number;
  batchId?: number;
  page?: number;
  limit?: number;
}

export interface SlipListResult {
  slips: AdminSlip[];
  pagination: PaymentPagination;
  counts: SlipCounts;
}

export interface SlipReviewResult {
  slip: AdminSlip;
  message: string;
  /** True when someone else had already reviewed it (nothing was changed) */
  alreadyReviewed: boolean;
}
