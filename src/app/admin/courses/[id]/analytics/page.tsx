"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  getCohortModuleStrengthApi,
  CohortModuleStrengthItem,
} from "@/lib/mockExams/api";
import {
  BarChart3,
  ArrowLeft,
  Loader2,
  AlertTriangle,
  Users,
  Layers,
  ArrowUpDown,
  TrendingDown,
} from "lucide-react";

export default function CohortModulePerformancePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const courseId = Number(resolvedParams.id);

  const [modules, setModules] = useState<CohortModuleStrengthItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortByWeakest, setSortByWeakest] = useState(false);

  useEffect(() => {
    setLoading(true);
    getCohortModuleStrengthApi(courseId)
      .then((data) => {
        setModules(data.modules || []);
      })
      .catch((err) => {
        console.warn("Failed to load cohort module analytics:", err);
      })
      .finally(() => setLoading(false));
  }, [courseId]);

  const displayedModules = [...modules].sort((a, b) => {
    if (sortByWeakest) {
      return a.average_accuracy_pct - b.average_accuracy_pct;
    }
    return a.module_id - b.module_id;
  });

  return (
    <div className="w-full font-sans space-y-8">
      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link
            href={`/admin/courses/${courseId}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Course Settings
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-brand-600 text-white rounded-xl shadow-xs">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Cohort Module Performance
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Aggregate curriculum mastery and weak-spot detection across all enrolled students.
          </p>
        </div>

        {/* Sort button */}
        <button
          type="button"
          onClick={() => setSortByWeakest(!sortByWeakest)}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
            sortByWeakest
              ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-400 dark:border-rose-900"
              : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
          }`}
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          {sortByWeakest ? "Sorting: Weakest First" : "Sort: Default"}
        </button>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-16 text-center text-slate-400 space-y-2">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-brand-600" />
          <p className="text-xs font-semibold">Aggregating cohort-wide performance data...</p>
        </div>
      ) : modules.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-12 text-center text-slate-400 text-xs">
          No module attempts recorded yet for this cohort.
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-extrabold">
                  <th className="py-4 px-6">Module Name</th>
                  <th className="py-4 px-6">Cohort Average Accuracy</th>
                  <th className="py-4 px-6 text-center">Weak Students Count</th>
                  <th className="py-4 px-6 text-center">Students Attempted</th>
                  <th className="py-4 px-6 text-right">Total Questions Drill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {displayedModules.map((item) => {
                  const isLow = item.average_accuracy_pct < 50;

                  return (
                    <tr
                      key={item.module_id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2.5">
                          <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            <Layers className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white block text-sm">
                              {item.module_name}
                            </span>
                            <span className="text-[11px] text-slate-400">ID: #{item.module_id}</span>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 min-w-[200px]">
                        <div className="space-y-1">
                          <div className="flex justify-between font-bold">
                            <span className={isLow ? "text-rose-600" : "text-brand-600"}>
                              {item.average_accuracy_pct}%
                            </span>
                          </div>
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                isLow ? "bg-rose-500" : item.average_accuracy_pct <= 75 ? "bg-amber-500" : "bg-brand-600"
                              }`}
                              style={{ width: `${item.average_accuracy_pct}%` }}
                            />
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-center">
                        {item.weak_students_count > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            {item.weak_students_count} Weak
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">—</span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-center text-slate-700 dark:text-slate-300 font-bold">
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-slate-400" />
                          {item.total_students_attempted}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right font-extrabold text-slate-900 dark:text-white tabular-nums">
                        {item.total_questions_attempted}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
