import React from "react";
import { SlipStatus } from "../../types/paymentSlip.types";
import { StatusPill } from "../payments/PaymentStatusBadge";

export const SLIP_STATUS_LABELS: Record<SlipStatus, string> = {
  PENDING: "Awaiting approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export function SlipStatusBadge({ status, size = "md" }: { status: SlipStatus; size?: "sm" | "md" }) {
  const tone = status === "APPROVED" ? "green" : status === "PENDING" ? "amber" : "rose";
  return (
    <StatusPill tone={tone} size={size}>
      {SLIP_STATUS_LABELS[status]}
    </StatusPill>
  );
}

/** What the slip pays, in words: "Installment 2" or "Course fee" */
export function slipTargetLabel(slip: { target: "INSTALLMENT" | "COURSE_FEE"; installmentNo: number | null }): string {
  return slip.target === "INSTALLMENT" ? `Installment ${slip.installmentNo ?? ""}`.trim() : "Course fee";
}
