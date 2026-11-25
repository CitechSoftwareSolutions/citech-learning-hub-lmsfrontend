"use client";

import React from "react";
import Link from "next/link";
import { Lock, AlertTriangle, CreditCard, ArrowRight } from "lucide-react";
import { StudentPaymentAccessStatus } from "@/lib/student-payments-api";
import { formatMoney, DEFAULT_CURRENCY_SYMBOL } from "@/utils/paymentAnalytics";
import { useAuth } from "@/context/AuthContext";

interface LmsLockedScreenProps {
  status: StudentPaymentAccessStatus;
}

/**
 * Full-screen lock notice shown in place of the entire student portal while an
 * installment is overdue. The only way out is paying (or logging out) -- there
 * is deliberately no dismiss / "continue anyway" action.
 */
export function LmsLockedScreen({ status }: LmsLockedScreenProps) {
  const { logout } = useAuth();

  const overdueCourses = Array.from(
    new Set(status.overdueInstallments.map((i) => i.courseName).filter(Boolean))
  );

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/70 dark:bg-black/80 backdrop-blur-sm p-4 sm:p-6">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center text-rose-600 dark:text-rose-400 mb-5">
          <Lock className="w-8 h-8" />
        </div>

        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white mb-2">
          Your LMS access is locked
        </h1>

        <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed mb-5">
          You have {status.overdueCount} overdue installment{status.overdueCount === 1 ? "" : "s"} totalling{" "}
          <span className="font-bold text-slate-900 dark:text-white">
            {formatMoney(status.overdueAmount, DEFAULT_CURRENCY_SYMBOL)}
          </span>
          . Please settle your balance to regain access to lectures, materials and exams.
        </p>

        {overdueCourses.length > 0 && (
          <div className="mb-6 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200/80 dark:border-amber-500/20 p-3 flex items-start gap-2.5 text-left">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-800 dark:text-amber-300">
              Affected course{overdueCourses.length === 1 ? "" : "s"}: {overdueCourses.join(", ")}
            </p>
          </div>
        )}

        <Link
          href="/student/payments"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary hover:bg-primary/90 text-white text-sm font-semibold px-5 py-3 shadow-sm transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          <CreditCard className="w-4 h-4" />
          Pay installments now
          <ArrowRight className="w-4 h-4" />
        </Link>

        <button
          type="button"
          onClick={() => logout()}
          className="mt-4 text-xs font-medium text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
        >
          Not you? Log out
        </button>
      </div>
    </div>
  );
}
