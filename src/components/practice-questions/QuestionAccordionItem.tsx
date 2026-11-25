"use client";

import React, { useState, useEffect } from "react";
import { ChevronDown, Loader2, CheckCircle2, FileText } from "lucide-react";
import { PracticeQuestion, checkPracticeQuestion, CheckAnswerResult } from "@/lib/api";
import FeedbackBox from "./FeedbackBox";
import { ProtectedText } from "@/components/common/ProtectedText";
import { RichTextEditor } from "@/components/common/RichTextEditor";

interface QuestionAccordionItemProps {
  question: PracticeQuestion;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  studentId: number;
  onQuestionReviewed?: (questionId: number) => void;
}

export const QuestionAccordionItem: React.FC<QuestionAccordionItemProps> = ({
  question,
  index,
  isExpanded,
  onToggle,
  studentId,
  onQuestionReviewed,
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

  useEffect(() => {
    if (question.selected_option_id !== null) {
      setSelectedOptionId(question.selected_option_id);
    }
    if (question.user_answer_text) {
      setUserAnswerText(question.user_answer_text);
    }
    if (question.is_reviewed) {
      setCheckResult({
        is_correct: question.is_correct ?? true,
        correct_option_id: question.correct_option_id ?? null,
        explanation: question.explanation || "Question reviewed.",
      });
    } else {
      setCheckResult(null);
    }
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

  // Provide synthetic options for True/False questions if not present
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

  // Fallback check query if reviewed question feedback is somehow missing explanation
  useEffect(() => {
    let isMounted = true;
    if (
      isExpanded &&
      question.is_reviewed &&
      !checkResult &&
      !isChecking
    ) {
      setIsChecking(true);
      checkPracticeQuestion(question.question_id, {
        student_id: studentId,
        selected_option_id: selectedOptionId,
        answer_text: userAnswerText,
      })
        .then((res) => {
          if (isMounted) {
            setCheckResult(res);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (isMounted) {
            setIsChecking(false);
          }
        });
    }
    return () => {
      isMounted = false;
    };
  }, [isExpanded, question.is_reviewed, question.question_id, selectedOptionId, userAnswerText, checkResult, isChecking, studentId]);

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
    } catch (err: any) {
      setError(err?.message || "Failed to verify answer. Please try again.");
    } finally {
      setIsChecking(false);
    }
  };

  const optionLetters = ["A", "B", "C", "D", "E", "F", "G", "H"];

  return (
    <div className="bg-surface border border-outline-variant rounded-2xl overflow-hidden shadow-xs transition-all">
      {/* Accordion Header Button */}
      <button
        type="button"
        id={`question-header-${question.question_id}`}
        aria-expanded={isExpanded}
        aria-controls={`question-content-${question.question_id}`}
        onClick={onToggle}
        className="w-full text-left p-lg flex items-center justify-between gap-md hover:bg-surface-variant/40 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
      >
        <div className="flex-1 min-w-0 pr-2">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Question {index}:
            </span>
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-surface-variant text-on-surface-variant">
              {qTypeLower.replace("_", " ")}
            </span>
          </div>
          <ProtectedText as="div">
            <p
              className={`text-sm font-semibold text-on-surface leading-snug ${
                !isExpanded ? "line-clamp-2" : ""
              }`}
            >
              {question.question_text}
            </p>
          </ProtectedText>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {question.is_reviewed && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-600 bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-800/60 px-2.5 py-1 rounded-full">
              <CheckCircle2 className="w-3 h-3" /> Reviewed
            </span>
          )}
          <ChevronDown
            className={`w-5 h-5 text-on-surface-variant transition-transform duration-200 motion-reduce:transition-none ${
              isExpanded ? "rotate-180 text-primary" : ""
            }`}
          />
        </div>
      </button>

      {/* Accordion Content Body */}
      {isExpanded && (
        <div
          id={`question-content-${question.question_id}`}
          role="region"
          aria-labelledby={`question-header-${question.question_id}`}
          className="p-lg pt-2 border-t border-outline-variant/60 space-y-md animate-in fade-in duration-200"
        >
          {/* Full Question Text */}
          <ProtectedText as="div" className="bg-surface-variant/50 p-4 rounded-xl border border-outline-variant/40">
            <p className="text-sm font-medium text-on-surface leading-relaxed whitespace-pre-line font-body-md">
              {question.question_text}
            </p>
          </ProtectedText>

          {/* Options List for MCQ / Single Choice / Matching / TRUE_FALSE */}
          {isOptionType && (
            <div
              role="radiogroup"
              aria-label={`Options for Question ${index}`}
              className={isTrueFalse ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : "space-y-2.5"}
            >
              {displayOptions.map((opt, i) => {
                const letter = optionLetters[i] || `${i + 1}`;
                const isSelected = selectedOptionId === opt.option_id;

                const isCorrectOption =
                  checkResult && checkResult.correct_option_id === opt.option_id;
                const isUserSelectedAndIncorrect =
                  checkResult && !checkResult.is_correct && isSelected;

                let optionRowStyle =
                  "bg-surface border-outline-variant hover:border-outline hover:bg-surface-variant/30";

                if (checkResult) {
                  if (isCorrectOption) {
                    optionRowStyle =
                      "bg-brand-50/60 dark:bg-brand-950/30 border-brand-400 dark:border-brand-600 ring-1 ring-brand-400/40";
                  } else if (isUserSelectedAndIncorrect) {
                    optionRowStyle =
                      "bg-rose-50/60 dark:bg-rose-950/30 border-rose-400 dark:border-rose-600 ring-1 ring-rose-400/40";
                  }
                } else if (isSelected) {
                  optionRowStyle =
                    "bg-brand-50/50 dark:bg-brand-950/30 border-primary ring-2 ring-primary/20";
                }

                return (
                  <label
                    key={opt.option_id}
                    className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer ${optionRowStyle}`}
                  >
                    <input
                      type="radio"
                      name={`question-${question.question_id}`}
                      value={opt.option_id}
                      checked={isSelected}
                      onChange={() => setSelectedOptionId(opt.option_id)}
                      className="w-4 h-4 text-primary focus:ring-primary/20 cursor-pointer shrink-0"
                    />
                    <span
                      className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                        isCorrectOption
                          ? "bg-brand-600 text-white"
                          : isUserSelectedAndIncorrect
                          ? "bg-rose-600 text-white"
                          : isSelected
                          ? "bg-primary text-white"
                          : "bg-surface-variant text-on-surface-variant"
                      }`}
                    >
                      {letter}
                    </span>
                    <ProtectedText as="div" className="flex-1 text-sm font-bold text-on-surface leading-snug">
                      {opt.option_text}
                      {isCorrectOption && (
                        <span className="ml-2 inline-flex items-center text-xs font-bold text-brand-700 dark:text-brand-300 bg-brand-100 dark:bg-brand-900/60 px-2 py-0.5 rounded-md">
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
                <FileText className="w-4 h-4 text-primary" /> Your Answer / Key Findings
              </label>
              <RichTextEditor
                value={userAnswerText}
                onChange={setUserAnswerText}
                placeholder="Type your short answer, key points, or numerical values..."
                minHeight="100px"
              />
            </div>
          )}

          {/* Action Row & Error Banner */}
          {error && (
            <p className="text-xs font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/30 p-3 rounded-xl border border-rose-200 dark:border-rose-800">
              {error}
            </p>
          )}

          <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-md">
            <button
              type="button"
              disabled={
                (isOptionType && !selectedOptionId) ||
                (isShortAnswer && !userAnswerText.trim()) ||
                isChecking
              }
              onClick={handleCheckAnswer}
              className="inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-[#1d4ed8] hover:bg-[#1e40af] active:scale-[0.99] px-6 py-2.5 rounded-xl shadow-xs transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isChecking ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Checking...
                </>
              ) : checkResult ? (
                "Re-check Answer"
              ) : isOptionType ? (
                "Check Answer"
              ) : (
                "Submit Short Answer"
              )}
            </button>
          </div>

          {/* Feedback Box Result */}
          {checkResult && (
            <div className="mt-md">
              <FeedbackBox
                isCorrect={checkResult.is_correct}
                explanation={checkResult.explanation}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default QuestionAccordionItem;
