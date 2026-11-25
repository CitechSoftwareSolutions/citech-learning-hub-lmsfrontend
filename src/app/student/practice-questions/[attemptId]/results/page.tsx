"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  getMockExamAttemptApi,
  getAttemptReviewApi,
  AttemptReview as AttemptReviewData,
  SubmitMockExamResponse,
} from "@/lib/mockExams/api";
import { AttemptReview } from "@/components/practice-questions/AttemptReview";
import {
  Trophy,
  Award,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  BarChart2,
  RefreshCw,
  Lock,
  Loader2,
} from "lucide-react";
import { LearningLoader } from "@/components/common/LearningLoader";

export default function MockExamResultsPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const resolvedParams = use(params);
  const attemptId = Number(resolvedParams.attemptId);
  const router = useRouter();

  const [results, setResults] = useState<SubmitMockExamResponse | null>(null);
  const [attemptDetails, setAttemptDetails] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [review, setReview] = useState<AttemptReviewData | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewLoading, setReviewLoading] = useState(true);
  const [reviewReload, setReviewReload] = useState(0);

  // Every question with the correct answer and the explanations
  useEffect(() => {
    let alive = true;
    setReviewLoading(true);
    setReviewError(null);
    getAttemptReviewApi(attemptId)
      .then((data) => {
        if (alive) setReview(data);
      })
      .catch((err: Error) => {
        if (alive) setReviewError(err.message || "The review could not be loaded");
      })
      .finally(() => {
        if (alive) setReviewLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [attemptId, reviewReload]);

  // Arriving from "Review" on the Practice Questions page: go straight to the review
  useEffect(() => {
    if (review && typeof window !== "undefined" && new URLSearchParams(window.location.search).get("review") === "1") {
      document.getElementById("review")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [review]);

  useEffect(() => {
    // Check localStorage cached submission result
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem(`citech_mock_results_${attemptId}`);
        if (cached) {
          setResults(JSON.parse(cached));
        }
      } catch {}
    }

    // Also fetch attempt details from API
    getMockExamAttemptApi(attemptId)
      .then((data) => {
        setAttemptDetails(data);
        if (data) {
          setResults((prev) => ({
            score: data.score ?? prev?.score ?? 0,
            total_marks: data.totalMarks ?? prev?.total_marks ?? 0,
            percentage: data.percentage ?? prev?.percentage ?? 0,
            is_above_cutoff: data.isAboveCutoff ?? prev?.is_above_cutoff ?? null,
            attempts_remaining: prev?.attempts_remaining ?? null,
            is_eligible_for_final_exam: prev?.is_eligible_for_final_exam ?? null,
          }));
        }
      })
      .catch((err) => console.warn("Failed to load attempt details:", err))
      .finally(() => setLoading(false));
  }, [attemptId]);

  if (loading && !results) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center font-sans p-6">
        <LearningLoader
          size={64}
          speed={2.2}
          text="Calculating Examination Performance..."
        />
      </main>
    );
  }

  const score = results?.score ?? 0;
  const totalMarks = results?.total_marks ?? 1;
  const percentage = results?.percentage ?? (totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0);
  // Only a final mock has a cutoff: is_above_cutoff is null for every other kind of paper
  const isFinalMock =
    attemptDetails?.mockExam?.examSource === "final_mock" ||
    (results?.is_above_cutoff !== undefined && results?.is_above_cutoff !== null);
  const passed = percentage >= 50;

  return (
    <main className="flex-1 p-6 md:p-10 max-w-4xl mx-auto w-full min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans">
      {/* Top Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-8 shadow-xs text-center space-y-6">
        <div className="inline-flex p-4 rounded-3xl bg-brand-50 dark:bg-brand-950/70 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800 shadow-sm">
          <Trophy className="w-10 h-10" />
        </div>

        <div className="space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-950 px-3 py-1 rounded-full">
            Examination Complete
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 dark:text-white">
            Performance Summary
          </h1>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Your answers have been graded against the official answer key.
          </p>
        </div>

        {/* Big Score Card */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl mx-auto pt-2">
          <div className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Score</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white mt-1">
              {score} <span className="text-sm text-slate-400 font-normal">/ {totalMarks}</span>
            </p>
          </div>

          <div className="p-5 bg-brand-50/70 dark:bg-brand-950/40 rounded-2xl border border-brand-200 dark:border-brand-800">
            <p className="text-xs font-semibold text-brand-700 dark:text-brand-400">Accuracy</p>
            <p className="text-2xl font-black text-brand-700 dark:text-brand-300 mt-1">
              {percentage}%
            </p>
          </div>

          <div className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-200 dark:border-slate-700">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Result Status</p>
            <p className={`text-base font-extrabold mt-2 flex items-center justify-center gap-1.5 ${
              passed ? "text-green-600" : "text-amber-600"
            }`}>
              {passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              {passed ? "Pass" : "Review Needed"}
            </p>
          </div>
        </div>

        {/* Final Mock Specific Eligibility / Cutoff Banners */}
        {isFinalMock && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3 max-w-xl mx-auto text-left">
            {results?.is_eligible_for_final_exam ? (
              <div className="p-4 rounded-2xl bg-brand-50 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 flex items-start gap-3.5">
                <div className="p-2 bg-brand-600 text-white rounded-xl shrink-0 mt-0.5 shadow-sm">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-brand-900 dark:text-brand-200">
                    🎉 You've Unlocked the Final Exam!
                  </h4>
                  <p className="text-xs text-brand-700 dark:text-brand-400 mt-0.5 leading-relaxed">
                    Congratulations! Your score exceeded the required cutoff. You are now officially eligible to sit for the official Final Exam.
                  </p>
                  <Link
                    href="/student/mock-exams"
                    className="inline-flex items-center gap-1.5 mt-3 px-4 py-2 bg-brand-600 text-white font-bold text-xs rounded-xl shadow-xs hover:bg-brand-700 transition-all"
                  >
                    Go to Mock Exams <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ) : results?.attempts_remaining === 0 ? (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 flex items-start gap-3.5">
                <div className="p-2 bg-rose-600 text-white rounded-xl shrink-0 mt-0.5">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-rose-900 dark:text-rose-200">
                    Attempts Limit Reached
                  </h4>
                  <p className="text-xs text-rose-700 dark:text-rose-400 mt-0.5 leading-relaxed">
                    You have used all 3 final mock attempts. Please contact your instructor or administrator to reset your attempts so you can re-qualify.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-start gap-3.5">
                <div className="p-2 bg-amber-600 text-white rounded-xl shrink-0 mt-0.5">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-extrabold text-amber-900 dark:text-amber-200">
                    {results?.attempts_remaining ?? 2} Final Mock Attempts Remaining
                  </h4>
                  <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5 leading-relaxed">
                    Score at or above the course cutoff threshold to permanently unlock the Final Exam.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions Row */}
        <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/student/practice-questions"
            className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-md shadow-brand-600/20 flex items-center gap-2 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" /> Take Another Practice Paper
          </Link>
          <Link
            href="/student/analytics"
            className="px-6 py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs rounded-xl border border-slate-200 dark:border-slate-700 flex items-center gap-2 transition-all cursor-pointer"
          >
            <BarChart2 className="w-4 h-4" /> View Module Strength Analytics
          </Link>
        </div>
      </div>

      {/* Review: each question with the correct answer and explanations */}
      <div id="review" className="mt-8 scroll-mt-6">
        {reviewLoading ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading your review…
          </div>
        ) : review ? (
          <AttemptReview review={review} />
        ) : (
          <div role="alert" className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">The answer review isn&apos;t available right now</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{reviewError}</p>
            <button
              type="button"
              onClick={() => setReviewReload((n) => n + 1)}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Try again
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
