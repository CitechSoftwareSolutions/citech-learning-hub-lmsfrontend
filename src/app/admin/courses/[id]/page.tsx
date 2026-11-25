"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  getFinalExamCutoffApi,
  setFinalExamCutoffApi,
} from "@/lib/mockExams/api";
import { getCourses, Course } from "@/lib/api";
import {
  Sliders,
  Award,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Settings,
  ShieldCheck,
} from "lucide-react";

export default function AdminCourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const courseId = Number(resolvedParams.id);

  const [course, setCourse] = useState<Course | null>(null);
  const [cutoffMarks, setCutoffMarks] = useState<number>(70);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      getCourses().then((list) => {
        const found = list.find((c) => c.course_id === courseId);
        if (found) setCourse(found);
      }),
      getFinalExamCutoffApi(courseId).then((data) => {
        if (data && typeof data.cutoff_marks === "number") {
          setCutoffMarks(data.cutoff_marks);
        }
      }),
    ])
      .catch((err) => console.warn("Failed to load course details:", err))
      .finally(() => setLoading(false));
  }, [courseId]);

  const handleSaveCutoff = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setToast(null);

    try {
      await setFinalExamCutoffApi(courseId, cutoffMarks);
      setToast({
        type: "success",
        message: `Final exam qualification cutoff updated to ${cutoffMarks}% successfully.`,
      });
      setTimeout(() => setToast(null), 4000);
    } catch (err: any) {
      setToast({
        type: "error",
        message: err.message || "Failed to update cutoff threshold",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto font-sans space-y-8">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 p-4 rounded-2xl border shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
            toast.type === "success"
              ? "bg-brand-50 dark:bg-brand-950 border-brand-300 dark:border-brand-800 text-brand-800 dark:text-brand-300"
              : "bg-rose-50 dark:bg-rose-950 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-300"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-brand-600" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600" />
          )}
          <span className="text-xs font-bold">{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-brand-600 transition-colors mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to All Courses
          </Link>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-brand-600 text-white rounded-xl shadow-xs">
              <Settings className="w-5 h-5" />
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {course?.course_name || `Course #${courseId}`} Settings
            </h1>
          </div>
          <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 mt-1">
            Configure examination thresholds, curriculum gating, and view cohort analytics.
          </p>
        </div>

        <Link
          href={`/admin/courses/${courseId}/analytics`}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 rounded-xl text-xs font-bold hover:bg-brand-100 transition-all cursor-pointer shadow-2xs self-start md:self-auto"
        >
          <BarChart3 className="w-4 h-4" /> View Cohort Analytics <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-16 text-center text-slate-400 space-y-2">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-brand-600" />
          <p className="text-xs font-semibold">Loading course configuration...</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Section: Final Exam Cutoff Settings */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-xs space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="p-2 bg-brand-50 dark:bg-brand-950 text-brand-600 rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Final Exam Qualification Cutoff Threshold
                </h2>
                <p className="text-xs text-slate-500">
                  Students must achieve this percentage score in the Final Mock Exam to unlock the official Final Exam.
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveCutoff} className="space-y-6 max-w-lg">
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Cutoff Percentage (%)
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    required
                    value={cutoffMarks}
                    onChange={(e) => setCutoffMarks(Number(e.target.value))}
                    className="w-32 px-4 py-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-lg font-black text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500"
                  />
                  <span className="text-base font-bold text-slate-400">% minimum required to pass</span>
                </div>
                <p className="text-[11px] text-slate-500">
                  A common pass benchmark for mock exams is 70%.
                </p>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 bg-brand-600 hover:bg-brand-700 active:scale-[0.98] text-white font-bold text-xs rounded-xl shadow-md shadow-brand-600/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Saving Threshold...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Save Cutoff Settings
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
