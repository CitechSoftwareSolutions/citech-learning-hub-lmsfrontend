"use client";

import React, { useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, Lightbulb, MinusCircle, XCircle } from "lucide-react";
import type { AttemptReview as AttemptReviewData, ReviewOption, ReviewQuestion, ReviewQuestionStatus } from "@/lib/mockExams/api";
import { ProtectedText } from "@/components/common/ProtectedText";

type Filter = "all" | ReviewQuestionStatus;

const STATUS_STYLE: Record<ReviewQuestionStatus, { label: string; badge: string; icon: React.ReactNode }> = {
  correct: {
    label: "Correct",
    badge: "bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800",
    icon: <CheckCircle2 className="w-3.5 h-3.5" />,
  },
  incorrect: {
    label: "Incorrect",
    badge: "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
    icon: <XCircle className="w-3.5 h-3.5" />,
  },
  unanswered: {
    label: "Not answered",
    badge: "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800",
    icon: <MinusCircle className="w-3.5 h-3.5" />,
  },
};

function optionTone(option: ReviewOption) {
  if (option.is_correct) {
    return "bg-brand-50/70 dark:bg-brand-950/30 border-brand-300 dark:border-brand-800";
  }
  if (option.is_selected) {
    return "bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800";
  }
  return "bg-slate-50/60 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800";
}

function OptionRow({ option, letter }: { option: ReviewOption; letter: string }) {
  return (
    <div className={`rounded-xl border px-4 py-3 ${optionTone(option)}`}>
      <div className="flex items-start gap-3">
        <span className="mt-0.5 shrink-0">
          {option.is_correct ? (
            <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" aria-label="Correct answer" />
          ) : option.is_selected ? (
            <XCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" aria-label="Your answer" />
          ) : (
            <span className="block w-4 h-4 rounded-full border border-slate-300 dark:border-slate-600" />
          )}
        </span>
        <ProtectedText as="div" className="flex-1 min-w-0">
          <p className="text-sm text-slate-800 dark:text-slate-200">
            <span className="text-xs font-bold mr-2 text-slate-500">{letter}.</span>
            <span className={option.is_correct || option.is_selected ? "font-semibold" : ""}>{option.option_text}</span>
            {option.is_correct && option.is_selected && (
              <span className="ml-2 text-[11px] font-bold text-green-700 dark:text-green-300">Your answer · Correct</span>
            )}
            {option.is_correct && !option.is_selected && (
              <span className="ml-2 text-[11px] font-bold text-green-700 dark:text-green-300">Correct answer</span>
            )}
            {!option.is_correct && option.is_selected && (
              <span className="ml-2 text-[11px] font-bold text-rose-700 dark:text-rose-300">Your answer</span>
            )}
          </p>
          {option.explanation && (
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-line">{option.explanation}</p>
          )}
        </ProtectedText>
      </div>
    </div>
  );
}

function QuestionCard({ question, defaultOpen }: { question: ReviewQuestion; defaultOpen: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const status = STATUS_STYLE[question.status];
  const isTyped = question.question_type === "short_answer" || question.question_type === "essay";
  const hasAnyExplanation = Boolean(question.explanation) || question.options.some((o) => o.explanation);

  return (
    <article className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-start gap-3 px-5 py-4 text-left cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
      >
        <span className="shrink-0 mt-0.5 text-xs font-extrabold text-slate-500">Q{question.question_order}</span>
        <span className={`flex-1 min-w-0 text-sm font-semibold text-slate-900 dark:text-slate-100 ${open ? "" : "line-clamp-2"}`}>
          {question.question_text}
        </span>
        <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-bold ${status.badge}`}>
          {status.icon}
          {status.label}
        </span>
        <ChevronDown className={`shrink-0 w-4 h-4 mt-0.5 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
      </button>

      {open && (
        <div className="px-5 pb-5 pt-1 space-y-3 border-t border-slate-100 dark:border-slate-800">
          {isTyped && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 px-4 py-3 mt-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Your answer</p>
              <p className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-line">
                {question.answer_text || <span className="italic text-slate-400">You did not answer this question.</span>}
              </p>
            </div>
          )}

          <div className="space-y-2 pt-2">
            {isTyped && question.options.length > 0 && (
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Model answer</p>
            )}
            {question.options.map((option, idx) => (
              <OptionRow key={option.option_id} option={option} letter={String.fromCharCode(65 + idx)} />
            ))}
          </div>

          {question.status === "unanswered" && (
            <p className="text-xs text-amber-700 dark:text-amber-400">You skipped this question. The correct answer is marked above.</p>
          )}

          <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/20 border border-sky-200 dark:border-sky-900/60 px-4 py-3">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 mb-1">
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" /> Key learning point
            </p>
            {question.explanation ? (
              <ProtectedText as="div">
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">{question.explanation}</p>
              </ProtectedText>
            ) : (
              <p className="text-xs italic text-slate-500 dark:text-slate-400">
                {hasAnyExplanation ? "See the notes beside each answer above." : "No explanation has been added for this question yet."}
              </p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

/**
 * "Review your answers": every question of a submitted attempt with the correct
 * answer and the explanations. Incorrect and skipped questions open first.
 */
export function AttemptReview({ review }: { review: AttemptReviewData }) {
  const { summary } = review;
  const [filter, setFilter] = useState<Filter>(summary.incorrect + summary.unanswered > 0 ? "incorrect" : "all");

  const tabs: { value: Filter; label: string; count: number }[] = [
    { value: "all", label: "All", count: summary.total },
    { value: "incorrect", label: "Incorrect", count: summary.incorrect },
    { value: "correct", label: "Correct", count: summary.correct },
    { value: "unanswered", label: "Not answered", count: summary.unanswered },
  ];

  const visible = useMemo(
    () => (filter === "all" ? review.questions : review.questions.filter((q) => q.status === filter)),
    [review.questions, filter]
  );

  return (
    <section aria-labelledby="review-heading" className="space-y-4">
      <div>
        <h2 id="review-heading" className="text-lg font-extrabold text-slate-900 dark:text-white">
          Review your answers
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          See the correct answer and why each option is right or wrong. Open any question to read the explanation.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter questions">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={filter === tab.value}
            onClick={() => setFilter(tab.value)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
              filter === tab.value
                ? "bg-brand-600 text-white border-brand-600"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            {tab.label} ({tab.count})
          </button>
        ))}
      </div>

      {!review.includes_unanswered && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/60 rounded-lg px-3 py-2">
          This attempt was taken before skipped questions were recorded, so only the questions you answered are listed.
        </p>
      )}

      {visible.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          No questions in this group.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((question) => (
            <QuestionCard key={`${filter}-${question.question_id}`} question={question} defaultOpen={question.status !== "correct"} />
          ))}
        </div>
      )}
    </section>
  );
}
