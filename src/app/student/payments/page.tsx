"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, CreditCard, RefreshCw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  StudentCoursePayments,
  StudentSlip,
  fetchStudentPayments,
  fetchStudentSlips,
} from "@/lib/student-payments-api";
import { sortCoursesForDisplay } from "@/utils/studentPayments";
import { DEFAULT_CURRENCY_SYMBOL } from "@/utils/paymentAnalytics";
import { StudentPaymentSummary } from "@/components/student-payments/StudentPaymentSummary";
import { CoursePaymentCard } from "@/components/student-payments/CoursePaymentCard";
import { PayInstallmentDialog } from "@/components/student-payments/PayInstallmentDialog";
import { PayTarget, payTargetKey } from "@/components/student-payments/payTarget";
import { StudentSlipViewerModal } from "@/components/student-payments/StudentSlipViewerModal";
import { UrgencyLegend } from "@/components/student-payments/UrgencyBadge";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { LearningLoader } from "@/components/common/LearningLoader";

interface LoadResult {
  /** The request this result answers */
  key: string;
  courses: StudentCoursePayments[] | null;
  /** The student's uploaded bank slips; an empty list when they could not be loaded */
  slips: StudentSlip[];
  error: string | null;
}

const NO_SLIPS: StudentSlip[] = [];

const CLOCK_TICK_MS = 60_000;

function PaymentsSkeleton() {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-16 text-center flex items-center justify-center shadow-2xs">
      <LearningLoader
        size={56}
        speed={2.2}
        text="Loading Tuition Schedules..."
      />
    </div>
  );
}

export default function StudentPaymentsPage() {
  const { user } = useAuth();
  const studentId = user?.student?.studentId ?? null;

  const [reloadToken, setReloadToken] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  // "Today" is state so urgency colours stay correct if the tab is left open
  const [now, setNow] = useState(() => new Date());
  const [payTarget, setPayTarget] = useState<PayTarget | null>(null);
  const [viewSlip, setViewSlip] = useState<StudentSlip | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const requestKey = `${studentId}|${reloadToken}`;

  useEffect(() => {
    if (studentId === null) return;
    let cancelled = false;
    // The slips are a bonus: if they cannot be loaded the payments still show
    Promise.allSettled([fetchStudentPayments(studentId), fetchStudentSlips(studentId)]).then(
      ([paymentsResult, slipsResult]) => {
        if (cancelled) return;
        if (paymentsResult.status === "fulfilled") {
          setResult((prev) => ({
            key: requestKey,
            courses: paymentsResult.value.courses,
            slips: slipsResult.status === "fulfilled" ? slipsResult.value : prev?.slips ?? NO_SLIPS,
            error: null,
          }));
          setNow(new Date());
        } else {
          const err: unknown = paymentsResult.reason;
          setResult((prev) => ({
            key: requestKey,
            courses: prev?.courses ?? null,
            slips: prev?.slips ?? NO_SLIPS,
            error: err instanceof Error ? err.message : "Unable to load your payments. Please try again.",
          }));
        }
      }
    );
    return () => {
      cancelled = true;
    };
  }, [studentId, requestKey]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), CLOCK_TICK_MS);
    return () => clearInterval(id);
  }, []);

  const addToast = useCallback((type: ToastMessage["type"], message: string, title?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const reload = () => setReloadToken((t) => t + 1);

  const courses = result?.courses ?? null;
  const slips = result?.slips ?? NO_SLIPS;
  const isLoading = studentId !== null && result?.key !== requestKey;
  const loadError = result?.key === requestKey ? result.error : null;
  const sortedCourses = useMemo(() => (courses ? sortCoursesForDisplay(courses) : []), [courses]);

  const handleSlipUploaded = (message: string) => {
    setPayTarget(null);
    addToast("success", message, "Slip uploaded");
    reload();
  };

  const handlePaid = (message?: string) => {
    setPayTarget(null);
    addToast("success", message || "Your payment was received. Thank you!", "Payment complete");
    reload();
  };

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
              Payments
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Your installment dates, bank-transfer slip uploads, and payment history for each enrolled course.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={reload}
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      <div className="w-full space-y-6">
        {studentId === null ? (
          <div role="alert" className="bg-white dark:bg-slate-900 max-w-md mx-auto p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-rose-950/50 text-red-600 dark:text-rose-400 mx-auto flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Student profile not found</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              This page is only available to student accounts. Please sign in with your student login.
            </p>
          </div>
        ) : !courses && isLoading ? (
          <PaymentsSkeleton />
        ) : !courses ? (
          <div role="alert" className="bg-white dark:bg-slate-900 max-w-md mx-auto p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
            <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-rose-950/50 text-red-600 dark:text-rose-400 mx-auto flex items-center justify-center mb-4">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Payments unavailable</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{loadError || "Unable to retrieve your payment information."}</p>
            <button
              type="button"
              onClick={reload}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-medium text-sm rounded-xl transition-colors shadow-sm cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Try again
            </button>
          </div>
        ) : courses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center mb-4">
              <CreditCard className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">No payments to show yet</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              Once you are enrolled in a course, its installment schedule and payment history will appear here.
            </p>
          </div>
        ) : (
          <>
            {loadError && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-rose-900 bg-red-50 dark:bg-rose-950/50 p-3.5 text-xs text-red-800 dark:text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-rose-400" />
                <span className="flex-1">{loadError} Showing the last information that loaded.</span>
                <button type="button" onClick={reload} className="font-semibold underline cursor-pointer">
                  Retry
                </button>
              </div>
            )}

            <div className={`space-y-6 transition-opacity duration-200 ${isLoading ? "opacity-60" : ""}`}>
              <StudentPaymentSummary
                courses={sortedCourses}
                now={now}
                symbol={DEFAULT_CURRENCY_SYMBOL}
                onPay={setPayTarget}
                slips={slips}
                onViewSlip={setViewSlip}
              />

              <UrgencyLegend />

              <div className="space-y-6">
                {sortedCourses.map((course) => (
                  <CoursePaymentCard
                    key={course.enrollmentId}
                    course={course}
                    now={now}
                    symbol={DEFAULT_CURRENCY_SYMBOL}
                    onPay={(c, installment) => setPayTarget({ kind: "installment", course: c, installment })}
                    onPayBalance={(c, amount) => setPayTarget({ kind: "balance", course: c, amount })}
                    slips={slips}
                    onViewSlip={setViewSlip}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {payTarget && studentId !== null && (
        <PayInstallmentDialog
          key={payTargetKey(payTarget)}
          studentId={studentId}
          target={payTarget}
          now={now}
          symbol={DEFAULT_CURRENCY_SYMBOL}
          onClose={() => setPayTarget(null)}
          onPaid={handlePaid}
          onSlipUploaded={handleSlipUploaded}
        />
      )}

      {viewSlip && <StudentSlipViewerModal key={viewSlip.slipId} slip={viewSlip} onClose={() => setViewSlip(null)} />}
    </div>
  );
}
