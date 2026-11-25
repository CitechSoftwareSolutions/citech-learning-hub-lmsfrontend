"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, ArrowRight } from "lucide-react";
import { listAttemptsApi, type AttemptSummary } from "@/lib/mockExams/api";
import { useSystemDateFormat } from "@/lib/date-utils";

const SOURCE_LABEL: Record<string, string> = {
  lesson: "Lesson-wise",
  mixed_mock: "Mixed mock",
  final_mock: "Final mock",
};

/**
 * The student's submitted practice papers, newest first, each with a Review button
 * that opens the correct answers and explanations. Renders nothing until there is one.
 */
export function RecentAttempts({ studentId }: { studentId: number }) {
  const { formatDate } = useSystemDateFormat();
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);

  useEffect(() => {
    let alive = true;
    listAttemptsApi(studentId, 10)
      .then((rows) => {
        if (alive) setAttempts(rows);
      })
      .catch(() => {
        // The list is an extra: if it cannot load, the page simply works without it
      });
    return () => {
      alive = false;
    };
  }, [studentId]);

  if (attempts.length === 0) return null;

  return (
    <section aria-labelledby="recent-attempts-heading" className="mb-10">
      <div className="flex items-center gap-2 mb-3">
        <ClipboardList className="w-4 h-4 text-brand-600" aria-hidden="true" />
        <h2 id="recent-attempts-heading" className="text-base font-extrabold text-slate-900 dark:text-white">
          Your recent attempts
        </h2>
      </div>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
        {attempts.map((a) => {
          const pct = a.percentage !== null && a.percentage !== undefined ? Math.round(a.percentage) : null;
          return (
            <div key={a.attempt_id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {SOURCE_LABEL[a.exam_source] ?? "Practice paper"}
                  {a.module_name ? ` · ${a.module_name}` : ""}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {a.course_name ? `${a.course_name} · ` : ""}
                  {a.total_questions} questions · {formatDate(a.submitted_at)}
                </p>
              </div>
              <div className="flex items-center gap-4 sm:justify-end">
                <span
                  className={`text-sm font-extrabold tabular-nums ${
                    pct !== null && pct >= 50 ? "text-brand-600 dark:text-brand-400" : "text-amber-600 dark:text-amber-400"
                  }`}
                >
                  {a.score ?? 0} / {a.total_marks ?? a.total_questions}
                  {pct !== null && <span className="ml-1.5 text-xs font-semibold text-slate-400">({pct}%)</span>}
                </span>
                <Link
                  href={`/student/practice-questions/${a.attempt_id}/results?review=1`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  Review answers <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
