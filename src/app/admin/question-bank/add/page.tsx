"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createQuestion, ApiError, getCourses, getCourseModules } from "@/lib/api";
import {
  ArrowLeft,
  BookOpen,
  Layers,
  FileText,
  CheckCircle2,
  Plus,
  Trash2,
  HelpCircle,
  Award,
  ChevronRight,
  AlertCircle,
  Loader2,
  Check,
  ListOrdered,
  Sliders,
} from "lucide-react";

type Course = { course_id: number; course_name: string };
type Module = { module_id: number; module_name: string };
type Option = { option_text: string; is_correct: boolean };

const QUESTION_TYPES = [
  {
    value: "single_choice" as const,
    label: "Single Choice",
    description: "Question with options A-E and one correct answer",
    icon: HelpCircle,
  },
  {
    value: "matching" as const,
    label: "Matching",
    description: "Match each scenario or statement to an option",
    icon: Layers,
  },
  {
    value: "mcq" as const,
    label: "Multiple Choice (MCQ)",
    description: "Standard multiple choice option selection",
    icon: ListOrdered,
  },
  {
    value: "true_false" as const,
    label: "True / False",
    description: "Binary true or false evaluation statement",
    icon: CheckCircle2,
  },
  {
    value: "short_answer" as const,
    label: "Short Answer",
    description: "Text entry field with keyword evaluation",
    icon: FileText,
  },
];

const DIFFICULTIES = [
  { value: "easy", label: "Easy", color: "bg-brand-50 text-brand-700 border-brand-200 hover:bg-brand-100" },
  { value: "medium", label: "Medium", color: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100" },
  { value: "hard", label: "Hard", color: "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100" },
] as const;

const OPTION_LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

export default function AddQuestionPage() {
  const router = useRouter();
  const [courses, setCourses] = useState<Course[]>([]);
  const [modules, setModules] = useState<Module[]>([]);

  const [courseId, setCourseId] = useState<number | "">("");
  const [category, setCategory] = useState<"modular" | "final">("modular");
  const [moduleId, setModuleId] = useState<number | "">("");
  const [questionType, setQuestionType] = useState<"mcq" | "single_choice" | "matching" | "true_false" | "short_answer">("single_choice");
  const [questionText, setQuestionText] = useState("");
  const [marks, setMarks] = useState(1);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [options, setOptions] = useState<Option[]>([
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
    { option_text: "", is_correct: false },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Load courses on mount
  useEffect(() => {
    getCourses()
      .then((data) => setCourses(data || []))
      .catch(() => setCourses([]));
  }, []);

  // Load modules when course changes
  useEffect(() => {
    if (!courseId) {
      setModules([]);
      return;
    }
    getCourseModules(Number(courseId))
      .then((data) => setModules(data || []))
      .catch(() => setModules([]));
  }, [courseId]);

  function handleQuestionTypeChange(newType: "mcq" | "single_choice" | "matching" | "true_false" | "short_answer") {
    setQuestionType(newType);
    if (newType === "true_false") {
      setOptions([
        { option_text: "True", is_correct: true },
        { option_text: "False", is_correct: false },
      ]);
    } else if (newType === "mcq" || newType === "single_choice" || newType === "matching") {
      if (options.length === 2 && options[0].option_text === "True" && options[1].option_text === "False") {
        setOptions([
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
          { option_text: "", is_correct: false },
        ]);
      }
    }
  }

  function updateOption(index: number, text: string) {
    setOptions((prev) => prev.map((o, i) => (i === index ? { ...o, option_text: text } : o)));
  }

  function setCorrectOption(index: number) {
    setOptions((prev) => prev.map((o, i) => ({ ...o, is_correct: i === index })));
  }

  function addOption() {
    if (options.length >= 8) return;
    setOptions((prev) => [...prev, { option_text: "", is_correct: false }]);
  }

  function removeOption(index: number) {
    setOptions((prev) => prev.filter((_, i) => i !== index));
  }

  const isOptionBased = questionType === "mcq" || questionType === "single_choice" || questionType === "matching";
  const isTrueFalse = questionType === "true_false";

  async function handleSubmit(saveAndAddAnother: boolean) {
    setFieldErrors({});

    if (!courseId) {
      setFieldErrors({ course_id: "Course is required" });
      return;
    }
    if (category === "modular" && !moduleId) {
      setFieldErrors({ module_id: "Module is required for modular questions" });
      return;
    }
    if (!questionText.trim()) {
      setFieldErrors({ question_text: "Question text cannot be empty" });
      return;
    }
    if (isOptionBased) {
      const validOpts = options.filter((o) => o.option_text.trim());
      if (validOpts.length < 2) {
        setFieldErrors({ options: "Please provide at least 2 filled options" });
        return;
      }
      if (!options.some((o) => o.is_correct && o.option_text.trim())) {
        setFieldErrors({ options: "Please select one correct answer" });
        return;
      }
    }
    if (isTrueFalse) {
      if (!options.some((o) => o.is_correct)) {
        setFieldErrors({ options: "Please select True or False as the correct answer" });
        return;
      }
    }

    const submittedOptions = isOptionBased
      ? options.filter((o) => o.option_text.trim())
      : isTrueFalse
      ? options
      : [];

    setSubmitting(true);
    try {
      await createQuestion({
        course_id: Number(courseId),
        category,
        module_id: category === "modular" ? Number(moduleId) : null,
        question_type: questionType,
        question_text: questionText,
        marks,
        difficulty,
        created_by: 1,
        options: submittedOptions,
      });

      setToast("Question added successfully");
      setTimeout(() => setToast(null), 3000);

      if (saveAndAddAnother) {
        setQuestionText("");
        if (questionType === "true_false") {
          setOptions([
            { option_text: "True", is_correct: true },
            { option_text: "False", is_correct: false },
          ]);
        } else {
          setOptions([
            { option_text: "", is_correct: false },
            { option_text: "", is_correct: false },
            { option_text: "", is_correct: false },
            { option_text: "", is_correct: false },
            { option_text: "", is_correct: false },
          ]);
        }
        setMarks(1);
      } else {
        router.push("/admin/question-bank");
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const mapped: Record<string, string> = {};
        err.errors.forEach((e) => (mapped[e.field] = e.message));
        setFieldErrors(mapped);
      } else {
        setFieldErrors({ _general: "Something went wrong. Please try again." });
      }
    } finally {
      setSubmitting(false);
    }
  }

  // Calculate form completion step count
  const isCourseSelected = Boolean(courseId);
  const isModuleSelected = category === "final" || Boolean(moduleId);
  const isTextEntered = Boolean(questionText.trim());
  const isOptionValid =
    (!isOptionBased && !isTrueFalse) ||
    (options.filter((o) => o.option_text.trim()).length >= 2 && options.some((o) => o.is_correct));

  const completedSteps = [isCourseSelected, isModuleSelected, isTextEntered, isOptionValid].filter(Boolean).length;
  const progressPercent = Math.round((completedSteps / 4) * 100);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 pb-36 transition-colors">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 flex items-center gap-3 bg-brand-600 text-white px-5 py-3.5 rounded-xl shadow-xl z-50 animate-in fade-in slide-in-from-top-4 duration-300">
          <CheckCircle2 className="w-5 h-5" />
          <span className="font-semibold text-sm">{toast}</span>
        </div>
      )}

      {/* Top Banner / Navigation Header */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                <Link className="hover:text-[#1d4ed8] dark:hover:text-brand-400 transition-colors flex items-center gap-1" href="/admin/question-bank">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Question Bank
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-900 dark:text-slate-200 font-semibold">New Question</span>
              </nav>
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-brand-50 dark:bg-brand-950/50 border border-brand-200 dark:border-brand-800/60 rounded-xl text-[#1d4ed8] dark:text-brand-400">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    Add New Question
                  </h1>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Create True/False, Single Choice, Matching, MCQ, and short answer questions.
                  </p>
                </div>
              </div>
            </div>

            {/* Form Progress Metric */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 min-w-[240px]">
              <div className="flex justify-between items-center text-xs font-medium mb-1.5">
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-[#1d4ed8] dark:text-brand-400" />
                  Form Completion
                </span>
                <span className="text-[#1d4ed8] dark:text-brand-400 font-bold">{progressPercent}%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-[#1d4ed8] to-brand-600 h-full rounded-full transition-all duration-500 ease-out"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-8 space-y-8">

        {/* Global Error Banner */}
        {fieldErrors._general && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/80 rounded-2xl flex items-center gap-3 text-rose-700 dark:text-rose-300 text-sm font-medium animate-in fade-in">
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-600" />
            <span>{fieldErrors._general}</span>
          </div>
        )}

        {/* Card 1: Course & Categorization */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 flex items-center justify-center text-[#1d4ed8] dark:text-brand-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">1. Course & Classification</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Assign this question to a course, category type, and target module.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Course Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Select Course <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <select
                  value={courseId}
                  onChange={(e) => setCourseId(e.target.value ? Number(e.target.value) : "")}
                  className={`w-full appearance-none bg-slate-50 dark:bg-slate-800/60 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 pr-10 focus:outline-none focus:ring-2 transition-all cursor-pointer ${
                    fieldErrors.course_id
                      ? "border-rose-400 dark:border-rose-600 focus:ring-rose-500/20"
                      : "border-slate-200 dark:border-slate-700/80 focus:border-[#1d4ed8] focus:ring-[#1d4ed8]/20"
                  }`}
                >
                  <option value="">Select course...</option>
                  {courses.map((c) => (
                    <option key={c.course_id} value={c.course_id}>
                      {c.course_name}
                    </option>
                  ))}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
              {fieldErrors.course_id && <p className="text-xs font-medium text-rose-500">{fieldErrors.course_id}</p>}
            </div>

            {/* Category Type Switcher */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Category Type
              </label>
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
                <button
                  type="button"
                  onClick={() => setCategory("modular")}
                  className={`py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    category === "modular"
                      ? "bg-white dark:bg-slate-900 text-[#1d4ed8] dark:text-brand-400 shadow-sm border border-slate-200/80 dark:border-slate-700"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  Modular Exam
                </button>
                <button
                  type="button"
                  onClick={() => setCategory("final")}
                  className={`py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    category === "final"
                      ? "bg-white dark:bg-slate-900 text-[#1d4ed8] dark:text-brand-400 shadow-sm border border-slate-200/80 dark:border-slate-700"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                  }`}
                >
                  Final Exam
                </button>
              </div>
            </div>

            {/* Module Selector (only when Modular) */}
            {category === "modular" && (
              <div className="space-y-2 md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Target Module <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={moduleId}
                    onChange={(e) => setModuleId(e.target.value ? Number(e.target.value) : "")}
                    disabled={!courseId}
                    className={`w-full appearance-none bg-slate-50 dark:bg-slate-800/60 border rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 pr-10 focus:outline-none focus:ring-2 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      fieldErrors.module_id
                        ? "border-rose-400 dark:border-rose-600 focus:ring-rose-500/20"
                        : "border-slate-200 dark:border-slate-700/80 focus:border-[#1d4ed8] focus:ring-[#1d4ed8]/20"
                    }`}
                  >
                    <option value="">{courseId ? "Select module..." : "First choose a course"}</option>
                    {modules.map((m) => (
                      <option key={m.module_id} value={m.module_id}>
                        {m.module_name}
                      </option>
                    ))}
                  </select>
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                    <ChevronRight className="w-4 h-4 rotate-90" />
                  </div>
                </div>
                {fieldErrors.module_id && <p className="text-xs font-medium text-rose-500">{fieldErrors.module_id}</p>}
              </div>
            )}
          </div>
        </section>

        {/* Card 2: Question Type Selection */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 flex items-center justify-center text-[#1d4ed8] dark:text-brand-400">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">2. Question Type</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Select True/False, Single Choice, Matching, MCQ, or Short Answer evaluation formats.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {QUESTION_TYPES.map((type) => {
              const Icon = type.icon;
              const isSelected = questionType === type.value;
              return (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => handleQuestionTypeChange(type.value as any)}
                  className={`p-4 rounded-xl text-left border transition-all relative flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? "border-[#1d4ed8] bg-brand-50/40 dark:bg-brand-950/30 ring-2 ring-[#1d4ed8]/20"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className={`p-2 rounded-lg ${isSelected ? "bg-[#1d4ed8] text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"}`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-[#1d4ed8] dark:text-brand-400 font-bold" />}
                    </div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{type.label}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">{type.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Card 3: Question Body & Options */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-brand-50 dark:bg-brand-950/60 border border-brand-100 dark:border-brand-800 flex items-center justify-center text-[#1d4ed8] dark:text-brand-400">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">3. Question Content</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Enter the statement or question details and mark the correct answer.</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {questionText.length} characters
            </span>
          </div>

          {/* Question Textarea */}
          <div className="space-y-2 mb-8">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
              {isTrueFalse ? "Statement / Question Text" : "Question Text / Stem"} <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              rows={4}
              placeholder={
                isTrueFalse
                  ? "Enter the evaluation statement (e.g., 'Water boils at 100°C at sea level')..."
                  : "Provide the context, any data or figures needed, and a clear question prompt..."
              }
              className={`w-full bg-slate-50 dark:bg-slate-800/60 border rounded-xl p-4 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all resize-y min-h-[120px] ${
                fieldErrors.question_text
                  ? "border-rose-400 dark:border-rose-600 focus:ring-rose-500/20"
                  : "border-slate-200 dark:border-slate-700/80 focus:border-[#1d4ed8] focus:ring-[#1d4ed8]/20"
              }`}
            />
            {fieldErrors.question_text && (
              <p className="text-xs font-medium text-rose-500">{fieldErrors.question_text}</p>
            )}
          </div>

          {/* True / False Option Selection Cards */}
          {isTrueFalse && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  True / False Answer Options
                  <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                    (Click the radio button to select which option is the correct answer)
                  </span>
                </h3>
              </div>

              {fieldErrors.options && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.options}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* True Option */}
                <label
                  className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer ${
                    options[0]?.is_correct
                      ? "bg-brand-50/70 dark:bg-brand-950/40 border-brand-400 dark:border-brand-600 ring-2 ring-brand-400/20"
                      : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="tf_correct_answer"
                    checked={options[0]?.is_correct || false}
                    onChange={() => setCorrectOption(0)}
                    className="w-4 h-4 text-brand-600 focus:ring-brand-500 cursor-pointer"
                  />
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                      options[0]?.is_correct
                        ? "bg-brand-600 text-white"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    A
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">True</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {options[0]?.is_correct ? "Marked as Correct Answer" : "Click radio button to mark as correct"}
                    </p>
                  </div>
                </label>

                {/* False Option */}
                <label
                  className={`flex items-center gap-3 p-4 rounded-xl border transition-all cursor-pointer ${
                    options[1]?.is_correct
                      ? "bg-brand-50/70 dark:bg-brand-950/40 border-brand-400 dark:border-brand-600 ring-2 ring-brand-400/20"
                      : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="tf_correct_answer"
                    checked={options[1]?.is_correct || false}
                    onChange={() => setCorrectOption(1)}
                    className="w-4 h-4 text-brand-600 focus:ring-brand-500 cursor-pointer"
                  />
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                      options[1]?.is_correct
                        ? "bg-brand-600 text-white"
                        : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                    }`}
                  >
                    B
                  </span>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-slate-900 dark:text-white">False</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {options[1]?.is_correct ? "Marked as Correct Answer" : "Click radio button to mark as correct"}
                    </p>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Option Builder for Single Choice / Matching / MCQ */}
          {isOptionBased && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    Options List
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 font-normal">
                      (Select the radio button next to the correct answer)
                    </span>
                  </h3>
                </div>
                {options.length < 8 && (
                  <button
                    type="button"
                    onClick={addOption}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1d4ed8] dark:text-brand-400 hover:text-[#1e40af] dark:hover:text-brand-300 bg-brand-50 dark:bg-brand-950/50 hover:bg-brand-100 dark:hover:bg-brand-900/60 px-3 py-1.5 rounded-lg border border-brand-200 dark:border-brand-800 transition-all cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Choice
                  </button>
                )}
              </div>

              {fieldErrors.options && (
                <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400">
                  {fieldErrors.options}
                </div>
              )}

              <div className="space-y-3">
                {options.map((opt, i) => {
                  const letter = OPTION_LETTERS[i] || `${i + 1}`;
                  return (
                    <div
                      key={i}
                      className={`flex items-center gap-3 p-2.5 rounded-xl border transition-all ${
                        opt.is_correct
                          ? "bg-brand-50/60 dark:bg-brand-950/30 border-brand-300 dark:border-brand-700/80 shadow-xs"
                          : "bg-slate-50/50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800"
                      }`}
                    >
                      {/* Option Letter Badge */}
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 ${
                          opt.is_correct
                            ? "bg-brand-600 text-white"
                            : "bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300"
                        }`}
                      >
                        {letter}
                      </span>

                      {/* Correct Answer Radio Trigger */}
                      <label className="flex items-center gap-2 cursor-pointer shrink-0">
                        <input
                          type="radio"
                          name="correct_option"
                          checked={opt.is_correct}
                          onChange={() => setCorrectOption(i)}
                          className="w-4 h-4 text-brand-600 focus:ring-brand-500 cursor-pointer"
                        />
                        <span
                          className={`text-xs font-semibold ${
                            opt.is_correct ? "text-green-700 dark:text-green-300" : "text-slate-500"
                          }`}
                        >
                          {opt.is_correct ? "Correct" : "Mark Correct"}
                        </span>
                      </label>

                      {/* Text Input */}
                      <input
                        type="text"
                        value={opt.option_text}
                        onChange={(e) => updateOption(i, e.target.value)}
                        placeholder={`Option ${letter} text...`}
                        className={`flex-1 bg-white dark:bg-slate-900 border rounded-lg px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 transition-all ${
                          opt.is_correct
                            ? "border-brand-300 dark:border-brand-800 focus:ring-brand-500/20"
                            : "border-slate-200 dark:border-slate-700 focus:border-[#1d4ed8] focus:ring-[#1d4ed8]/20"
                        }`}
                      />

                      {/* Delete Option */}
                      {options.length > 2 && (
                        <button
                          type="button"
                          onClick={() => removeOption(i)}
                          className="p-2 text-slate-400 hover:text-[#1d4ed8] dark:hover:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-950/40 rounded-lg transition-all cursor-pointer"
                          title="Remove option"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Card 4: Scoring & Difficulty */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs transition-all hover:shadow-md">
          <div className="flex items-center gap-3 pb-6 mb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-100 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">4. Marks & Difficulty</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Set scoring allocation and standard difficulty rating.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Marks Counter */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Allocated Marks
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMarks((m) => Math.max(1, m - 1))}
                  className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-all text-lg cursor-pointer"
                >
                  -
                </button>
                <input
                  type="number"
                  min={1}
                  value={marks}
                  onChange={(e) => setMarks(Math.max(1, Number(e.target.value)))}
                  className="w-24 text-center bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 text-base font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#1d4ed8]/20"
                />
                <button
                  type="button"
                  onClick={() => setMarks((m) => m + 1)}
                  className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center transition-all text-lg cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Difficulty Level Pills */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Difficulty Level
              </label>
              <div className="grid grid-cols-3 gap-2.5">
                {DIFFICULTIES.map((d) => {
                  const isSelected = difficulty === d.value;
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setDifficulty(d.value)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        isSelected
                          ? `${d.color} shadow-xs ring-2 ring-current/20`
                          : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

      </div>

      {/* Glassmorphism Sticky Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 py-4 px-4 sm:px-6 shadow-2xl">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link
            href="/admin/question-bank"
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white px-4 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
            Cancel
          </Link>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(true)}
              className="hidden sm:inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 transition-all disabled:opacity-50 cursor-pointer"
            >
              Save & Add Another
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSubmit(false)}
              className="inline-flex items-center gap-2 text-xs font-bold text-white bg-gradient-to-r from-[#1d4ed8] to-brand-600 hover:from-[#1e40af] hover:to-brand-700 active:scale-[0.98] px-6 py-2.5 rounded-xl shadow-md shadow-brand-700/20 transition-all disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Save Question
                </>
              )}
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
