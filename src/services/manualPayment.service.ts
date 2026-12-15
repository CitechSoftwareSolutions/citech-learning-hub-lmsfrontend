import { apiRequest } from "./api";

export type RecordMode = "NEW" | "INSTALLMENT" | "BALANCE" | "PAID";
export type PlanType = "CURRENT" | "FULL_PAYMENT" | "TWO_INSTALLMENTS" | "MONTHLY";

export interface RecordPlan {
  paymentType: PlanType;
  label: string;
  amountNow: number;
  parts: { installmentNo: number; amount: number; dueAfterDays?: number; dueDate?: string }[];
}

/** What can be recorded for an enrollment right now */
export interface RecordOptions {
  enrollmentId: number;
  studentName: string | null;
  courseName: string;
  batchName: string;
  currencyCode: string;
  mode: RecordMode;
  total: number;
  priceSource: "OFFER" | "LIST" | "COURSE";
  paid: number;
  balance: number;
  pendingSlip: boolean;
  plans: RecordPlan[];
  nextInstallment: { installmentId: number; installmentNo: number; of: number; amount: number; dueDate: string } | null;
  methods: string[];
}

export interface RecordInput {
  paymentType?: PlanType;
  paymentMethod: string;
  reference?: string;
  /** YYYY-MM-DD */
  paidAt?: string;
}

export async function getRecordOptions(enrollmentId: number): Promise<RecordOptions> {
  const res = await apiRequest<{ data: RecordOptions }>(`/api/payments/enrollments/${enrollmentId}/record-options`, {
    cache: "no-store",
  });
  return res.data;
}

export async function recordPayment(
  enrollmentId: number,
  input: RecordInput
): Promise<{ recorded: string; payment: { amount: number; transactionRef: string }; after: RecordOptions }> {
  const res = await apiRequest<{ data: { recorded: string; payment: { amount: number; transactionRef: string }; after: RecordOptions } }>(
    `/api/payments/enrollments/${enrollmentId}/record`,
    { method: "POST", body: JSON.stringify(input) }
  );
  return res.data;
}
