"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import {
  submitMockExamAttemptApi,
  getMockExamAttemptApi,
  MockExamQuestion,
} from "@/lib/mockExams/api";
import {
  Clock,
  Flag,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { ProtectedText } from "@/components/common/ProtectedText";
import { LearningLoader } from "@/components/common/LearningLoader";

export default function TakeMockExamPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const resolvedParams = use(params);
  const attemptId = Number(resolvedParams.attemptId);
  const router = useRouter();

  const [questions, setQuestions] = useState<MockExamQuestion[]>([]);
  const [examTitle, setExamTitle] = useState("Mock Examination");
  const [durationMins, setDurationMins] = useState(60);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);

  // User answers map: { [question_id]: selected_option_id }
  const [selectedAnswers, setSelectedAnswers] = useState<{ [qId: number]: number }>({});
  const [markedQuestions, setMarkedQuestions] = useState<{ [qId: number]: boolean }>({});

  // Countdown timer
  const [secondsRemaining, setSecondsRemaining] = useState<number>(3600);
  const [submitting, setSubmitting] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);

  useEffect(() => {
    setLoading(true);

    // 1. Try local storage hydration first
    if (typeof window !== "undefined") {
      try {
        const cached = localStorage.getItem(`citech_mock_exam_${attemptId}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.questions && parsed.questions.length > 0) {
            setQuestions(parsed.questions);
            setExamTitle(
              parsed.exam?.exam_source === "final_mock"
                ? "Final Mock Qualification Examination"
                : parsed.exam?.exam_source === "lesson"
                ? "Lesson Modular Mock Exam"
                : "Mixed Curriculum Mock Exam"
            );
            const duration = (parsed.exam?.duration_mins || 60) * 60;
            setSecondsRemaining(duration);
            setDurationMins(parsed.exam?.duration_mins || 60);
            setLoading(false);
            return;
          }
        }
      } catch (err) {
        console.warn("Could not read local mock exam cache:", err);
      }
    }

    // 2. Fetch from backend API
    getMockExamAttemptApi(attemptId)
      .then((data) => {
        if (data.mockExam) {
          setExamTitle(
            data.mockExam.examSource === "final_mock"
              ? "Final Mock Qualification Examination"
              : "Mock Examination"
          );
        }
      })
      .catch((err) => {
        console.warn("getMockExamAttemptApi error:", err);
      })
      .finally(() => setLoading(false));
  }, [attemptId]);

  // Live Timer Interval
  useEffect(() => {
    if (secondsRemaining <= 0) return;
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmitMockExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsRemaining]);

  const currentQ: MockExamQuestion | undefined = questions[currentIndex];
  const progressPct = questions.length > 0 ? Math.round(((currentIndex + 1) / questions.length) * 100) : 0;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleSelectOption = (qId: number, optionId: number) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optionId }));
  };

  const toggleMarkForReview = (qId: number) => {
    setMarkedQuestions((prev) => ({ ...prev, [qId]: !prev[qId] }));
  };

  const handleSubmitMockExam = async () => {
    setSubmitting(true);
    try {
      const answersPayload = Object.entries(selectedAnswers).map(([qId, optId]) => ({
        question_id: Number(qId),
        selected_option_id: optId,
      }));

      const results = await submitMockExamAttemptApi(attemptId, {
        answers: answersPayload,
      });

      if (typeof window !== "undefined") {
        localStorage.setItem(`citech_mock_results_${attemptId}`, JSON.stringify(results));
      }

      router.push(`/student/practice-questions/${attemptId}/results`);
    } catch (err: any) {
      alert(err.message || "Failed to submit mock exam");
      setSubmitting(false);
    }
  };

  const isLowTime = secondsRemaining < 300;

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <LearningLoader
          size={64}
          speed={2.2}
          text="Preparing your exam..."
        />
      </div>
    );
  }

  return (
    <div className="text-slate-900 dark:text-slate-100 font-sans">
      {/* Title and timer: a plain heading, not a separate header bar */}
      <div className="mb-4 flex items-center justify-between gap-4">
        <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white line-clamp-1">
          {examTitle}
        </h1>

        {/* Live Timer */}
        <div
          className={`flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 border transition-all ${
            isLowTime
              ? "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-600 font-bold animate-pulse"
              : "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200"
          }`}
        >
          <Clock className={`w-4 h-4 ${isLowTime ? "text-rose-600" : "text-brand-600"}`} />
          <span className="text-xs font-bold tracking-wide tabular-nums">
            {formatTime(secondsRemaining)} remaining
          </span>
        </div>
      </div>

      {/*
        Question and palette. On desktop this fits the window, so Previous / Next
        and Submit are always in view and only a long question scrolls inside its card.
      */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_17.5rem] gap-4 lg:gap-6 lg:h-[calc(100dvh-12rem)] lg:min-h-[30rem]">
        {/* Question card */}
        <section className="min-w-0 flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs lg:min-h-0">
          <div className="shrink-0 px-5 sm:px-6 pt-4 pb-3.5 border-b border-slate-100 dark:border-slate-800 space-y-2.5">
            <div className="flex justify-between items-center gap-3">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Question {currentIndex + 1} of {questions.length}
              </h2>
              {currentQ && (
                <button
                  type="button"
                  onClick={() => toggleMarkForReview(currentQ.question_id)}
                  className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1 rounded-lg border transition-all cursor-pointer ${
                    markedQuestions[currentQ.question_id]
                      ? "bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-brand-600"
                  }`}
                >
                  <Flag className="w-3.5 h-3.5" />
                  {markedQuestions[currentQ.question_id] ? "Marked for Review" : "Mark for Review"}
                </button>
              )}
            </div>

            {/* Progress Bar */}
            <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-brand-600 rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {currentQ && (
            <>
              {/* Question and options: the only part that scrolls */}
              <div className="flex-1 min-h-0 lg:overflow-y-auto px-5 sm:px-6 py-5">
                {/* Question Text wrapped with ProtectedText */}
                <ProtectedText as="div" className="mb-5">
                  <p className="text-base lg:text-[1.05rem] font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    {currentQ.question_text}
                  </p>
                </ProtectedText>

                {/* Options List */}
                <div className="space-y-2.5">
                  {currentQ.options.map((opt, idx) => {
                    const letter = String.fromCharCode(65 + idx);
                    const isSelected = selectedAnswers[currentQ.question_id] === opt.option_id;

                    return (
                      <label
                        key={opt.option_id}
                        onClick={() => handleSelectOption(currentQ.question_id, opt.option_id)}
                        className={`relative flex items-start gap-3.5 px-4 py-3 rounded-xl border transition-all cursor-pointer ${
                          isSelected
                            ? "bg-brand-50/60 dark:bg-brand-950/30 border-brand-500 dark:border-brand-600 shadow-xs ring-2 ring-brand-500/20"
                            : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`mock_q_${currentQ.question_id}`}
                          checked={isSelected}
                          onChange={() => {}}
                          className="w-4 h-4 text-brand-600 border-slate-300 focus:ring-brand-500 cursor-pointer mt-0.5"
                        />
                        <ProtectedText as="div" className="flex-1">
                          <span
                            className={`text-xs font-bold mr-2 ${
                              isSelected ? "text-brand-700 dark:text-brand-300" : "text-slate-500"
                            }`}
                          >
                            {letter}.
                          </span>
                          <span
                            className={`text-sm ${
                              isSelected
                                ? "font-semibold text-slate-900 dark:text-white"
                                : "text-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {opt.option_text}
                          </span>
                        </ProtectedText>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Navigation Controls: always directly under the question */}
              <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/60 rounded-b-2xl flex items-center justify-between">
                <button
                  type="button"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(prev - 1, 0))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={currentIndex === questions.length - 1}
                  onClick={() => setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1))}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-all"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </section>

        {/* Question palette */}
        <aside className="flex flex-col bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-4 lg:min-h-0">
          <div className="flex-1 min-h-0 lg:overflow-y-auto">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white mb-3">
              Question Palette
            </h3>

            {/* Legend */}
            <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] mb-4">
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-brand-600" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Answered</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded border-2 border-brand-600 bg-white" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Current</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded bg-amber-400" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Marked</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded border border-slate-300 dark:border-slate-700" />
                <span className="text-slate-600 dark:text-slate-400 font-medium">Not Visited</span>
              </div>
            </div>

            {/* Grid */}
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = !!selectedAnswers[q.question_id];
                const isMarked = !!markedQuestions[q.question_id];

                return (
                  <button
                    key={q.question_id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-9 rounded-lg text-xs font-bold transition-all cursor-pointer relative ${
                      isCurrent
                        ? "border-2 border-brand-600 bg-white dark:bg-slate-900 text-brand-600 shadow-sm ring-2 ring-brand-500/20"
                        : isMarked
                        ? "bg-amber-400 text-slate-900"
                        : isAnswered
                        ? "bg-brand-600 text-white"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="shrink-0 pt-4 mt-3 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-2.5 text-center">
              {Object.keys(selectedAnswers).length} of {questions.length} answered
            </p>
            <button
              type="button"
              onClick={() => setShowSubmitModal(true)}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 active:scale-[0.98] text-white font-bold text-xs shadow-md shadow-brand-600/20 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Submit Examination
            </button>
          </div>
        </aside>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-brand-50 dark:bg-brand-950 text-brand-600 rounded-2xl">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Submit Mock Examination?
                </h3>
                <p className="text-xs text-slate-500">
                  {Object.keys(selectedAnswers).length} of {questions.length} questions answered
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Once submitted, your responses will be scored server-side. You will receive immediate performance feedback and final qualification updates.
            </p>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex gap-3">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="flex-1 py-2.5 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Continue Test
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitMockExam}
                className="flex-1 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-md shadow-brand-600/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> Scoring...
                  </>
                ) : (
                  "Confirm Submit"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
