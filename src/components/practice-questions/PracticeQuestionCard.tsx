"use client";

import React, { useState, useEffect } from "react";
import {
  Loader2,
  CheckCircle2,
  FileText,
  ArrowLeft,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { PracticeQuestion, checkPracticeQuestion, CheckAnswerResult } from "@/lib/api";
import FeedbackBox from "./FeedbackBox";
import { ProtectedText } from "@/components/common/ProtectedText";
import { RichTextEditor } from "@/components/common/RichTextEditor";

interface PracticeQuestionCardProps {
  question: PracticeQuestion;
  currentIndex: number;
  totalQuestions: number;
  studentId: number;
  onQuestionReviewed?: (questionId: number) => void;
  onNext: () => void;
  onPrevious: () => void;
  hasNext: boolean;
  hasPrevious: boolean;
  questions: PracticeQuestion[];
  onJumpToQuestion: (index: number) => void;
}

export const PracticeQuestionCard: React.FC<PracticeQuestionCardProps> = ({
  question,
  currentIndex,
  totalQuestions,
  studentId,
  onQuestionReviewed,
  onNext,
  onPrevious,
  hasNext,
  hasPrevious,
  questions,
  onJumpToQuestion,
}) => {
  const [selectedOptionId, setSelectedOptionId] = useState<number | null>(
    question.selected_option_id
  );
  const [userAnswerText, setUserAnswerText] = useState<string>(
    question.user_answer_text || ""
  );
  const [checkResult, setCheckResult] = useState<CheckAnswerResult | null>(() => {
    if (question.is_reviewed) {
      return {
        is_correct: question.is_correct ?? true,
        correct_option_id: question.correct_option_id ?? null,
        explanation: question.explanation || "Question reviewed.",
      };
    }
    return null;
  });
  const [isChecking, setIsChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync state when question prop changes
  useEffect(() => {
    setSelectedOptionId(question.selected_option_id);
    setUserAnswerText(question.user_answer_text || "");
    if (question.is_reviewed) {
      setCheckResult({
        is_correct: question.is_correct ?? true,
        correct_option_id: question.correct_option_id ?? null,
        explanation: question.explanation || "Question reviewed.",
      });
    } else {
      setCheckResult(null);
    }
    setError(null);
  }, [
    question.question_id,
    question.selected_option_id,
    question.user_answer_text,
    question.is_reviewed,
    question.is_correct,
    question.correct_option_id,
    question.explanation,
  ]);

  const qTypeLower = (question.question_type || "").toLowerCase();
  const isTrueFalse = qTypeLower === "true_false";

  // Synthetic options for True/False questions if not present
  const displayOptions =
    question.options && question.options.length > 0
      ? question.options
      : isTrueFalse
      ? [
          { option_id: 100001, option_text: "True" },
          { option_id: 100002, option_text: "False" },
        ]
      : [];

  const isOptionType =
    displayOptions.length > 0 &&
    qTypeLower !== "short_answer" &&
    qTypeLower !== "essay";

  const isShortAnswer = qTypeLower === "short_answer" || qTypeLower === "essay";

  const handleCheckAnswer = async () => {
    if (isOptionType && !selectedOptionId && !question.is_reviewed) return;
    if (isShortAnswer && !userAnswerText.trim() && !question.is_reviewed) return;

    setIsChecking(true);
    setError(null);
    try {
      const payload = isOptionType
        ? { student_id: studentId, selected_option_id: selectedOptionId! }
        : { student_id: studentId, answer_text: userAnswerText };

      const res = await checkPracticeQuestion(question.question_id, payload);
      setCheckResult(res);
      if (onQuestionReviewed) {
        onQuestionReviewed(question.question_id);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to verify answer. Please try again.";
      setError(msg);
    } finally {
      setIsChecking(false);
    }
  };

  const optionLetters = ["A", "B", "C", "D", "E", "F", "G", "H"];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-xs space-y-0">
      {/* Top Question Status & Quick Navigator Bar */}
      <div className="p-4 sm:p-5 bg-slate-50/80 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-700 dark:text-brand-400 bg-brand-100 dark:bg-brand-950/60 px-3 py-1 rounded-xl">
              Question {currentIndex + 1} of {totalQuestions}
            </span>
            <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-lg bg-slate-200/80 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {qTypeLower.replace("_", " ")}
            </span>
          </div>
          {question.is_reviewed && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 px-2.5 py-0.5 rounded-full">
              <CheckCircle2 className="w-3.5 h-3.5" /> Reviewed
            </span>
          )}
        </div>

        {/* Top Mini Step Switcher */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!hasPrevious}
            onClick={onPrevious}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700/80 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <button
            type="button"
            disabled={!hasNext}
            onClick={onNext}
            className="inline-flex items-center gap-1 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 px-3.5 py-1.5 rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
          >
            <span className="hidden sm:inline">Next</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Question Card Body */}
      <div className="p-5 sm:p-7 space-y-6">
        {/* Full Question Text */}
        <div className="bg-slate-50 dark:bg-slate-950/50 p-5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80">
          <ProtectedText as="div">
            <p className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 leading-relaxed whitespace-pre-line font-sans">
              {question.question_text}
            </p>
          </ProtectedText>
        </div>

        {/* Options List for MCQ / Single Choice / Matching / TRUE_FALSE */}
        {isOptionType && (
          <div
            role="radiogroup"
            aria-label={`Options for Question ${currentIndex + 1}`}
            className={isTrueFalse ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : "space-y-3"}
          >
            {displayOptions.map((opt, i) => {
              const letter = optionLetters[i] || `${i + 1}`;
              const isSelected = selectedOptionId === opt.option_id;

              const isCorrectOption =
                checkResult && checkResult.correct_option_id === opt.option_id;
              const isUserSelectedAndIncorrect =
                checkResult && !checkResult.is_correct && isSelected;

              let optionRowStyle =
                "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand-500/50 hover:bg-brand-50/20 dark:hover:bg-slate-800/40";

              if (checkResult) {
                if (isCorrectOption) {
                  optionRowStyle =
                    "bg-brand-50/80 dark:bg-brand-950/40 border-brand-500 dark:border-brand-500 ring-2 ring-brand-500/20";
                } else if (isUserSelectedAndIncorrect) {
                  optionRowStyle =
                    "bg-rose-50/80 dark:bg-rose-950/40 border-rose-500 dark:border-rose-500 ring-2 ring-rose-500/20";
                }
              } else if (isSelected) {
                optionRowStyle =
                  "bg-brand-50/50 dark:bg-brand-950/30 border-brand-600 ring-2 ring-brand-600/20";
              }

              return (
                <label
                  key={opt.option_id}
                  className={`flex items-start sm:items-center gap-3.5 p-4 rounded-2xl border transition-all cursor-pointer shadow-2xs ${optionRowStyle}`}
                >
                  <input
                    type="radio"
                    name={`question-${question.question_id}`}
                    value={opt.option_id}
                    checked={isSelected}
                    onChange={() => setSelectedOptionId(opt.option_id)}
                    className="w-4 h-4 text-brand-600 focus:ring-brand-500/20 cursor-pointer shrink-0 mt-0.5 sm:mt-0"
                  />
                  <span
                    className={`w-8 h-8 rounded-xl text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                      isCorrectOption
                        ? "bg-brand-600 text-white shadow-xs"
                        : isUserSelectedAndIncorrect
                        ? "bg-rose-600 text-white shadow-xs"
                        : isSelected
                        ? "bg-brand-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    {letter}
                  </span>
                  <ProtectedText as="div" className="flex-1 text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                    {opt.option_text}
                    {isCorrectOption && (
                      <span className="ml-2.5 inline-flex items-center text-xs font-bold text-brand-700 dark:text-brand-300 bg-brand-100 dark:bg-brand-900/60 px-2.5 py-0.5 rounded-lg">
                        Correct Answer
                      </span>
                    )}
                  </ProtectedText>
                </label>
              );
            })}
          </div>
        )}

        {/* Short Answer Input Field */}
        {isShortAnswer && (
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
              <FileText className="w-4 h-4 text-brand-600" /> Your Answer / Key Points
            </label>
            <RichTextEditor
              value={userAnswerText}
              onChange={setUserAnswerText}
              placeholder="Type your short answer, key points, or numerical values..."
              minHeight="120px"
            />
          </div>
        )}

        {/* Error Banner */}
        {error && (
          <p className="text-xs font-semibold text-rose-600 bg-rose-50 dark:bg-rose-950/30 p-3.5 rounded-xl border border-rose-200 dark:border-rose-800">
            {error}
          </p>
        )}

        {/* Check Answer Action Button */}
        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            disabled={
              (isOptionType && !selectedOptionId) ||
              (isShortAnswer && !userAnswerText.trim()) ||
              isChecking
            }
            onClick={handleCheckAnswer}
            className="inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 active:scale-[0.99] px-7 py-3 rounded-2xl shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isChecking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Checking...
              </>
            ) : checkResult ? (
              <>
                <RotateCcw className="w-4 h-4" /> Re-check Answer
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Check Answer
              </>
            )}
          </button>
        </div>

        {/* Feedback & Explanation Box */}
        {checkResult && (
          <div className="pt-2 animate-in fade-in-0 duration-200">
            <FeedbackBox
              isCorrect={checkResult.is_correct}
              explanation={checkResult.explanation}
            />
          </div>
        )}
      </div>

      {/* Bottom Sticky-style Navigation Toolbar with Question Switcher */}
      <div className="p-4 sm:p-5 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex flex-col gap-4">
        {/* Quick Question Jump Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 shrink-0 mr-1">
            Questions:
          </span>
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isReviewed = q.is_reviewed;

            return (
              <button
                key={q.question_id}
                type="button"
                onClick={() => onJumpToQuestion(idx)}
                title={`Question ${idx + 1}${isReviewed ? " (Reviewed)" : ""}`}
                className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                  isCurrent
                    ? "bg-brand-600 text-white shadow-xs ring-2 ring-brand-600/30 scale-105"
                    : isReviewed
                    ? "bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 border border-brand-300 dark:border-brand-800 hover:bg-brand-200"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        {/* Main Prev / Next Buttons */}
        <div className="flex items-center justify-between gap-3 pt-2">
          <button
            type="button"
            disabled={!hasPrevious}
            onClick={onPrevious}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 px-6 py-2.5 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-700/80 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous Question
          </button>

          <span className="hidden sm:inline text-xs font-bold text-slate-500">
            {currentIndex + 1} of {totalQuestions}
          </span>

          <button
            type="button"
            disabled={!hasNext}
            onClick={onNext}
            className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-brand-600 hover:bg-brand-700 px-7 py-2.5 rounded-2xl disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-xs"
          >
            Next Question
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default PracticeQuestionCard;
