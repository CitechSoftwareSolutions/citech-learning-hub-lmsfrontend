"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { fetchPaymentAccessStatusApi, StudentPaymentAccessStatus } from "@/lib/student-payments-api";
import { LearningLoader } from "@/components/common/LearningLoader";
import { LmsLockedScreen } from "./LmsLockedScreen";
import { PaymentExtensionBanner } from "./PaymentExtensionBanner";
import { PaymentDueBanner } from "./PaymentDueBanner";

/** Pages a locked-out student must still be able to reach in order to pay their way back in */
const UNLOCKED_PATHS = ["/student/payments"];

/**
 * Gates every /student page behind an overdue-installment check. Runs once per
 * layout mount (Next keeps this layout alive across client-side navigation), so
 * it does not re-check on every route change within /student.
 */
export function LmsAccessGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [status, setStatus] = useState<StudentPaymentAccessStatus | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchPaymentAccessStatusApi()
      .then((res) => {
        if (alive) setStatus(res);
      })
      .catch((err) => {
        // Fail open: a flaky check must never lock out a student in good standing
        console.debug("LMS access check failed:", err);
      })
      .finally(() => {
        if (alive) setChecked(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!checked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <LearningLoader size={64} speed={2.2} text="Checking your account..." />
      </div>
    );
  }

  const isExemptPath = UNLOCKED_PATHS.some((p) => pathname === p);
  if (status?.hasOverdue && !isExemptPath) {
    return <LmsLockedScreen status={status} />;
  }

  return (
    <>
      {status?.extensions && status.extensions.length > 0 && <PaymentExtensionBanner extensions={status.extensions} />}
      {status?.upcomingInstallments && status.upcomingInstallments.length > 0 && (
        <PaymentDueBanner items={status.upcomingInstallments} />
      )}
      {children}
    </>
  );
}
