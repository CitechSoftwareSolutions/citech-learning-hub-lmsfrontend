"use client";

import { useEffect, useState } from "react";
import {
  getStudentModuleStrengthApi,
  getStudentFinalMockTrendApi,
  ModuleStrengthItem,
  FinalMockTrendItem,
} from "@/lib/mockExams/api";
import { getCourses, Course } from "@/lib/api";
import {
  BarChart3,
  TrendingUp,
  Award,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  Calendar,
  Layers,
} from "lucide-react";
import { useSystemDateFormat } from "@/lib/date-utils";
import { LearningLoader } from "@/components/common/LearningLoader";

export default function StudentAnalyticsPage() {
  const { formatDate } = useSystemDateFormat();
  const studentId = 1;
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number>(1);

  const [modules, setModules] = useState<ModuleStrengthItem[]>([]);
  const [trendAttempts, setTrendAttempts] = useState<FinalMockTrendItem[]>([]);
  const [cutoffMarks, setCutoffMarks] = useState<number>(70);
  const [loading, setLoading] = useState(true);

  // Load courses
  useEffect(() => {
    getCourses().then((list) => {
      setCourses(list);
      if (list.length > 0) {
        setSelectedCourseId(list[0].course_id);
      }
    });
  }, []);

  // Fetch analytics data when course changes
  useEffect(() => {
    if (!selectedCourseId) return;

    setLoading(true);
    Promise.all([
      getStudentModuleStrengthApi(studentId, selectedCourseId).catch(() => ({
        course_id: selectedCourseId,
        student_id: studentId,
        modules: [],
      })),
      getStudentFinalMockTrendApi(studentId, selectedCourseId).catch(() => ({
        course_id: selectedCourseId,
        student_id: studentId,
        cutoff_marks: 70,
        attempts: [],
      })),
    ])
      .then(([modRes, trendRes]) => {
        setModules(modRes.modules || []);
        setTrendAttempts(trendRes.attempts || []);
        setCutoffMarks(trendRes.cutoff_marks || 70);
      })
      .finally(() => setLoading(false));
  }, [selectedCourseId, studentId]);

  const renderStrengthBadge = (strength: ModuleStrengthItem["strength"], attempted: number) => {
    if (strength === "insufficient_data" || attempted < 5) {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
          <HelpCircle className="w-3.5 h-3.5" /> Not enough attempts yet
        </span>
      );
    }
    if (strength === "weak") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-900">
          <AlertTriangle className="w-3.5 h-3.5" /> Weak (&lt;50%)
        </span>
      );
    }
    if (strength === "moderate") {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
          <TrendingUp className="w-3.5 h-3.5" /> Moderate (50-75%)
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
        <CheckCircle2 className="w-3.5 h-3.5" /> Strong (&gt;75%)
      </span>
    );
  };

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Learning Analytics
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Real-time module mastery metrics, competency benchmarks, and performance trends derived from practice drills.
          </p>
        </div>

        {/* Course Filter Selector in Top Right */}
        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          {courses.length > 1 && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Course:</span>
              <select
                id="analytics-course-selector"
                aria-label="Filter analytics by course"
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(Number(e.target.value))}
                className="px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-900 dark:text-white focus:outline-none focus:border-primary shadow-xs cursor-pointer"
              >
                {courses.map((c) => (
                  <option key={c.course_id} value={c.course_id}>
                    {c.course_name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl p-16 text-center flex items-center justify-center shadow-2xs">
          <LearningLoader
            size={56}
            speed={2.2}
            text="Aggregating Competency Analytics..."
          />
        </div>
      ) : (
        <div className="space-y-10">
          {/* Section 1: Per-Module Competency Breakdown */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-5 h-5 text-brand-600" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Curriculum Module Mastery
                </h2>
              </div>
              <span className="text-xs text-slate-500">
                Min. 5 questions required for classification
              </span>
            </div>

            {modules.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-xs">
                No active modules found for this course.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {modules.map((mod) => {
                  const hasSufficientData = mod.questions_attempted >= 5;

                  return (
                    <div
                      key={mod.module_id}
                      className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs flex flex-col justify-between space-y-4 hover:shadow-md transition-all"
                    >
                      <div className="space-y-2">
                        <div className="flex justify-between items-start gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white line-clamp-2">
                            {mod.module_name}
                          </h3>
                        </div>

                        {/* Progress Bar */}
                        <div className="space-y-1 pt-1">
                          <div className="flex justify-between text-xs">
                            <span className="text-slate-500">Accuracy:</span>
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {hasSufficientData ? `${mod.accuracy_pct}%` : "—"}
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                !hasSufficientData
                                  ? "bg-slate-300 dark:bg-slate-700"
                                  : mod.strength === "weak"
                                  ? "bg-rose-500"
                                  : mod.strength === "moderate"
                                  ? "bg-amber-500"
                                  : "bg-brand-600"
                              }`}
                              style={{ width: `${hasSufficientData ? mod.accuracy_pct : 0}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                          <span>Attempted: <strong>{mod.questions_attempted}</strong></span>
                          <span>Correct: <strong>{mod.correct_count}</strong></span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                        {renderStrengthBadge(mod.strength, mod.questions_attempted)}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: Final Mock Qualification Trend */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-brand-50 dark:bg-brand-950 text-brand-600 rounded-xl">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    Final Mock Performance & Progression Trend
                  </h2>
                  <p className="text-xs text-slate-500">
                    Chronological qualification attempt results toward unlocking the Final Exam
                  </p>
                </div>
              </div>

              <span className="text-xs font-bold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950 px-3 py-1 rounded-full border border-brand-200 dark:border-brand-800 self-start sm:self-auto">
                Cutoff Target: {cutoffMarks}%
              </span>
            </div>

            {trendAttempts.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs">
                <Award className="w-6 h-6 mx-auto mb-2 text-slate-300 dark:text-slate-600" />
                No final mock attempts completed yet. Launch a Final Mock Exam to track your readiness.
              </div>
            ) : (
              <div className="space-y-4">
                {trendAttempts.map((attempt, idx) => {
                  const passed = attempt.percentage >= cutoffMarks;
                  const dateObj = attempt.submitted_at ? new Date(attempt.submitted_at) : null;

                  return (
                    <div
                      key={attempt.attempt_id}
                      className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/80 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-black text-sm text-slate-900 dark:text-white">
                          #{attempt.attempt_number || idx + 1}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              Final Mock Attempt {attempt.attempt_number || idx + 1}
                            </span>
                            {passed ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 dark:text-brand-300 bg-brand-100 dark:bg-brand-950 px-2 py-0.5 rounded-md">
                                <CheckCircle2 className="w-3 h-3" /> Unlocked Final Exam
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-100 dark:bg-amber-950 px-2 py-0.5 rounded-md">
                                Below Cutoff
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-500 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              {dateObj ? formatDate(dateObj) : "Recently"}
                            </span>
                            <span>
                              Score: <strong>{attempt.score}/{attempt.total_marks}</strong>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Visual Accuracy Bar */}
                      <div className="flex items-center gap-4 min-w-[200px]">
                        <div className="flex-1">
                          <div className="w-full h-3 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                passed ? "bg-green-600" : "bg-amber-500"
                              }`}
                              style={{ width: `${Math.min(attempt.percentage, 100)}%` }}
                            />
                          </div>
                        </div>
                        <span className={`text-base font-black tabular-nums ${
                          passed ? "text-green-600" : "text-amber-600"
                        }`}>
                          {attempt.percentage}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
