"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RegistrationSlipsPanel } from "@/components/payment-slips/RegistrationSlipsPanel";
import { SlipsToolbar } from "@/components/payment-slips/SlipsToolbar";
import { SlipsTable, SlipCardsMobile } from "@/components/payment-slips/SlipsTable";
import { SlipReviewDrawer } from "@/components/payment-slips/SlipReviewDrawer";
import { PaymentPaginationBar } from "@/components/payments/PaymentPaginationBar";
import { useCurrencySymbol } from "@/components/payments/useCurrencySymbol";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { getPaymentSlips } from "@/services/paymentSlip.service";
import { getCourses } from "@/services/course.service";
import { getBatches } from "@/services/batch.service";
import { ApiError } from "@/services/api";
import type { Course } from "@/types/course.types";
import type { Batch } from "@/types/batch.types";
import type { FilterOption } from "@/types/payment.types";
import type { AdminSlip, SlipListResult, SlipReviewResult, SlipStatusFilter } from "@/types/paymentSlip.types";

interface ListState {
  /** The request this result answers (filters, page, reload counter) */
  key: string;
  result: SlipListResult | null;
  error: string | null;
}

interface OptionsState {
  courses: Course[];
  batches: Batch[];
}

const SEARCH_DEBOUNCE_MS = 300;

function describeError(err: unknown): string {
  if (err instanceof ApiError && err.statusCode === 401) {
    return "Authentication required. Please sign in again to review slips.";
  }
  if (err instanceof ApiError && err.statusCode === 403) {
    return "You do not have permission to review bank slips.";
  }
  if (err instanceof Error) return err.message;
  return "Unable to load bank slips. Please verify the backend is available.";
}

function StudentPaymentSlips() {
  const symbol = useCurrencySymbol();

  // ── Filters ─────────────────────────────────────────────────────────
  const [status, setStatus] = useState<SlipStatusFilter>("PENDING");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [courseId, setCourseId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  // ── Data ────────────────────────────────────────────────────────────
  const [reloadToken, setReloadToken] = useState(0);
  const [listState, setListState] = useState<ListState | null>(null);
  const [options, setOptions] = useState<OptionsState | null>(null);

  // ── Overlays ────────────────────────────────────────────────────────
  const [selected, setSelected] = useState<AdminSlip | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage["type"], message: string, title?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Search waits for a pause in typing before asking the server
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [search]);

  // Course / batch lists for the filters
  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([getCourses(), getBatches()]).then(([c, b]) => {
      if (cancelled) return;
      setOptions({
        courses: c.status === "fulfilled" ? c.value : [],
        batches: b.status === "fulfilled" ? b.value : [],
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const courseIdNum = courseId ? Number(courseId) : undefined;
  const batchIdNum = batchId ? Number(batchId) : undefined;
  const requestKey = `${status}|${debouncedSearch}|${courseId}|${batchId}|${page}|${limit}|${reloadToken}`;

  // The review queue. Each result is tagged with its request, so "loading" is
  // derived and the previous rows stay on screen while a new page loads.
  useEffect(() => {
    let cancelled = false;
    getPaymentSlips({
      status,
      search: debouncedSearch,
      courseId: courseIdNum,
      batchId: batchIdNum,
      page,
      limit,
    }).then(
      (result) => {
        if (cancelled) return;
        setListState({ key: requestKey, result, error: null });
      },
      (err: unknown) => {
        if (cancelled) return;
        setListState((prev) => ({ key: requestKey, result: prev?.result ?? null, error: describeError(err) }));
      }
    );
    return () => {
      cancelled = true;
    };
  }, [requestKey, status, debouncedSearch, courseIdNum, batchIdNum, page, limit]);

  const result = listState?.result ?? null;
  const isFetching = listState?.key !== requestKey;
  const isInitialLoad = result === null && isFetching;
  const loadError = listState?.key === requestKey ? listState.error : null;
  const slips = result?.slips ?? [];
  const total = result?.pagination.total ?? 0;

  // ── Filter options ──────────────────────────────────────────────────
  const courseOptions: FilterOption[] = useMemo(
    () => (options?.courses ?? []).map((c) => ({ value: String(c.courseId), label: c.courseName })),
    [options]
  );
  const batchOptions: FilterOption[] = useMemo(() => {
    const all = options?.batches ?? [];
    const inCourse = courseId ? all.filter((b) => String(b.courseId) === courseId) : all;
    return inCourse.map((b) => ({
      value: String(b.batchId),
      label: courseId ? b.batchName : `${b.batchName} · ${b.course?.courseName ?? "Course"}`,
    }));
  }, [options, courseId]);

  const handleCourseChange = (value: string) => {
    setCourseId(value);
    setPage(1);
    if (value && batchId) {
      const batch = (options?.batches ?? []).find((b) => String(b.batchId) === batchId);
      if (batch && String(batch.courseId) !== value) setBatchId("");
    }
  };

  const handleBatchChange = (value: string) => {
    setBatchId(value);
    setPage(1);
    // Choosing a batch also selects its course so the two never disagree
    if (value) {
      const batch = (options?.batches ?? []).find((b) => String(b.batchId) === value);
      if (batch) setCourseId(String(batch.courseId));
    }
  };

  const handleReviewed = (review: SlipReviewResult) => {
    setSelected(review.slip);
    addToast(
      review.alreadyReviewed ? "info" : "success",
      review.message,
      review.alreadyReviewed ? "Already reviewed" : review.slip.status === "APPROVED" ? "Payment recorded" : "Slip rejected"
    );
    setReloadToken((t) => t + 1);
  };

  const isFiltering = Boolean(debouncedSearch.trim() || courseId || batchId);
  const pendingCount = result?.counts.PENDING ?? null;

  return (
    <div className="space-y-5">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-600 text-white rounded-xl shadow-xs">
              <ShieldCheckIcon className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Bank Slips</h1>
            {pendingCount !== null && pendingCount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/50">
                {pendingCount.toLocaleString("en-US")} awaiting approval
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Review the bank-transfer slips students upload. A payment counts as received only once you approve its
            slip.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={() => setReloadToken((t) => t + 1)}
          disabled={isFetching}
          leftIcon={<RefreshCwIcon className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />}
          className="self-start sm:self-auto shrink-0"
        >
          Refresh
        </Button>
      </div>

      <SlipsToolbar
        status={status}
        counts={result?.counts ?? null}
        onStatusChange={(value) => {
          setStatus(value);
          setPage(1);
        }}
        search={search}
        onSearchChange={setSearch}
        course={courseId}
        batch={batchId}
        courseOptions={courseOptions}
        batchOptions={batchOptions}
        optionsLoading={options === null}
        onCourseChange={handleCourseChange}
        onBatchChange={handleBatchChange}
      />

      {loadError && (
        <div role="alert" className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">{result ? "Could not refresh the slips" : "Failed to load bank slips"}</span>
            <span className="text-rose-700 dark:text-rose-400">{loadError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setReloadToken((t) => t + 1)}
            className="text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800 hover:bg-rose-100 dark:hover:bg-rose-900/40"
          >
            Retry
          </Button>
        </div>
      )}

      <div className={`space-y-4 transition-opacity duration-200 ${isFetching && !isInitialLoad ? "opacity-50" : ""}`}>
        <SlipsTable
          slips={slips}
          isLoading={isInitialLoad}
          status={status}
          isFiltering={isFiltering}
          symbol={symbol}
          onOpen={setSelected}
        />
        <SlipCardsMobile
          slips={slips}
          isLoading={isInitialLoad}
          status={status}
          isFiltering={isFiltering}
          symbol={symbol}
          onOpen={setSelected}
        />
      </div>

      {total > 0 && (
        <PaymentPaginationBar
          page={page}
          limit={limit}
          total={total}
          noun="slips"
          onPageChange={setPage}
          onLimitChange={(value) => {
            setLimit(value);
            setPage(1);
          }}
        />
      )}

      <SlipReviewDrawer slip={selected} symbol={symbol} onClose={() => setSelected(null)} onReviewed={handleReviewed} />
    </div>
  );
}

/**
 * Bank slips to review. Students' slips for their installments and fees, and slips sent with
 * website course registrations and workshop bookings (people who may not have a login yet).
 */
export default function AdminPaymentSlipsPage() {
  return (
    <Suspense fallback={null}>
      <SlipsTabs />
    </Suspense>
  );
}

function SlipsTabs() {
  const router = useRouter();
  const tab = useSearchParams().get("tab") === "registrations" ? "registrations" : "students";
  const go = (next: string) => router.replace(next === "registrations" ? "/admin/payment-slips?tab=registrations" : "/admin/payment-slips");
  return (
    <div className="space-y-5">
      <div className="flex w-fit gap-1 rounded-xl border border-slate-200 bg-white p-1 text-sm dark:border-slate-800 dark:bg-slate-900">
        {(
          [
            ["students", "Student payments"],
            ["registrations", "Registrations & workshops"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => go(key)}
            className={`rounded-lg px-4 py-1.5 font-semibold transition-colors ${
              tab === key ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "registrations" ? <RegistrationSlipsPanel /> : <StudentPaymentSlips />}
    </div>
  );
}
