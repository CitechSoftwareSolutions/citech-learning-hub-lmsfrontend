"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { AlertCircleIcon, CalendarIcon, PlusIcon, RefreshCwIcon } from "@/components/ui/Icons";
import { MockExamFormModal } from "@/components/mock-exams/MockExamFormModal";
import {
  MockExamStatusBadge,
  FeaturedBadge,
  SlotMeter,
  formatExamDate,
  formatExamTime,
  formatFee,
} from "@/components/mock-exams/mockExamDisplay";
import { getMockExams } from "@/services/mockExam.service";
import type { AdminMockExam, MockExamStatus } from "@/types/mockExam.types";

type StatusFilter = "ALL" | MockExamStatus;

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PUBLISHED", label: "Published" },
  { value: "DRAFT", label: "Drafts" },
  { value: "CLOSED", label: "Closed" },
];

interface LoadState {
  key: string;
  exams: AdminMockExam[] | null;
  error: string | null;
}

export default function AdminMockExamsPage() {
  const router = useRouter();
  const [filter, setFilter] = useState<StatusFilter>("ALL");
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState<LoadState | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback((type: ToastMessage["type"], message: string, title?: string) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const requestKey = `${filter}|${reloadToken}`;

  useEffect(() => {
    let cancelled = false;
    getMockExams(filter === "ALL" ? undefined : filter).then(
      (exams) => !cancelled && setState({ key: requestKey, exams, error: null }),
      (err: unknown) =>
        !cancelled &&
        setState((prev) => ({
          key: requestKey,
          exams: prev?.exams ?? null,
          error: err instanceof Error ? err.message : "Unable to load mock exams",
        }))
    );
    return () => {
      cancelled = true;
    };
  }, [requestKey, filter]);

  const isFetching = state?.key !== requestKey;
  const exams = state?.exams ?? null;
  const loadError = state?.key === requestKey ? state.error : null;

  const handleSaved = (exam: AdminMockExam) => {
    setFormOpen(false);
    addToast("success", `"${exam.title}" was created.`, "Mock exam created");
    router.push(`/admin/mock-exams/${exam.mockExamId}`);
  };

  return (
    <div className="space-y-5">
      <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-brand-600 text-white rounded-xl shadow-xs">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Mock Exams</h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Physical mock exams candidates book a seat for on citech.example or in the student portal. Seats are
            numbered in payment order and confirmed by email.
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <Button
            variant="outline"
            onClick={() => setReloadToken((t) => t + 1)}
            disabled={isFetching}
            leftIcon={<RefreshCwIcon className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />}
          >
            Refresh
          </Button>
          <Button onClick={() => setFormOpen(true)} leftIcon={<PlusIcon className="w-4 h-4" />}>
            New Mock Exam
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={filter === f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              filter === f.value
                ? "bg-primary text-white border-primary"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loadError && (
        <div role="alert" className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-4 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-300">
          <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Failed to load mock exams</span>
            {loadError}
          </div>
          <Button variant="outline" size="sm" onClick={() => setReloadToken((t) => t + 1)}>
            Retry
          </Button>
        </div>
      )}

      {exams === null ? (
        !loadError && (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center text-xs text-slate-500">
            Loading mock exams…
          </div>
        )
      ) : exams.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center mb-4">
            <CalendarIcon className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            {filter === "ALL" ? "No mock exams yet" : "No mock exams with this status"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-5">
            Create a mock exam with its date, venue, fee and number of seats, then publish it to open bookings.
          </p>
          {filter === "ALL" && (
            <Button onClick={() => setFormOpen(true)} leftIcon={<PlusIcon className="w-4 h-4" />}>
              New Mock Exam
            </Button>
          )}
        </div>
      ) : (
        <div className={`transition-opacity ${isFetching ? "opacity-50" : ""}`}>
          {/* Desktop table */}
          <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="text-left font-semibold px-4 py-3">Exam</th>
                  <th className="text-left font-semibold px-4 py-3">Date</th>
                  <th className="text-left font-semibold px-4 py-3">Venue</th>
                  <th className="text-right font-semibold px-4 py-3">Fee</th>
                  <th className="text-left font-semibold px-4 py-3 w-48">Slots</th>
                  <th className="text-left font-semibold px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {exams.map((exam) => (
                  <tr
                    key={exam.mockExamId}
                    onClick={() => router.push(`/admin/mock-exams/${exam.mockExamId}`)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/mock-exams/${exam.mockExamId}`}
                        onClick={(e) => e.stopPropagation()}
                        className="font-semibold text-slate-900 dark:text-white hover:text-primary"
                      >
                        {exam.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                      {formatExamDate(exam.examDate)}
                      <span className="block text-[11px] text-slate-400">{formatExamTime(exam.examDate)}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-[220px] truncate" title={exam.venue}>
                      {exam.venue}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap font-medium text-slate-700 dark:text-slate-200">
                      {formatFee(exam.price, exam.currencyCode)}
                    </td>
                    <td className="px-4 py-3">
                      <SlotMeter booked={exam.bookedSlots} total={exam.totalSlots} compact />
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex flex-wrap items-center gap-1.5"><MockExamStatusBadge status={exam.status} />{exam.isFeatured && <FeaturedBadge />}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden space-y-3">
            {exams.map((exam) => (
              <Link
                key={exam.mockExamId}
                href={`/admin/mock-exams/${exam.mockExamId}`}
                className="block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-white">{exam.title}</h3>
                  <span className="inline-flex flex-wrap items-center gap-1.5"><MockExamStatusBadge status={exam.status} />{exam.isFeatured && <FeaturedBadge />}</span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatExamDate(exam.examDate)} · {formatExamTime(exam.examDate)} · {exam.venue}
                </p>
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {formatFee(exam.price, exam.currencyCode)}
                </p>
                <SlotMeter booked={exam.bookedSlots} total={exam.totalSlots} />
              </Link>
            ))}
          </div>
        </div>
      )}

      <MockExamFormModal isOpen={formOpen} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
    </div>
  );
}
