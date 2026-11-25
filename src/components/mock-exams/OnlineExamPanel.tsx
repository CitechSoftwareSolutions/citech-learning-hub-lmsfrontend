"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { AlertCircleIcon, CheckCircleIcon, RefreshCwIcon, Trash2Icon } from "@/components/ui/Icons";
import { getCourses, getCourseModules, type Course, type CourseModule } from "@/lib/api";
import { generateExamPaper, getExamPaper, getExamResults, removePaperQuestion } from "@/services/mockExam.service";
import type { AdminMockExam, ExamPaper, ExamResults, PaperQuestionType } from "@/types/mockExam.types";
import { formatDateTimeShort } from "./mockExamDisplay";

const TYPE_OPTIONS: { value: PaperQuestionType; label: string }[] = [
  { value: "mcq", label: "MCQ" },
  { value: "single_choice", label: "Single choice" },
  { value: "true_false", label: "True / False" },
  { value: "matching", label: "MATCHING" },
];

const selectClass =
  "w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg h-9.5 px-3 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";

interface OnlineExamPanelProps {
  exam: AdminMockExam;
  /** Reload the exam after the paper changes (its question count) */
  onChanged: () => void;
  onToast: (type: "success" | "error", message: string, title?: string) => void;
}

const errorText = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");

/** The online exam's question paper and its candidates' results */
export function OnlineExamPanel({ exam, onChanged, onToast }: OnlineExamPanelProps) {
  const [paper, setPaper] = useState<ExamPaper | null>(null);
  const [paperError, setPaperError] = useState<string | null>(null);
  const [results, setResults] = useState<ExamResults | null>(null);
  const [resultsError, setResultsError] = useState<string | null>(null);
  const [loadingResults, setLoadingResults] = useState(true);
  const [building, setBuilding] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [busyQuestion, setBusyQuestion] = useState<number | null>(null);
  const [openQuestion, setOpenQuestion] = useState<number | null>(null);

  // Builder form
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [courseId, setCourseId] = useState("");
  const [moduleId, setModuleId] = useState("");
  const [category, setCategory] = useState<"modular" | "final">("modular");
  const [types, setTypes] = useState<PaperQuestionType[]>(["mcq", "single_choice", "true_false"]);
  const [count, setCount] = useState("20");
  const [formError, setFormError] = useState<string | null>(null);

  const loadResults = useCallback(() => {
    setLoadingResults(true);
    setResultsError(null);
    getExamResults(exam.mockExamId)
      .then(setResults, (err) => setResultsError(errorText(err)))
      .finally(() => setLoadingResults(false));
  }, [exam.mockExamId]);

  // First load of the paper and the results
  useEffect(() => {
    let alive = true;
    getExamPaper(exam.mockExamId).then(
      (data) => alive && setPaper(data),
      (err) => alive && setPaperError(errorText(err))
    );
    getExamResults(exam.mockExamId)
      .then(
        (data) => alive && setResults(data),
        (err) => alive && setResultsError(errorText(err))
      )
      .finally(() => alive && setLoadingResults(false));
    return () => {
      alive = false;
    };
  }, [exam.mockExamId]);

  // Courses are needed only to build a paper
  useEffect(() => {
    if (!showBuilder && !(paper && paper.questions.length === 0)) return;
    if (courses.length > 0) return;
    getCourses().then(setCourses, () => setFormError("Could not load the courses"));
  }, [showBuilder, paper, courses.length]);

  const chooseCourse = (value: string) => {
    setCourseId(value);
    setModuleId("");
    setModules([]);
    if (value) getCourseModules(Number(value)).then(setModules, () => setModules([]));
  };

  const toggleType = (value: PaperQuestionType) =>
    setTypes((prev) => (prev.includes(value) ? prev.filter((t) => t !== value) : [...prev, value]));

  const build = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const n = Number(count);
    if (!courseId) return setFormError("Choose the course the questions come from");
    if (types.length === 0) return setFormError("Choose at least one question type");
    if (!Number.isInteger(n) || n < 1 || n > 200) return setFormError("Enter between 1 and 200 questions");
    setBuilding(true);
    try {
      const next = await generateExamPaper(exam.mockExamId, {
        courseId: Number(courseId),
        moduleId: category === "modular" && moduleId ? Number(moduleId) : null,
        category,
        questionTypes: types,
        count: n,
      });
      setPaper(next);
      setShowBuilder(false);
      onToast("success", `${next.totalQuestions} questions picked at random. Every candidate gets this same paper.`, "Question paper ready");
      onChanged();
    } catch (err) {
      setFormError(errorText(err));
    } finally {
      setBuilding(false);
    }
  };

  const remove = async (questionId: number) => {
    setBusyQuestion(questionId);
    try {
      setPaper(await removePaperQuestion(exam.mockExamId, questionId));
      onChanged();
    } catch (err) {
      onToast("error", errorText(err), "Could not remove the question");
    } finally {
      setBusyQuestion(null);
    }
  };

  const builder = (
    <form onSubmit={build} className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30 p-4">
      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        Pick the questions at random from the question bank. Every candidate gets the same paper. You can remove questions you don&apos;t want
        afterwards. Only questions with at least two options and exactly one correct answer can be used.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="paper-course" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Course
          </label>
          <select id="paper-course" value={courseId} onChange={(e) => chooseCourse(e.target.value)} className={selectClass}>
            <option value="">Choose a course…</option>
            {courses.map((c) => (
              <option key={c.course_id} value={c.course_id}>
                {c.course_name}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="paper-category" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Question bank
          </label>
          <select id="paper-category" value={category} onChange={(e) => setCategory(e.target.value as "modular" | "final")} className={selectClass}>
            <option value="modular">Modular questions</option>
            <option value="final">Final exam questions</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="paper-module" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Module
          </label>
          <select
            id="paper-module"
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
            disabled={category === "final" || !courseId}
            className={`${selectClass} disabled:opacity-50`}
          >
            <option value="">All modules</option>
            {modules.map((m) => (
              <option key={m.module_id} value={m.module_id}>
                {m.module_name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <fieldset>
        <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Question types</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {TYPE_OPTIONS.map((t) => (
            <label key={t.value} className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={types.includes(t.value)}
                onChange={() => toggleType(t.value)}
                className="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary/30"
              />
              {t.label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="max-w-[200px]">
        <Input label="Number of questions" type="number" min={1} max={200} step={1} value={count} onChange={(e) => setCount(e.target.value)} />
      </div>
      {formError && (
        <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
          {formError}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" isLoading={building}>
          {paper && paper.questions.length > 0 ? "Replace the paper" : "Build the paper"}
        </Button>
        {paper && paper.questions.length > 0 && (
          <Button type="button" variant="ghost" onClick={() => setShowBuilder(false)} disabled={building}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );

  const hasQuestions = Boolean(paper && paper.questions.length > 0);

  return (
    <div className="space-y-5">
      {/* Settings */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
        <span className="font-bold text-sm text-slate-900 dark:text-white">Online exam</span>
        <span>
          Time allowed: <strong>{exam.examDurationMins ? `${exam.examDurationMins} min` : "until the end time"}</strong>
        </span>
        <span>
          Pass mark: <strong>{exam.passMarkPercent ? `${exam.passMarkPercent}%` : "not set"}</strong>
        </span>
        <span>
          Answers shown afterwards: <strong>{exam.showAnswersAfter ? "yes" : "no"}</strong>
        </span>
        <span className="text-slate-400">Change these with Edit.</span>
      </div>

      {/* Question paper */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Question paper</h2>
            {paper && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {paper.totalQuestions} question{paper.totalQuestions === 1 ? "" : "s"} · {paper.totalMarks} mark{paper.totalMarks === 1 ? "" : "s"}
                {paper.locked ? " · locked: candidates have started" : ""}
              </p>
            )}
          </div>
          {hasQuestions && !paper?.locked && !showBuilder && (
            <Button variant="outline" size="sm" onClick={() => setShowBuilder(true)}>
              Replace paper
            </Button>
          )}
        </div>
        <div className="p-5 space-y-4">
          {paperError && (
            <div role="alert" className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              {paperError}
            </div>
          )}
          {paper && !hasQuestions && (
            <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-lg px-3 py-2.5">
              <AlertCircleIcon className="w-4 h-4 shrink-0 mt-0.5" />
              This exam has no questions yet. Build the paper below; it can&apos;t be published without one.
            </div>
          )}
          {paper && (!hasQuestions || showBuilder) && builder}
          {hasQuestions && !showBuilder && (
            <ol className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
              {paper!.questions.map((q) => (
                <li key={q.questionId} className="px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className="text-xs font-extrabold text-slate-400 mt-0.5 w-6 shrink-0">{q.order}</span>
                    <button
                      type="button"
                      onClick={() => setOpenQuestion((v) => (v === q.questionId ? null : q.questionId))}
                      className="flex-1 min-w-0 text-left text-sm font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
                      aria-expanded={openQuestion === q.questionId}
                    >
                      <span className={openQuestion === q.questionId ? "" : "line-clamp-2"}>{q.questionText}</span>
                      <span className="mt-1 flex gap-1.5">
                        <Badge variant="neutral">{q.questionType.replace("_", "/").toUpperCase()}</Badge>
                        <Badge variant="info">
                          {q.marks} mark{q.marks === 1 ? "" : "s"}
                        </Badge>
                      </span>
                    </button>
                    {!paper!.locked && (
                      <Button size="sm" variant="ghost" onClick={() => remove(q.questionId)} isLoading={busyQuestion === q.questionId} title="Remove from the paper">
                        <Trash2Icon className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                  {openQuestion === q.questionId && (
                    <ul className="mt-3 ml-9 space-y-1.5">
                      {q.options.map((o, idx) => (
                        <li key={o.optionId} className={`flex items-start gap-2 text-xs ${o.isCorrect ? "text-green-700 dark:text-green-300 font-semibold" : "text-slate-600 dark:text-slate-300"}`}>
                          {o.isCorrect ? <CheckCircleIcon className="w-3.5 h-3.5 mt-0.5 shrink-0" /> : <span className="w-3.5 shrink-0" />}
                          <span>
                            {String.fromCharCode(65 + idx)}. {o.optionText}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">Results</h2>
          <Button size="sm" variant="outline" onClick={loadResults} disabled={loadingResults} leftIcon={<RefreshCwIcon className={`w-3.5 h-3.5 ${loadingResults ? "animate-spin" : ""}`} />}>
            Refresh
          </Button>
        </div>
        <div className="p-5">
          {resultsError && <p className="text-xs text-rose-600">{resultsError}</p>}
          {results && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
                {[
                  ["Candidates", results.summary.candidates],
                  ["Not started", results.summary.notStarted],
                  ["In progress", results.summary.inProgress],
                  ["Submitted", results.summary.submitted],
                  [results.passMarkPercent ? "Passed" : "Average", results.passMarkPercent ? results.summary.passed : results.summary.averagePercentage === null ? "—" : `${results.summary.averagePercentage}%`],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2.5">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{label}</p>
                    <p className="text-lg font-extrabold text-slate-900 dark:text-white">{value}</p>
                  </div>
                ))}
              </div>
              {results.results.length === 0 ? (
                <p className="text-xs text-slate-500">No paid bookings yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <tr>
                        <th className="text-left font-semibold py-2 pr-3 w-14">Slot</th>
                        <th className="text-left font-semibold py-2 pr-3">Candidate</th>
                        <th className="text-left font-semibold py-2 pr-3">Status</th>
                        <th className="text-right font-semibold py-2 pr-3">Score</th>
                        <th className="text-left font-semibold py-2">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {results.results.map((r) => (
                        <tr key={r.bookingId}>
                          <td className="py-2.5 pr-3 font-bold text-slate-900 dark:text-white">{r.slotNumber ? `#${r.slotNumber}` : "—"}</td>
                          <td className="py-2.5 pr-3">
                            <span className="font-medium text-slate-900 dark:text-white">{[r.firstName, r.lastName].filter(Boolean).join(" ")}</span>
                            <span className="block text-[11px] text-slate-400">{r.email}</span>
                          </td>
                          <td className="py-2.5 pr-3">
                            {r.status === "SUBMITTED" ? (
                              r.passed === null ? (
                                <Badge variant="info">Submitted</Badge>
                              ) : (
                                <Badge variant={r.passed ? "success" : "danger"}>{r.passed ? "Passed" : "Not passed"}</Badge>
                              )
                            ) : r.status === "IN_PROGRESS" ? (
                              <Badge variant="warning">In progress</Badge>
                            ) : (
                              <Badge variant="neutral">Not started</Badge>
                            )}
                          </td>
                          <td className="py-2.5 pr-3 text-right font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {r.status === "SUBMITTED" ? `${r.score} / ${r.totalMarks} (${r.percentage}%)` : "—"}
                          </td>
                          <td className="py-2.5 text-slate-500 whitespace-nowrap">{r.submittedAt ? formatDateTimeShort(r.submittedAt) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
