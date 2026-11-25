import {
  AdminSlip,
  SlipCounts,
  SlipListParams,
  SlipListResult,
  SlipReviewResult,
} from "../types/paymentSlip.types";
import { PaymentPagination } from "../types/payment.types";
import { API_BASE, authFetch } from "../lib/auth-api";
import { apiRequest } from "./api";

interface ListResponse {
  data: AdminSlip[];
  pagination: PaymentPagination;
  counts: SlipCounts;
}

interface ReviewResponse {
  message: string;
  data: AdminSlip;
  alreadyReviewed?: boolean;
}

const EMPTY_COUNTS: SlipCounts = { ALL: 0, PENDING: 0, APPROVED: 0, REJECTED: 0 };

/**
 * The review queue: slips with filters, one page at a time, plus how many
 * slips are in each state for the same filters.
 * Calls GET /api/payment-slips
 */
export async function getPaymentSlips(params: SlipListParams = {}): Promise<SlipListResult> {
  const query = new URLSearchParams();
  if (params.status && params.status !== "ALL") query.append("status", params.status);
  if (params.search && params.search.trim()) query.append("search", params.search.trim());
  if (params.courseId) query.append("courseId", String(params.courseId));
  if (params.batchId) query.append("batchId", String(params.batchId));
  if (params.page) query.append("page", String(params.page));
  if (params.limit) query.append("limit", String(params.limit));
  const qs = query.toString();

  const response = await apiRequest<ListResponse>(`/api/payment-slips${qs ? `?${qs}` : ""}`);
  return {
    slips: response.data || [],
    pagination: response.pagination || { total: 0, page: 1, limit: params.limit || 20, totalPages: 1 },
    counts: response.counts || EMPTY_COUNTS,
  };
}

/**
 * Approve a slip: the payment is recorded as received.
 * Calls POST /api/payment-slips/:id/approve
 */
export async function approveSlip(slipId: number, note?: string): Promise<SlipReviewResult> {
  const response = await apiRequest<ReviewResponse>(`/api/payment-slips/${slipId}/approve`, {
    method: "POST",
    body: JSON.stringify({ note: note?.trim() || undefined }),
  });
  return { slip: response.data, message: response.message, alreadyReviewed: Boolean(response.alreadyReviewed) };
}

/**
 * Reject a slip with a reason the student will see.
 * Calls POST /api/payment-slips/:id/reject
 */
export async function rejectSlip(slipId: number, reason: string): Promise<SlipReviewResult> {
  const response = await apiRequest<ReviewResponse>(`/api/payment-slips/${slipId}/reject`, {
    method: "POST",
    body: JSON.stringify({ reason: reason.trim() }),
  });
  return { slip: response.data, message: response.message, alreadyReviewed: Boolean(response.alreadyReviewed) };
}

/**
 * The slip file itself as a Blob. Slips are private: the browser cannot load
 * them from a plain URL, so the file is fetched with the login token.
 * Calls GET /api/payment-slips/:id/file (also used for a student's own slip).
 */
export async function fetchSlipFileBlob(slipId: number): Promise<Blob> {
  const res = await authFetch(`${API_BASE}/payment-slips/${slipId}/file`);
  if (!res.ok) {
    let message = "Could not load the slip file.";
    try {
      const json = await res.json();
      if (json && typeof json.message === "string") message = json.message;
    } catch {
      /* not JSON */
    }
    throw new Error(message);
  }
  return res.blob();
}
