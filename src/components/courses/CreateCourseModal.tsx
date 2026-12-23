import React, { useState } from "react";
import { CheckCircle2, Star, Tag } from "lucide-react";
import {
  Course,
  CourseCoverChange,
  CreateCourseInput,
  CourseCategory,
  CourseStatus,
  CoursePaymentType,
  ExamType,
  FreeCourseNotifyResult,
} from "../../types/course.types";
import { Modal } from "../ui/Modal";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { CourseScheduleBuilder, ScheduleBuilderValues } from "./CourseScheduleBuilder";
import { formatCurrency } from "../../utils/currency";
import { serializeCourseOverviewMetadata, DEFAULT_CURRICULUM_TOPICS, CLASS_MODES, type ClassMode } from "./CourseProgramOverview";
import { CoursePricingEditor } from "./CoursePricingEditor";
import { CourseCoverPicker } from "./CourseCoverPicker";
import { FreeCourseSharePanel } from "./FreeCourseSharePanel";
import {
  CoursePricingState,
  defaultPricingState,
  validatePricing,
  buildDeliveryOptions,
  buildPhysicalVenue,
  legacyPrice,
  DELIVERY_MODES,
} from "./coursePricing";
import { COURSE_FORMATS, COURSE_FORMAT_LABELS } from "../../utils/course";
import { notifyStudentsAboutFreeCourse } from "../../services/course.service";
import { setCourseLecturers } from "../../services/live.service";
import { LecturerPicker } from "./LecturerPicker";
import { COURSE_CATEGORIES, courseCategoryLabel } from "./courseCategory";
import { CourseOfferEditor } from "./CourseOfferEditor";
import {
  CourseOfferFormState,
  buildOfferInput,
  defaultOfferState,
  fromDateTimeLocal,
  offerKey,
  offerableOptions,
  optionLabel,
  syncOfferPrices,
  validateOffer,
} from "./courseOffer";

interface CreateCourseModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Creates the course (and uploads its cover), resolving to the created course */
  onSubmit: (data: CreateCourseInput, cover: CourseCoverChange) => Promise<Course>;
}

const CURRENCIES = [
  { code: "GBP", label: "GBP — British Pound (£)" },
  { code: "USD", label: "USD — US Dollar ($)" },
  { code: "EUR", label: "EUR — Euro (€)" },
  { code: "LKR", label: "LKR — Sri Lankan Rupee (Rs)" },
];

export function CreateCourseModal({
  isOpen,
  onClose,
  onSubmit,
}: CreateCourseModalProps) {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1);

  // STEP 1: Details
  const [courseName, setCourseName] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [category, setCategory] = useState<CourseCategory | "">("");
  const [description, setDescription] = useState("");
  const [durationWeeks, setDurationWeeks] = useState<number | "">(12);
  const [status, setStatus] = useState<CourseStatus>("DRAFT");
  const [instructorName, setInstructorName] = useState("");
  const [lecturerIds, setLecturerIds] = useState<number[]>([]);
  const [level, setLevel] = useState("Exam Prep");
  const [classMode, setClassMode] = useState<ClassMode>("Online");
  const [moduleStructure, setModuleStructure] = useState<"single" | "modular">("single");
  const [singleCurriculumText, setSingleCurriculumText] = useState(
    "COURSE INTRODUCTION AND LEARNING OUTCOMES\nCORE CONCEPTS AND FOUNDATIONS\nKEY THEORIES AND PRINCIPLES\nAPPLYING KNOWLEDGE TO REAL-WORLD PROBLEMS\nCASE STUDIES AND WORKED EXAMPLES\nPRACTICAL SKILLS AND EXERCISES\nREVISION AND CONSOLIDATION\nEXAM TECHNIQUE AND PRACTICE PAPERS"
  );
  const [initialModules, setInitialModules] = useState<Array<{ moduleName: string; description: string }>>([
    { moduleName: "Module 1", description: "" },
    { moduleName: "Module 2", description: "" },
  ]);

  const [coverFile, setCoverFile] = useState<File | null>(null);

  // STEP 2: Delivery & Pricing
  const [currencyCode, setCurrencyCode] = useState("GBP");
  const [pricing, setPricing] = useState<CoursePricingState>(defaultPricingState);
  const [notifyStudentsOnCreate, setNotifyStudentsOnCreate] = useState(true);

  const [payFull, setPayFull] = useState(true);
  const [payTwoInstallments, setPayTwoInstallments] = useState(true);
  const [payMonthly, setPayMonthly] = useState(false);

  // STEP 2: Promotion on the public website
  const [isFeatured, setIsFeatured] = useState(false);
  const [launchWithOffer, setLaunchWithOffer] = useState(false);
  const [offerState, setOfferState] = useState<CourseOfferFormState>(() => defaultOfferState([]));
  const [offerErrors, setOfferErrors] = useState<Record<string, string>>({});

  // STEP 3: Initial Delivery (Optional Batch & Schedule)
  const [configureInitialBatch, setConfigureInitialBatch] = useState(false);
  const [batchName, setBatchName] = useState("Autumn 2026 Cohort 1");
  const [batchType, setBatchType] = useState<"CORE_THEORY" | "RAPID_REVISION">("CORE_THEORY");
  const [capacity, setCapacity] = useState<number | "">(50);
  const [accessStatus, setAccessStatus] = useState<"OPEN" | "CLOSED">("OPEN");

  const [scheduleValues, setScheduleValues] = useState<ScheduleBuilderValues>({
    startDate: "2026-10-12",
    academicWeeks: 12,
    recurringDay: 6, // Saturday
    startTime: "18:00",
    endTime: "20:00",
    timezone: "Europe/London",
    liveUrl: "",
  });

  // STEP 4: Exams
  const [mockExams, setMockExams] = useState<
    Array<{
      title: string;
      date: string;
      startTime: string;
      endTime: string;
      totalMarks: number;
      passMarks: number;
    }>
  >([
    {
      title: "Mock Exam 1 — Problem Solving",
      date: "2026-11-14",
      startTime: "09:00",
      endTime: "11:00",
      totalMarks: 100,
      passMarks: 50,
    },
  ]);

  const [scheduleFinalExam, setScheduleFinalExam] = useState(false);
  const [finalExamDate, setFinalExamDate] = useState("2026-12-19");
  const [finalExamStartTime, setFinalExamStartTime] = useState("09:00");
  const [finalExamEndTime, setFinalExamEndTime] = useState("12:00");
  const [finalExamTotalMarks, setFinalExamTotalMarks] = useState(100);
  const [finalExamPassMarks, setFinalExamPassMarks] = useState(50);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);

  // Set once a free course is created: the modal then shows its share panel
  const [createdFreeCourse, setCreatedFreeCourse] = useState<{
    courseId: number;
    courseName: string;
    notifyResult: FreeCourseNotifyResult | null;
    notifyError: string | null;
  } | null>(null);

  function resetForm() {
    setCurrentStep(1);
    setConfirmCreateOpen(false);
    setCreatedFreeCourse(null);
    setCourseName("");
    setDescription("");
    setDurationWeeks(12);
    setStatus("DRAFT");
    setCoverFile(null);
    setCurrencyCode("GBP");
    setPricing(defaultPricingState());
    setNotifyStudentsOnCreate(true);
    setPayFull(true);
    setPayTwoInstallments(true);
    setPayMonthly(false);
    setIsFeatured(false);
    setLaunchWithOffer(false);
    setOfferState(defaultOfferState([]));
    setOfferErrors({});
    setConfigureInitialBatch(false);
    setBatchName("Autumn 2026 Cohort 1");
    setBatchType("CORE_THEORY");
    setCapacity(50);
    setAccessStatus("OPEN");
    setScheduleValues({
      startDate: "2026-10-12",
      academicWeeks: 12,
      recurringDay: 6,
      startTime: "18:00",
      endTime: "20:00",
      timezone: "Europe/London",
      liveUrl: "",
    });
    setMockExams([
      {
        title: "Mock Exam 1 — Problem Solving",
        date: "2026-11-14",
        startTime: "09:00",
        endTime: "11:00",
        totalMarks: 100,
        passMarks: 50,
      },
    ]);
    setScheduleFinalExam(false);
    setFinalExamDate("2026-12-19");
    setFinalExamStartTime("09:00");
    setFinalExamEndTime("12:00");
    setFinalExamTotalMarks(100);
    setFinalExamPassMarks(50);
    setCategory("");
    setInstructorName("");
    setLecturerIds([]);
    setLevel("Exam Prep");
    setModuleStructure("single");
    setSingleCurriculumText(DEFAULT_CURRICULUM_TOPICS.join("\n"));
    setInitialModules([
      { moduleName: "Module 1", description: "" },
      { moduleName: "Module 2", description: "" },
    ]);
    setErrors({});
    setApiError(null);
  }

  function handleClose() {
    resetForm();
    onClose();
  }

  // Update schedule academic weeks whenever step 1 durationWeeks changes
  function handleDurationChange(weeks: number | "") {
    setDurationWeeks(weeks);
    if (typeof weeks === "number" && weeks > 0) {
      setScheduleValues((prev) => ({ ...prev, academicWeeks: weeks }));
    }
  }

  // The offer discounts the prices entered above; keep its rows in step with them
  const offerOptions = pricing.isFree ? [] : offerableOptions(buildDeliveryOptions(pricing));
  const syncedOffer = syncOfferPrices(offerState, offerOptions);
  const offerApplies = launchWithOffer && !pricing.isFree;

  function validateStep(step: number): boolean {
    const errs: Record<string, string> = {};

    if (step === 1) {
      if (!courseName.trim()) {
        errs.courseName = "Course name is required.";
      } else if (courseName.trim().length < 3) {
        errs.courseName = "Course name must be at least 3 characters.";
      }

      if (!category) errs.category = "Select a category.";

      if (durationWeeks === "" || !Number.isInteger(Number(durationWeeks))) {
        errs.durationWeeks = "Academic Weeks must be a positive integer.";
      } else if (Number(durationWeeks) < 1) {
        errs.durationWeeks = "Academic Weeks must be at least 1.";
      }
    }

    if (step === 2) {
      Object.assign(errs, validatePricing(pricing));

      if (!pricing.isFree && !payFull && !payTwoInstallments && !payMonthly) {
        errs.paymentOptions = "Select at least one accepted payment option.";
      }

      // Offer errors are kept apart: their "<FORMAT>.<MODE>" keys would clash with the pricing errors
      const offerErrs = offerApplies ? validateOffer(syncedOffer, offerOptions) : {};
      setOfferErrors(offerErrs);
      if (Object.keys(offerErrs).length > 0) errs.offer = "Check the limited-time offer.";
    }

    if (step === 3 && configureInitialBatch) {
      if (!batchName.trim()) {
        errs.batchName = "Batch name is required.";
      }
      if (capacity === "" || Number(capacity) < 1) {
        errs.capacity = "Capacity must be at least 1.";
      }
      if (!scheduleValues.startDate) {
        errs.startDate = "Cohort start date is required.";
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleNext() {
    if (!validateStep(currentStep)) return;
    setCurrentStep((prev) => (prev < 4 ? ((prev + 1) as 1 | 2 | 3 | 4) : prev));
  }

  function handleBack() {
    setErrors({});
    setCurrentStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3 | 4) : prev));
  }

  function handleStepClick(targetStep: 1 | 2 | 3 | 4) {
    if (targetStep === currentStep) return;
    if (targetStep < currentStep) {
      setErrors({});
      setCurrentStep(targetStep);
      return;
    }
    for (let s = currentStep; s < targetStep; s++) {
      if (!validateStep(s as 1 | 2 | 3 | 4)) {
        setCurrentStep(s as 1 | 2 | 3 | 4);
        return;
      }
    }
    setErrors({});
    setCurrentStep(targetStep);
  }

  function getExamDurationDisplay(startTime: string, endTime: string): string {
    if (!startTime || !endTime) return "—";
    const [sh, sm] = startTime.split(":").map(Number);
    const [eh, em] = endTime.split(":").map(Number);
    const diff = eh * 60 + em - (sh * 60 + sm);
    if (diff <= 0) return "Invalid";
    const h = Math.floor(diff / 60);
    const m = diff % 60;
    return h > 0 ? (m > 0 ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
  }

  function addMockExam() {
    setMockExams((prev) => [
      ...prev,
      {
        title: `Mock Exam ${prev.length + 1}`,
        date: "2026-11-28",
        startTime: "09:00",
        endTime: "11:00",
        totalMarks: 100,
        passMarks: 50,
      },
    ]);
  }

  function removeMockExam(index: number) {
    setMockExams((prev) => prev.filter((_, idx) => idx !== index));
  }

  function handleFormKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Enter") {
      const target = e.target as HTMLElement;
      if (target.tagName === "TEXTAREA") return;
      e.preventDefault();
      if (currentStep < 4) {
        handleNext();
      } else {
        handleSubmit(e);
      }
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setApiError(null);

    // CRITICAL SAFETY GUARD: Course can ONLY be created from Step 4 (Exams & Review)!
    // If Enter key or mobile keyboard action triggers form submit prematurely, advance to next step.
    if (currentStep < 4) {
      handleNext();
      return;
    }

    // Validate all steps thoroughly before submitting
    if (!validateStep(1) || !category) {
      setCurrentStep(1);
      return;
    }
    if (!validateStep(2)) {
      setCurrentStep(2);
      return;
    }
    if (configureInitialBatch && !validateStep(3)) {
      setCurrentStep(3);
      return;
    }

    setConfirmCreateOpen(true);
  }

  async function executeCreate() {
    setConfirmCreateOpen(false);
    setIsSubmitting(true);
    setApiError(null);

    try {
      // 1. Build delivery options (one per enabled format and mode; none when free)
      const deliveryOptions = buildDeliveryOptions(pricing);

      // 2. Build payment options (nothing is billed for a free course)
      const paymentOptions: CoursePaymentType[] = [];
      if (!pricing.isFree) {
        if (payFull) paymentOptions.push("FULL_PAYMENT");
        if (payTwoInstallments) paymentOptions.push("TWO_INSTALLMENTS");
        if (payMonthly) paymentOptions.push("MONTHLY");
      }

      // 3. Fallback legacy price for backward compatibility
      const fallbackPrice = legacyPrice(pricing);

      // 4. Initial batch payload if selected
      let initialBatchData = undefined;
      if (configureInitialBatch) {
        // Calculate generated session dates
        const base = new Date(scheduleValues.startDate);
        const weeks = Number(durationWeeks);
        const targetDay = Number(scheduleValues.recurringDay);
        const [startH, startM] = scheduleValues.startTime.split(":").map(Number);
        const [endH, endM] = scheduleValues.endTime.split(":").map(Number);

        const sessions = [];
        for (let w = 0; w < weeks; w++) {
          const d = new Date(base.getTime());
          d.setDate(d.getDate() + w * 7);
          const curDay = d.getDay();
          const diff = (targetDay - curDay + 7) % 7;
          d.setDate(d.getDate() + diff);

          const sStart = new Date(d);
          sStart.setHours(startH, startM, 0, 0);

          const sEnd = new Date(d);
          sEnd.setHours(endH, endM, 0, 0);

          sessions.push({
            sessionNumber: w + 1,
            title: `Week ${w + 1} — ${batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"}`,
            scheduledStartAt: sStart.toISOString(),
            scheduledEndAt: sEnd.toISOString(),
            timezone: scheduleValues.timezone,
          });
        }

        // Exams array
        const examsPayload: Array<{
          title: string;
          examType: ExamType;
          startAt: string;
          endAt: string;
          totalMarks: number;
          passMarks: number;
        }> = [];

        for (const m of mockExams) {
          const s = new Date(m.date);
          const [sh, sm] = m.startTime.split(":").map(Number);
          s.setHours(sh, sm, 0, 0);

          const e = new Date(m.date);
          const [eh, em] = m.endTime.split(":").map(Number);
          e.setHours(eh, em, 0, 0);

          examsPayload.push({
            title: m.title,
            examType: "MOCK",
            startAt: s.toISOString(),
            endAt: e.toISOString(),
            totalMarks: Number(m.totalMarks) || 100,
            passMarks: Number(m.passMarks) || 50,
          });
        }

        if (scheduleFinalExam) {
          const fs = new Date(finalExamDate);
          const [fsh, fsm] = finalExamStartTime.split(":").map(Number);
          fs.setHours(fsh, fsm, 0, 0);

          const fe = new Date(finalExamDate);
          const [feh, fem] = finalExamEndTime.split(":").map(Number);
          fe.setHours(feh, fem, 0, 0);

          examsPayload.push({
            title: "Final Board Readiness Assessment",
            examType: "FINAL",
            startAt: fs.toISOString(),
            endAt: fe.toISOString(),
            totalMarks: Number(finalExamTotalMarks) || 100,
            passMarks: Number(finalExamPassMarks) || 50,
          });
        }

        initialBatchData = {
          batchName: batchName.trim(),
          batchType,
          capacity: Number(capacity),
          accessStatus,
          status: "ACTIVE" as const,
          startDate: scheduleValues.startDate,
          sessions,
          exams: examsPayload,
        };
      }

        // Modules payload
        let modulesPayload: Array<{
          moduleName: string;
          moduleOrder?: number;
          description?: string | null;
          curriculumText?: string | null;
        }> | undefined = undefined;

        if (moduleStructure === "modular") {
          modulesPayload = initialModules
            .filter((m) => m.moduleName.trim().length > 0)
            .map((m, idx) => ({
              moduleName: m.moduleName.trim(),
              moduleOrder: idx + 1,
              description: m.description.trim() || null,
            }));
        } else {
          // Single unified module representing the course
          modulesPayload = [
            {
              moduleName: courseName.trim() || "Course Content",
              moduleOrder: 1,
              description: "Unified course curriculum",
              curriculumText: singleCurriculumText.trim() || null,
            },
          ];
        }

        const metadataTag = serializeCourseOverviewMetadata({
          instructor: instructorName.trim() || "CITECH Learning Hub Faculty",
          level: level || "Exam Prep",
          deliveryModes: [classMode],
          whoCanApply: [
            "Students preparing for exams",
            "Professionals building new skills",
          ],
        });

        const finalDescription = description.trim().length > 0
          ? `${description.trim()}\n\n${metadataTag}`
          : metadataTag;

        const created = await onSubmit(
          {
            courseName: courseName.trim(),
            courseCode: courseCode.trim() || null,
            // Checked by validateStep(1) before the confirmation opens
            category: category as CourseCategory,
            description: finalDescription,
            durationWeeks: Number(durationWeeks),
            price: fallbackPrice,
            currencyCode,
            status,
            isFree: pricing.isFree,
            physicalVenue: buildPhysicalVenue(pricing),
            deliveryOptions,
            paymentOptions,
            isFeatured,
            ...(offerApplies ? { offer: buildOfferInput(syncedOffer, offerOptions) } : {}),
            initialBatch: initialBatchData,
            modules: modulesPayload,
          },
          { file: coverFile }
        );

        if (lecturerIds.length > 0) {
          try {
            await setCourseLecturers(created.courseId, lecturerIds);
          } catch {
            // The course is created; lecturers can be chosen again from Edit course
          }
        }

        if (!pricing.isFree) {
          handleClose();
          return;
        }

        // Free course: optionally announce it, then show the copyable share details.
        // A failed notification must not hide the fact that the course was created.
        let notifyResult: FreeCourseNotifyResult | null = null;
        let notifyError: string | null = null;
        if (notifyStudentsOnCreate && status === "ACTIVE") {
          try {
            notifyResult = await notifyStudentsAboutFreeCourse(created.courseId);
          } catch (err) {
            notifyError = err instanceof Error ? err.message : "Could not notify students.";
          }
        }
        setCreatedFreeCourse({
          courseId: created.courseId,
          courseName: created.courseName,
          notifyResult,
          notifyError,
        });
    } catch (err) {
      setApiError(err instanceof Error ? err.message : "Failed to create course.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={createdFreeCourse ? "Free Course Created" : "Create New Course & Delivery"}
      subtitle={
        createdFreeCourse
          ? "Share the public link so anyone can join without logging in."
          : "Step-based curriculum definition, pricing configuration, and scheduling."
      }
      maxWidth="xl"
    >
      {createdFreeCourse ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl border border-brand-200 dark:border-brand-800/60 bg-brand-50/60 dark:bg-brand-950/30">
            <CheckCircle2 className="w-5 h-5 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
            <div className="text-xs text-brand-950 dark:text-brand-100">
              <span className="font-bold block">&quot;{createdFreeCourse.courseName}&quot; was created as a free course.</span>
              <span className="text-[11px] text-brand-800 dark:text-brand-300">
                Copy the message below to share it anywhere. You can also find it later under the course&apos;s
                &quot;Pricing &amp; Modes&quot; tab.
              </span>
            </div>
          </div>

          <FreeCourseSharePanel
            courseId={createdFreeCourse.courseId}
            initialNotifyResult={createdFreeCourse.notifyResult}
            initialNotifyError={createdFreeCourse.notifyError}
          />

          <div className="flex justify-end pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button type="button" variant="primary" onClick={handleClose}>
              Done
            </Button>
          </div>
        </div>
      ) : (
      <>
      {/* Step Progress Header */}
      <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() => handleStepClick(1)}
          className="flex items-center gap-2 cursor-pointer group bg-transparent border-0 p-0 text-left focus:outline-none"
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
              currentStep === 1
                ? "bg-brand-600 text-white ring-2 ring-brand-600/30"
                : currentStep > 1
                ? "bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 group-hover:bg-brand-200 dark:group-hover:bg-brand-900"
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            }`}
          >
            1
          </span>
          <span className={`text-xs font-semibold ${currentStep === 1 ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200"}`}>
            Details
          </span>
        </button>

        <div className="w-6 h-0.5 bg-slate-200 dark:bg-slate-700" />

        <button
          type="button"
          onClick={() => handleStepClick(2)}
          className="flex items-center gap-2 cursor-pointer group bg-transparent border-0 p-0 text-left focus:outline-none"
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
              currentStep === 2
                ? "bg-brand-600 text-white ring-2 ring-brand-600/30"
                : currentStep > 2
                ? "bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 group-hover:bg-brand-200 dark:group-hover:bg-brand-900"
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            }`}
          >
            2
          </span>
          <span className={`text-xs font-semibold ${currentStep === 2 ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200"}`}>
            Delivery &amp; Pricing
          </span>
        </button>

        <div className="w-6 h-0.5 bg-slate-200 dark:bg-slate-700" />

        <button
          type="button"
          onClick={() => handleStepClick(3)}
          className="flex items-center gap-2 cursor-pointer group bg-transparent border-0 p-0 text-left focus:outline-none"
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
              currentStep === 3
                ? "bg-brand-600 text-white ring-2 ring-brand-600/30"
                : currentStep > 3
                ? "bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 group-hover:bg-brand-200 dark:group-hover:bg-brand-900"
                : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            }`}
          >
            3
          </span>
          <span className={`text-xs font-semibold ${currentStep === 3 ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200"}`}>
            Delivery Batch
          </span>
        </button>

        <div className="w-6 h-0.5 bg-slate-200 dark:bg-slate-700" />

        <button
          type="button"
          onClick={() => handleStepClick(4)}
          className="flex items-center gap-2 cursor-pointer group bg-transparent border-0 p-0 text-left focus:outline-none"
        >
          <span
            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
              currentStep === 4 ? "bg-brand-600 text-white ring-2 ring-brand-600/30" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
            }`}
          >
            4
          </span>
          <span className={`text-xs font-semibold ${currentStep === 4 ? "text-slate-900 dark:text-white" : "text-slate-500 dark:text-slate-400 group-hover:text-slate-700 dark:group-hover:text-slate-200"}`}>
            Exams &amp; Review
          </span>
        </button>
      </div>

      {apiError && (
        <div className="mb-4 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-lg text-xs text-rose-700 dark:text-rose-300">
          {apiError}
        </div>
      )}

      <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="flex flex-col gap-4">
        {/* STEP 1: Details */}
        {currentStep === 1 && (
          <div className="flex flex-col gap-4">
            <Input
              label="Course Name"
              required
              placeholder="e.g. Foundations of Data Analysis"
              value={courseName}
              onChange={(e) => {
                setCourseName(e.target.value);
                if (errors.courseName) setErrors((prev) => ({ ...prev, courseName: "" }));
              }}
              error={errors.courseName}
              helperText="Title shown on the course card and website."
            />

            <Select
              label="Category"
              required
              placeholder="Select who this course is for"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as CourseCategory);
                if (errors.category) setErrors((prev) => ({ ...prev, category: "" }));
              }}
              error={errors.category}
              options={COURSE_CATEGORIES}
              helperText="The website lists the course under this category in its Courses menu."
            />

            <Input
              label="Course reference"
              placeholder="e.g. PF"
              maxLength={10}
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              helperText="2 to 10 letters or digits. Used to name batches, e.g. PF-JAN-B01."
            />

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Description <span className="text-slate-400 dark:text-slate-500 font-normal">(Optional)</span>
              </label>
              <textarea
                rows={3}
                className="w-full text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-colors"
                placeholder="Syllabus scope, curriculum topics, learning outcomes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Input
                label="Academic Weeks"
                type="number"
                step="1"
                min="1"
                required
                placeholder="12"
                value={durationWeeks === "" ? "" : durationWeeks}
                onChange={(e) =>
                  handleDurationChange(
                    e.target.value === "" ? "" : parseInt(e.target.value, 10)
                  )
                }
                error={errors.durationWeeks}
                helperText="Total teaching and assessment timeframe in weeks."
              />

              <Select
                label="Course Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as CourseStatus)}
                helperText="Lifecycle state for administrative discovery."
              >
                <option value="DRAFT">Draft — In Preparation</option>
                <option value="ACTIVE">Active — Available for Batches</option>
                <option value="INACTIVE">Inactive — Archived</option>
              </Select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <LecturerPicker
                value={lecturerIds}
                onChange={(ids, names) => {
                  setLecturerIds(ids);
                  setInstructorName(names.join(", "));
                }}
                helperText="Registered lecturers. Shown under the program overview; they can run every batch's live classes."
              />

              <Select
                label="Course Level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                helperText="Educational tier displayed on course details card."
              >
                <option value="Exam Prep">Exam Prep</option>
                <option value="Certificate / Diploma">Certificate / Diploma</option>
                <option value="Advanced">Advanced</option>
                <option value="Foundation">Foundation</option>
              </Select>
            </div>

            <Select
              label="Mode of Delivery"
              value={classMode}
              onChange={(e) => setClassMode(e.target.value as ClassMode)}
              helperText="How the classes are held. Shown in the Course Overview and on the website."
            >
              {CLASS_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </Select>

            <CourseCoverPicker file={coverFile} onFileChange={setCoverFile} />

            {/* Course Module Structure */}
            <div className="flex flex-col gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
              <div>
                <span className="text-xs font-semibold text-slate-900 dark:text-white block">
                  Course Structure &amp; Modules
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                  Choose whether this course operates as a single unified course or with multiple distinct modules.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setModuleStructure("single")}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    moduleStructure === "single"
                      ? "border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 text-brand-950 dark:text-brand-200 ring-1 ring-brand-600"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">Single Unified Course</span>
                    {moduleStructure === "single" && (
                      <span className="text-[10px] font-semibold bg-brand-600 text-white px-1.5 py-0.5 rounded-full">
                        Selected
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">
                    Runs as a unified course — no separate module sections or badges.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setModuleStructure("modular")}
                  className={`p-3 rounded-lg border text-left transition-all ${
                    moduleStructure === "modular"
                      ? "border-brand-600 bg-brand-50/50 dark:bg-brand-950/30 text-brand-950 dark:text-brand-200 ring-1 ring-brand-600"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold">Multi-Module Structure</span>
                    {moduleStructure === "modular" && (
                      <span className="text-[10px] font-semibold bg-brand-600 text-white px-1.5 py-0.5 rounded-full">
                        Selected
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">
                    Multiple structured modules with separate banners, curriculum, and notes.
                  </div>
                </button>
              </div>

              {/* Single unified curriculum definition */}
              {moduleStructure === "single" && (
                <div className="mt-2 pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Unified Course Curriculum Topics
                    </span>
                    <button
                      type="button"
                      onClick={() => setSingleCurriculumText(DEFAULT_CURRICULUM_TOPICS.join("\n"))}
                      className="text-[11px] text-brand-700 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 font-medium underline"
                    >
                      Reset to Default Topics
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    className="w-full text-xs font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    placeholder="Add curriculum topics (one per line)..."
                    value={singleCurriculumText}
                    onChange={(e) => setSingleCurriculumText(e.target.value)}
                  />
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Add as many curriculum points as needed (one topic per line). Each topic appears as an interactive verified checklist item in the Course Overview.
                  </span>
                </div>
              )}

              {/* Multi-module definition inputs */}
              {moduleStructure === "modular" && (
                <div className="mt-2 pt-3 border-t border-slate-200 dark:border-slate-700 flex flex-col gap-2.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Initial Modules</span>
                  {initialModules.map((mod, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <input
                        type="text"
                        placeholder={`Module ${idx + 1} title`}
                        value={mod.moduleName}
                        onChange={(e) => {
                          const updated = [...initialModules];
                          updated[idx].moduleName = e.target.value;
                          setInitialModules(updated);
                        }}
                        className="flex-1 text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                      />
                      {initialModules.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setInitialModules(initialModules.filter((_, i) => i !== idx))}
                          className="text-xs text-rose-500 hover:text-rose-700 px-1.5 py-1"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setInitialModules([
                        ...initialModules,
                        { moduleName: `Module ${initialModules.length + 1}`, description: "" },
                      ])
                    }
                    className="text-xs text-brand-700 dark:text-brand-400 font-semibold hover:text-brand-800 dark:hover:text-brand-300 self-start mt-1 flex items-center gap-1"
                  >
                    + Add Another Module
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Delivery & Pricing */}
        {currentStep === 2 && (
          <div className="flex flex-col gap-4">
            {/* Currency Selector */}
            <Select
              label="Configured Currency"
              value={currencyCode}
              onChange={(e) => setCurrencyCode(e.target.value)}
              helperText="ISO 4217 standard currency applied to all course pricing options."
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label}
                </option>
              ))}
            </Select>

            <CoursePricingEditor
              value={pricing}
              onChange={(next) => {
                setPricing(next);
                if (Object.keys(errors).length) setErrors({});
              }}
              currencyCode={currencyCode}
              errors={errors}
              idPrefix="create-course"
            />

            {pricing.isFree && (
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notifyStudentsOnCreate}
                  onChange={(e) => setNotifyStudentsOnCreate(e.target.checked)}
                  className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                />
                <span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Notify all students when the course is created
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Sends an announcement with a copyable message and the public link.{" "}
                    {status === "ACTIVE"
                      ? "The course is Active, so it will be sent right away."
                      : "Only sent for Active courses: this course is not Active yet, so you can notify students later from its Pricing & Modes tab."}
                  </span>
                </span>
              </label>
            )}

            {/* Allowed Payment Options */}
            {!pricing.isFree && (
            <div className="flex flex-col gap-2 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
              <span className="text-xs font-semibold text-slate-900 dark:text-white">
                Accepted Payment Options
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Choose which financial installment options are offered at student enrollment.
              </span>

              {errors.paymentOptions && (
                <div className="text-xs text-rose-600 dark:text-rose-400 font-medium">{errors.paymentOptions}</div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-1">
                <label className="flex items-start gap-2 p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:border-slate-300 dark:hover:border-slate-600">
                  <input
                    type="checkbox"
                    checked={payFull}
                    onChange={(e) => setPayFull(e.target.checked)}
                    className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Full Payment</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">100% upfront on enrollment</div>
                  </div>
                </label>

                <label className="flex items-start gap-2 p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:border-slate-300 dark:hover:border-slate-600">
                  <input
                    type="checkbox"
                    checked={payTwoInstallments}
                    onChange={(e) => setPayTwoInstallments(e.target.checked)}
                    className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Two Installments</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">50% on start + 50% midpoint</div>
                  </div>
                </label>

                <label className="flex items-start gap-2 p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer hover:border-slate-300 dark:hover:border-slate-600">
                  <input
                    type="checkbox"
                    checked={payMonthly}
                    onChange={(e) => setPayMonthly(e.target.checked)}
                    className="mt-0.5 rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                  />
                  <div>
                    <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Monthly Payments</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Spread across cohort duration</div>
                  </div>
                </label>
              </div>
            </div>
            )}

            {/* Promotion on the public website */}
            <div className="flex flex-col gap-2.5 p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
              <div className="flex flex-col">
                <span className="text-xs font-semibold text-slate-900 dark:text-white">Promotion</span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Both can also be changed later from the Courses tab.
                </span>
              </div>

              <label
                className={`flex items-start gap-2.5 p-2.5 rounded-lg border cursor-pointer transition-all ${
                  isFeatured
                    ? "border-amber-400 bg-amber-50/70 dark:bg-amber-950/30"
                    : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="mt-0.5 rounded text-amber-500 focus:ring-amber-500 w-4 h-4"
                />
                <span>
                  <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                    <Star className={`w-3.5 h-3.5 ${isFeatured ? "fill-amber-400 text-amber-500" : "text-slate-400"}`} />
                    Featured course
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Highlighted at the top of the MedInstitute courses page.
                  </span>
                </span>
              </label>

              {!pricing.isFree && (
                <div
                  className={`flex flex-col gap-3 p-2.5 rounded-lg border transition-all ${
                    launchWithOffer
                      ? "border-rose-300 dark:border-rose-900/60 bg-white dark:bg-slate-900"
                      : "border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  }`}
                >
                  <label className="flex items-start gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={launchWithOffer}
                      onChange={(e) => {
                        setLaunchWithOffer(e.target.checked);
                        setOfferErrors({});
                      }}
                      className="mt-0.5 rounded text-rose-500 focus:ring-rose-500 w-4 h-4"
                    />
                    <span>
                      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
                        <Tag className="w-3.5 h-3.5 text-rose-500" />
                        Launch with a limited-time offer
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        Lower prices until a deadline. Students pay the offer price if they start paying before it ends;
                        afterwards the main prices above apply.
                      </span>
                    </span>
                  </label>
                  {launchWithOffer && (
                    <CourseOfferEditor
                      value={syncedOffer}
                      onChange={(next) => {
                        setOfferState(next);
                        if (Object.keys(offerErrors).length) setOfferErrors({});
                      }}
                      options={offerOptions}
                      currencyCode={currencyCode}
                      errors={offerErrors}
                      idPrefix="create-offer"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 3: Initial Delivery (Optional Batch Setup) */}
        {currentStep === 3 && (
          <div className="flex flex-col gap-4">
            <div className="p-3.5 bg-brand-50/60 dark:bg-brand-950/30 border border-brand-200/90 dark:border-brand-800/60 rounded-xl">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={configureInitialBatch}
                  onChange={(e) => setConfigureInitialBatch(e.target.checked)}
                  className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                />
                <div>
                  <span className="text-xs font-bold text-brand-950 dark:text-brand-200">
                    Configure an Initial Group Batch & Schedule Now
                  </span>
                  <div className="text-[11px] text-brand-800 dark:text-brand-400">
                    If unchecked, course creation will complete without a batch. You can create delivery batches later.
                  </div>
                </div>
              </label>
            </div>

            {configureInitialBatch && (
              <div className="flex flex-col gap-4 pt-1">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Batch Name"
                    required
                    placeholder="e.g. Autumn 2026 Core Cohort"
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    error={errors.batchName}
                  />

                  <Select
                    label="Curriculum Offering Type"
                    value={batchType}
                    onChange={(e) =>
                      setBatchType(e.target.value as "CORE_THEORY" | "RAPID_REVISION")
                    }
                    helperText="Reuses existing approved BatchType domain classification."
                  >
                    <option value="CORE_THEORY">Core Theory</option>
                    <option value="RAPID_REVISION">Rapid Revision</option>
                  </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <Input
                    label="Cohort Capacity"
                    type="number"
                    min="1"
                    value={capacity === "" ? "" : capacity}
                    onChange={(e) =>
                      setCapacity(e.target.value === "" ? "" : parseInt(e.target.value, 10))
                    }
                    error={errors.capacity}
                  />

                  <Select
                    label="Enrollment Access"
                    value={accessStatus}
                    onChange={(e) => setAccessStatus(e.target.value as "OPEN" | "CLOSED")}
                  >
                    <option value="OPEN">Open — Accepting Students</option>
                    <option value="CLOSED">Closed — Registration Locked</option>
                  </Select>
                </div>

                {/* Recurring Schedule Builder */}
                <div className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
                  <span className="text-xs font-bold text-slate-900 dark:text-white block mb-3">
                    Weekly Live Lesson Schedule Builder
                  </span>
                  <CourseScheduleBuilder
                    values={scheduleValues}
                    onChange={(updated) => setScheduleValues((prev) => ({ ...prev, ...updated }))}
                    errors={errors}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Exams & Review */}
        {currentStep === 4 && (
          <div className="flex flex-col gap-4">
            {configureInitialBatch ? (
              <div className="flex flex-col gap-3.5 p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/90 dark:border-slate-700 rounded-xl">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Mock Exam Scheduling
                    </span>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      Schedule practice tests for cohort assessment.
                    </div>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={addMockExam}>
                    + Add Mock Exam
                  </Button>
                </div>

                {mockExams.length === 0 ? (
                  <div className="text-xs text-slate-400 dark:text-slate-400 italic p-3 text-center bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
                    No mock exams added. Click &quot;+ Add Mock Exam&quot; to add one.
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {mockExams.map((m, idx) => (
                      <div
                        key={idx}
                        className="flex flex-col sm:flex-row sm:items-center gap-2 p-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                      >
                        <div className="flex-1 min-w-[140px]">
                          <input
                            type="text"
                            className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded font-medium"
                            value={m.title}
                            onChange={(e) => {
                              const v = e.target.value;
                              setMockExams((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, title: v } : item))
                              );
                            }}
                            placeholder="Exam Title"
                          />
                        </div>
                        <div className="w-32">
                          <input
                            type="date"
                            className="w-full text-xs px-2 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded font-mono"
                            value={m.date}
                            onChange={(e) => {
                              const v = e.target.value;
                              setMockExams((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, date: v } : item))
                              );
                            }}
                          />
                        </div>
                        <div className="flex items-center gap-1 font-mono text-[11px]">
                          <input
                            type="time"
                            className="w-16 px-1 py-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded"
                            value={m.startTime}
                            onChange={(e) => {
                              const v = e.target.value;
                              setMockExams((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, startTime: v } : item))
                              );
                            }}
                          />
                          <span className="text-slate-500 dark:text-slate-400">–</span>
                          <input
                            type="time"
                            className="w-16 px-1 py-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded"
                            value={m.endTime}
                            onChange={(e) => {
                              const v = e.target.value;
                              setMockExams((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, endTime: v } : item))
                              );
                            }}
                          />
                          <span className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded font-sans font-semibold">
                            {getExamDurationDisplay(m.startTime, m.endTime)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Total:</span>
                            <input
                              type="number"
                              min={1}
                              className="w-14 text-xs px-1.5 py-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded font-semibold text-slate-800 dark:text-slate-100"
                              value={m.totalMarks}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setMockExams((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, totalMarks: v } : item))
                                );
                              }}
                            />
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span>Pass:</span>
                            <input
                              type="number"
                              min={0}
                              max={m.totalMarks}
                              className="w-14 text-xs px-1.5 py-1 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 rounded font-semibold text-slate-800 dark:text-slate-100"
                              value={m.passMarks}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                setMockExams((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, passMarks: v } : item))
                                );
                              }}
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => removeMockExam(idx)}
                            className="text-rose-500 hover:text-rose-700 text-xs font-bold px-1"
                            title="Remove Exam"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Optional Final Exam */}
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer mb-2">
                    <input
                      type="checkbox"
                      checked={scheduleFinalExam}
                      onChange={(e) => setScheduleFinalExam(e.target.checked)}
                      className="rounded text-brand-600 focus:ring-brand-500 w-4 h-4"
                    />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Schedule Final Exam Now (Optional)
                    </span>
                  </label>

                  {scheduleFinalExam && (
                    <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg items-end">
                      <div className="sm:col-span-2">
                        <Input
                          label="Final Exam Date"
                          type="date"
                          value={finalExamDate}
                          onChange={(e) => setFinalExamDate(e.target.value)}
                        />
                      </div>
                      <div>
                        <Input
                          label="Start Time"
                          type="time"
                          value={finalExamStartTime}
                          onChange={(e) => setFinalExamStartTime(e.target.value)}
                        />
                      </div>
                      <div>
                        <Input
                          label="End Time"
                          type="time"
                          value={finalExamEndTime}
                          onChange={(e) => setFinalExamEndTime(e.target.value)}
                        />
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 pb-2">
                        Duration:{" "}
                        <span className="font-semibold text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded text-[11px]">
                          {getExamDurationDisplay(finalExamStartTime, finalExamEndTime)}
                        </span>
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          label="Total Marks"
                          type="number"
                          min={1}
                          value={finalExamTotalMarks}
                          onChange={(e) => setFinalExamTotalMarks(Number(e.target.value))}
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Input
                          label="Pass Marks"
                          type="number"
                          min={0}
                          max={finalExamTotalMarks}
                          value={finalExamPassMarks}
                          onChange={(e) => setFinalExamPassMarks(Number(e.target.value))}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-600 dark:text-slate-400">
                <span className="font-semibold text-slate-800 dark:text-slate-200">Batch Scheduling Deferred:</span> No initial batch is being created at this time. Mock and final exams can be scheduled against future cohorts under the Course Details page.
              </div>
            )}

            {/* Complete Configuration Summary Card */}
            <div className="p-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xs flex flex-col gap-3">
              <span className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider text-[11px] pb-1 border-b border-slate-100 dark:border-slate-700">
                Course Review Summary
              </span>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Course Name</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{courseName || "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Category</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{category ? courseCategoryLabel(category) : "—"}</span>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Academic Weeks</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{durationWeeks} weeks</span>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Currency</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{currencyCode}</span>
                </div>
                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Initial Status</span>
                  <Badge variant={status === "ACTIVE" ? "success" : status === "INACTIVE" ? "danger" : "neutral"} size="sm">
                    {status}
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-700">
                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">
                    {pricing.isFree ? "Course Access" : "Formats & Prices"}
                  </span>
                  <div className="flex flex-col gap-1 mt-0.5">
                    {pricing.isFree ? (
                      <Badge variant="success" size="sm">Free Course</Badge>
                    ) : (
                      COURSE_FORMATS.filter((f) => pricing.formats[f].enabled).map((format) => (
                        <span key={format} className="font-medium text-slate-800 dark:text-slate-200">
                          <span className="font-bold">{COURSE_FORMAT_LABELS[format]}:</span>{" "}
                          {DELIVERY_MODES.filter((m) => pricing.formats[format][m].enabled)
                            .map(
                              (m) =>
                                `${m === "INDIVIDUAL" ? "Individual" : "Group"} ${formatCurrency(
                                  pricing.formats[format][m].price,
                                  currencyCode
                                )}`
                            )
                            .join(" · ")}
                          {format === "PHYSICAL" && buildPhysicalVenue(pricing) && (
                            <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400 whitespace-pre-line">
                              Venue: {buildPhysicalVenue(pricing)}
                            </span>
                          )}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Accepted Payment Plans</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {pricing.isFree ? (
                      <span className="text-slate-500 dark:text-slate-400">None: no fees are charged</span>
                    ) : (
                      <>
                        {payFull && <Badge variant="success" size="sm">Full Payment</Badge>}
                        {payTwoInstallments && <Badge variant="neutral" size="sm">Two Installments</Badge>}
                        {payMonthly && <Badge variant="neutral" size="sm">Monthly Payments</Badge>}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {(isFeatured || offerApplies) && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 text-xs flex flex-col gap-1">
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Promotion</span>
                  {isFeatured && (
                    <span className="flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> Featured on the website
                    </span>
                  )}
                  {offerApplies && (
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      <span className="font-bold text-rose-600 dark:text-rose-400">
                        {syncedOffer.label.trim() || "Limited-time offer"}
                      </span>{" "}
                      until {new Date(fromDateTimeLocal(syncedOffer.endsAt) ?? Date.now()).toLocaleString()}:{" "}
                      {offerOptions
                        .filter((o) => syncedOffer.prices[offerKey(o.format, o.mode)]?.enabled)
                        .map(
                          (o) =>
                            `${optionLabel(o.format, o.mode)} ${formatCurrency(
                              syncedOffer.prices[offerKey(o.format, o.mode)].price,
                              currencyCode
                            )}`
                        )
                        .join(" · ")}
                    </span>
                  )}
                </div>
              )}

              {configureInitialBatch && (
                <div className="pt-2 border-t border-slate-100 dark:border-slate-700 text-xs">
                  <span className="text-slate-400 dark:text-slate-500 block text-[11px]">Initial Batch & Delivery</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {batchName} ({batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"})
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 block text-[11px]">
                    Starts {scheduleValues.startDate} • {durationWeeks} live sessions • {mockExams.length} mock exam(s)
                    {scheduleFinalExam && " • Final exam scheduled"}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Wizard Footer Controls */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
          {currentStep > 1 ? (
            <Button type="button" variant="outline" onClick={handleBack} disabled={isSubmitting}>
              ← Back
            </Button>
          ) : (
            <Button type="button" variant="outline" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
          )}

          <div className="flex items-center gap-2">
            {currentStep < 4 ? (
              <Button type="button" variant="primary" onClick={handleNext}>
                Next →
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                disabled={isSubmitting}
              >
                Create Course
              </Button>
            )}
          </div>
        </div>
      </form>
      </>
      )}

      <ConfirmationModal
        isOpen={confirmCreateOpen}
        onClose={() => setConfirmCreateOpen(false)}
        onConfirm={executeCreate}
        title="Create Course?"
        message={`Are you sure you want to create the course "${courseName.trim()}"?`}
        confirmText="Yes, Create Course"
        variant="primary"
        isLoading={isSubmitting}
      />
    </Modal>
  );
}
