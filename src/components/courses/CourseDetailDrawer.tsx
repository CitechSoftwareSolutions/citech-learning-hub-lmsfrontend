import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Course, CourseSession, BatchItem, ExamItem } from "../../types/course.types";
import { CourseModuleManager } from "./CourseModuleManager";
import { CourseProgramOverview } from "./CourseProgramOverview";
import { Drawer } from "../ui/Drawer";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { CourseStatusBadge, Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { UISelect } from "../common/UISelect";
import { formatCurrency } from "../../utils/currency";
import { summarizeCoursePricing, DELIVERY_MODE_LABELS } from "../../utils/course";
import { FreeCourseSharePanel } from "./FreeCourseSharePanel";
import { CoursePromotionBadges } from "./CoursePromotionBadges";
import { currentCourseOffer, optionLabel } from "./courseOffer";
import { CourseSessionList } from "./CourseSessionList";
import { CourseScheduleBuilder, ScheduleBuilderValues } from "./CourseScheduleBuilder";
import {
  getCourseById,
  rescheduleSession,
  updateSession,
  generateBatchSchedule,
  createBatchExam,
  deleteExam,
} from "../../services/course.service";
import {
  BookOpenIcon,
  ClockIcon,
  Trash2Icon,
  EditIcon,
  SettingsIcon,
  BarChartIcon,
} from "../ui/Icons";

interface CourseDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course | null;
  onEditClick: (course: Course) => void;
  onDeleteClick: (course: Course) => void;
  onCourseUpdated?: () => void;
}

type TabType = "overview" | "pricing" | "sessions" | "exams" | "academic" | "modules";

export function CourseDetailDrawer({
  isOpen,
  onClose,
  course: initialCourse,
  onEditClick,
  onDeleteClick,
  onCourseUpdated,
}: CourseDetailDrawerProps) {
  const [currentTab, setCurrentTab] = useState<TabType>("overview");
  const [course, setCourse] = useState<Course | null>(initialCourse);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

  // Generate schedule modal state
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [scheduleValues, setScheduleValues] = useState<ScheduleBuilderValues>({
    startDate: new Date().toISOString().split("T")[0],
    academicWeeks: initialCourse?.durationWeeks || 12,
    recurringDay: 6,
    startTime: "18:00",
    endTime: "20:00",
    timezone: "Europe/London",
    liveUrl: "",
  });
  const [isGeneratingSchedule, setIsGeneratingSchedule] = useState(false);

  // Add exam modal state
  const [addExamModalOpen, setAddExamModalOpen] = useState(false);
  const [examTitle, setExamTitle] = useState("");
  const [examType, setExamType] = useState<"MOCK" | "FINAL">("MOCK");
  const [examDate, setExamDate] = useState("");
  const [examStart, setExamStart] = useState("09:00");
  const [examEnd, setExamEnd] = useState("12:00");
  const [examTotalMarks, setExamTotalMarks] = useState(100);
  const [examPassMarks, setExamPassMarks] = useState(50);
  const [isAddingExam, setIsAddingExam] = useState(false);

  // Delete exam confirmation state
  const [deletingExamId, setDeletingExamId] = useState<number | null>(null);
  const [isDeletingExam, setIsDeletingExam] = useState(false);

  // Reload rich course details when drawer opens
  useEffect(() => {
    let active = true;
    if (isOpen && initialCourse?.courseId) {
      getCourseById(initialCourse.courseId)
        .then((full) => {
          if (active) {
            setCourse(full);
            if (full.batches && full.batches.length > 0) {
              setSelectedBatchId((prev) => (prev ? prev : full.batches![0].batchId));
            }
          }
        })
        .catch(() => {
          if (active) setCourse(initialCourse);
        });
    }
    return () => {
      active = false;
    };
  }, [isOpen, initialCourse]);

  async function refreshCourse(courseId: number) {
    try {
      const full = await getCourseById(courseId);
      setCourse(full);
      if (full.batches && full.batches.length > 0) {
        setSelectedBatchId((prev) => (prev ? prev : full.batches![0].batchId));
      }
    } catch {
      // Keep current course state
    }
  }

  if (!course) return null;

  const batches: BatchItem[] = course.batches || [];
  const selectedBatch = batches.find((b) => b.batchId === selectedBatchId) || batches[0];
  const sessions: CourseSession[] = selectedBatch?.courseSessions || [];
  const exams: ExamItem[] = selectedBatch?.exams || [];

  const createdDate = course.createdAt
    ? new Date(course.createdAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "Not recorded";

  const currency = course.currencyCode || null;

  async function handleSessionReschedule(
    sessionId: number,
    data: { scheduledStartAt: string; scheduledEndAt: string; rescheduleReason?: string }
  ) {
    await rescheduleSession(sessionId, data);
    if (course) await refreshCourse(course.courseId);
    if (onCourseUpdated) onCourseUpdated();
  }

  async function handleSessionLiveUrl(sessionId: number, liveUrl: string | null) {
    await updateSession(sessionId, { liveUrl });
    if (course) await refreshCourse(course.courseId);
    if (onCourseUpdated) onCourseUpdated();
  }

  async function handleGenerateScheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatch) return;
    setIsGeneratingSchedule(true);
    try {
      await generateBatchSchedule(selectedBatch.batchId, {
        startDate: scheduleValues.startDate,
        academicWeeks: course ? course.durationWeeks : 12,
        recurringDays: [scheduleValues.recurringDay],
        startTime: scheduleValues.startTime,
        endTime: scheduleValues.endTime,
        timezone: scheduleValues.timezone,
        liveUrl: scheduleValues.liveUrl || undefined,
      });
      setScheduleModalOpen(false);
      if (course?.courseId) await refreshCourse(course.courseId);
      if (onCourseUpdated) onCourseUpdated();
    } finally {
      setIsGeneratingSchedule(false);
    }
  }

  async function handleAddExamSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBatch) return;
    setIsAddingExam(true);
    try {
      const s = new Date(examDate);
      const [sh, sm] = examStart.split(":").map(Number);
      s.setHours(sh, sm, 0, 0);

      const end = new Date(examDate);
      const [eh, em] = examEnd.split(":").map(Number);
      end.setHours(eh, em, 0, 0);

      await createBatchExam(selectedBatch.batchId, {
        title: examTitle.trim() || (examType === "FINAL" ? "Final Examination" : "Mock Exam"),
        examType,
        startAt: s.toISOString(),
        endAt: end.toISOString(),
        totalMarks: Number(examTotalMarks),
        passMarks: Number(examPassMarks),
      });

      setAddExamModalOpen(false);
      setExamTitle("");
      if (course?.courseId) await refreshCourse(course.courseId);
      if (onCourseUpdated) onCourseUpdated();
    } finally {
      setIsAddingExam(false);
    }
  }

  async function handleDeleteExam(examId: number) {
    await deleteExam(examId);
    if (course?.courseId) await refreshCourse(course.courseId);
    if (onCourseUpdated) onCourseUpdated();
  }

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={course.courseName}
      subtitle={`Course ID: #${course.courseId}`}
      width="2xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClose();
              onDeleteClick(course);
            }}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
            className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
          >
            Delete Course
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onClose();
                onEditClick(course);
              }}
              leftIcon={<EditIcon className="w-4 h-4" />}
            >
              Edit Course
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100/90 dark:bg-slate-800 rounded-xl border border-slate-200/70 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setCurrentTab("overview")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "overview"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Overview
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("pricing")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "pricing"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Pricing &amp; Modes
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("sessions")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "sessions"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Live Sessions
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("exams")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "exams"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Exams
          </button>
          <button
            type="button"
            onClick={() => setCurrentTab("academic")}
            className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
              currentTab === "academic"
                ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            Analytics &amp; Cutoffs
          </button>
          {course.modules && course.modules.length > 1 && (
            <button
              type="button"
              onClick={() => setCurrentTab("modules")}
              className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-lg transition-all ${
                currentTab === "modules"
                  ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              Modules ({course.modules.length})
            </button>
          )}
        </div>

        {/* TAB 1: Overview matching reference design */}
        {currentTab === "overview" && (
          <div className="flex flex-col gap-6">
            <CourseProgramOverview course={course} />

            {/* Quick Summary of Associated Cohorts */}
            <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Associated Delivery Batches
                </h4>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {batches.length} {batches.length === 1 ? "Cohort" : "Cohorts"}
                </span>
              </div>
              {batches.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-slate-400 italic">No batches created for this course yet.</div>
              ) : (
                <div className="divide-y divide-slate-200/60 dark:divide-slate-700">
                  {batches.map((b) => (
                    <div key={b.batchId} className="py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">{b.batchName}</span>
                        <span className="text-slate-500 dark:text-slate-400 ml-2 text-[11px]">
                          ({b.batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"})
                        </span>
                      </div>
                      <Badge variant={b.status === "ACTIVE" ? "success" : "neutral"} size="sm">
                        {b.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Delivery & Pricing */}
        {currentTab === "pricing" && (
          <div className="flex flex-col gap-4">
            {/* Promotion on the website (managed from the Courses list: star button / Manage Offer) */}
            {(course.isFeatured || currentCourseOffer(course)) && (
              <div className="bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-900/50 rounded-xl p-4 flex flex-col gap-2">
                <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">Promotion</h4>
                <CoursePromotionBadges course={course} />
                {(() => {
                  const offer = currentCourseOffer(course);
                  if (!offer) return null;
                  return (
                    <div className="flex flex-col gap-1 text-xs text-slate-600 dark:text-slate-300">
                      {offer.label && <span className="font-semibold">{offer.label}</span>}
                      {offer.prices.map((p) => (
                        <span key={`${p.format}.${p.mode}`}>
                          {optionLabel(p.format, p.mode)}:{" "}
                          <span className="font-bold text-rose-600 dark:text-rose-400">
                            {formatCurrency(p.offerPrice, course.currencyCode)}
                          </span>
                        </span>
                      ))}
                      <span className="text-[11px] text-slate-400">
                        Until {new Date(offer.endsAt).toLocaleString()}
                      </span>
                    </div>
                  );
                })()}
              </div>
            )}
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
                {course.isFree ? "Free Course" : "Tuition Pricing Matrix"}
              </h4>

              {course.isFree ? (
                <FreeCourseSharePanel key={course.courseId} courseId={course.courseId} />
              ) : summarizeCoursePricing(course).length > 0 ? (
                <div className="flex flex-col gap-4">
                  {summarizeCoursePricing(course).map((group) => (
                    <div key={group.format}>
                      <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wide block mb-2">
                        {group.label} Course
                      </span>
                      {group.format === "PHYSICAL" && (
                        <div className="mb-2 text-xs text-slate-700 dark:text-slate-300">
                          <span className="font-semibold">Venue: </span>
                          {course.physicalVenue ? (
                            <span className="whitespace-pre-line">{course.physicalVenue}</span>
                          ) : (
                            <span className="italic text-amber-700 dark:text-amber-400">Not set. Click &quot;Edit Course&quot; to add it.</span>
                          )}
                        </div>
                      )}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {group.options.map((opt) => (
                          <div
                            key={`${group.format}-${opt.mode}`}
                            className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/60"
                          >
                            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium block">
                              {DELIVERY_MODE_LABELS[opt.mode]}
                            </span>
                            <span className="text-lg font-bold text-brand-800 dark:text-brand-400 mt-1 block">
                              {formatCurrency(opt.price, currency)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
                  <span className="font-semibold block">Legacy Unconfigured Pricing:</span>
                  Base course price is {formatCurrency(course.price, currency)}. Specific individual and group delivery options have not been set up. Click &quot;Edit Course&quot; to configure.
                </div>
              )}
            </div>

            {/* Payment Options (none for a free course) */}
            {!course.isFree && (
            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-3">
                Accepted Payment Plans
              </h4>
              {course.paymentOptions && course.paymentOptions.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {course.paymentOptions.map((po) => (
                    <Badge key={po.paymentType} variant="success" size="md">
                      {po.paymentType === "FULL_PAYMENT"
                        ? "Full Payment (100%)"
                        : po.paymentType === "TWO_INSTALLMENTS"
                        ? "Two Installments (50% + 50%)"
                        : "Monthly Installments"}
                    </Badge>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-slate-500 dark:text-slate-400 italic">
                  No payment plans explicitly restricted. Default enrollment options apply.
                </div>
              )}
            </div>
            )}
          </div>
        )}

        {/* TAB 3: Batches & Sessions */}
        {currentTab === "sessions" && (
          <div className="flex flex-col gap-4">
            {batches.length > 0 ? (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 shrink-0">Selected Batch:</span>
                  <UISelect
                    value={selectedBatch?.batchId}
                    onChange={(e) => setSelectedBatchId(Number(e.target.value))}
                    className="text-xs font-medium h-8 py-1 min-w-[200px]"
                    wrapperClassName="min-w-[200px]"
                  >
                    {batches.map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchName} ({b.batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"})
                      </option>
                    ))}
                  </UISelect>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setScheduleModalOpen(true)}
                >
                  {sessions.length > 0 ? "Regenerate Schedule" : "Generate Schedule"}
                </Button>
              </div>
            ) : (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
                No delivery batches exist for this course yet. Create a batch first under Batch Management or during Course creation.
              </div>
            )}

            {selectedBatch && (
              <CourseSessionList
                sessions={sessions}
                onReschedule={handleSessionReschedule}
                onUpdateLiveUrl={handleSessionLiveUrl}
              />
            )}
          </div>
        )}

        {/* TAB 4: Exams */}
        {currentTab === "exams" && (
          <div className="flex flex-col gap-4">
            {batches.length > 0 && (
              <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Cohort:</span>
                  <span className="text-xs font-bold text-slate-900 dark:text-white">{selectedBatch?.batchName}</span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setAddExamModalOpen(true)}
                >
                  + Schedule Exam
                </Button>
              </div>
            )}

            {exams.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl">
                No mock or final exams scheduled for this cohort yet. Click &quot;+ Schedule Exam&quot; to add one.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-700/80 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800">
                {exams.map((exam) => (
                  <div key={exam.examId} className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{exam.title}</span>
                        <Badge variant={exam.examType === "FINAL" ? "warning" : "neutral"} size="sm">
                          {exam.examType === "FINAL" ? "FINAL EXAM" : "MOCK EXAM"}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                        {new Date(exam.startAt).toLocaleDateString("en-GB", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}{" "}
                        •{" "}
                        {new Date(exam.startAt).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        –{" "}
                        {new Date(exam.endAt).toLocaleTimeString("en-GB", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeletingExamId(exam.examId)}
                      className="text-rose-500 hover:text-rose-700 text-xs font-medium cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: Academic Settings (Teammate features preserved) */}
        {currentTab === "academic" && (
          <div className="space-y-4">
            <div className="p-3.5 bg-brand-50/50 dark:bg-brand-950/30 border border-brand-200/80 dark:border-brand-800/60 rounded-xl text-xs text-brand-950 dark:text-brand-200">
              <span className="font-bold">Teammate Modules Integration:</span> Pass mark qualifications and cohort telemetry for this course are managed under the following dedicated interfaces.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <Link
                href={`/admin/courses/${course.courseId}`}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-brand-50/40 dark:hover:bg-brand-950/20 transition-all flex items-start gap-3 group bg-white dark:bg-slate-800 shadow-xs"
              >
                <div className="p-2.5 rounded-lg bg-brand-100 dark:bg-brand-900/40 text-brand-700 dark:text-brand-400 group-hover:bg-brand-600 group-hover:text-white transition-colors shrink-0">
                  <SettingsIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">
                    Cutoff Settings
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">
                    Configure qualification passing thresholds and grade boundaries for exams.
                  </div>
                </div>
              </Link>

              <Link
                href={`/admin/courses/${course.courseId}/analytics`}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-brand-50/40 dark:hover:bg-brand-950/20 transition-all flex items-start gap-3 group bg-white dark:bg-slate-800 shadow-xs"
              >
                <div className="p-2.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 group-hover:bg-brand-600 group-hover:text-white transition-colors shrink-0">
                  <BarChartIcon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">
                    Cohort Analytics
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">
                    Inspect module performance, completion rates, and historical learner benchmarks.
                  </div>
                </div>
              </Link>
            </div>
          </div>
        )}

        {/* TAB 6: Modules */}
        {currentTab === "modules" && (
          <CourseModuleManager courseId={course.courseId} />
        )}
      </div>

      {/* Schedule Generator Modal */}
      <Modal
        isOpen={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Generate Batch Live Sessions"
        subtitle={`Generate weekly calendar schedule for ${selectedBatch?.batchName}.`}
        maxWidth="lg"
      >
        <form onSubmit={handleGenerateScheduleSubmit} className="flex flex-col gap-4">
          <CourseScheduleBuilder
            values={scheduleValues}
            onChange={(u) => setScheduleValues((p) => ({ ...p, ...u }))}
          />
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setScheduleModalOpen(false)}
              disabled={isGeneratingSchedule}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isGeneratingSchedule}>
              Commit Schedule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Schedule Exam Modal */}
      <Modal
        isOpen={addExamModalOpen}
        onClose={() => setAddExamModalOpen(false)}
        title="Schedule Mock / Final Exam"
        subtitle={`Add an examination event for ${selectedBatch?.batchName}.`}
        maxWidth="md"
      >
        <form onSubmit={handleAddExamSubmit} className="flex flex-col gap-4">
          <Input
            label="Exam Title"
            required
            placeholder="e.g. Mock Exam 1"
            value={examTitle}
            onChange={(e) => setExamTitle(e.target.value)}
          />

          <Select
            label="Exam Type"
            value={examType}
            onChange={(e) => setExamType(e.target.value as "MOCK" | "FINAL")}
          >
            <option value="MOCK">Mock Exam — Formative Evaluation</option>
            <option value="FINAL">Final Exam — Board Qualification</option>
          </Select>

          <Input
            label="Exam Date"
            type="date"
            required
            value={examDate}
            onChange={(e) => setExamDate(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Start Time"
              type="time"
              required
              value={examStart}
              onChange={(e) => setExamStart(e.target.value)}
            />
            <Input
              label="End Time"
              type="time"
              required
              value={examEnd}
              onChange={(e) => setExamEnd(e.target.value)}
            />
          </div>

          <div className="text-xs text-slate-500 flex items-center justify-between px-1">
            <span>Derived Duration:</span>
            <span className="font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded text-[11px]">
              {(() => {
                const [sh, sm] = examStart.split(":").map(Number);
                const [eh, em] = examEnd.split(":").map(Number);
                const mins = (eh * 60 + em) - (sh * 60 + sm);
                return mins > 0 ? `${mins} minutes (${Math.floor(mins / 60)}h ${mins % 60}m)` : "Invalid duration";
              })()}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Total Marks"
              type="number"
              min={1}
              required
              value={examTotalMarks}
              onChange={(e) => setExamTotalMarks(Number(e.target.value))}
            />
            <Input
              label="Pass Marks"
              type="number"
              min={0}
              max={examTotalMarks}
              required
              value={examPassMarks}
              onChange={(e) => setExamPassMarks(Number(e.target.value))}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setAddExamModalOpen(false)}
              disabled={isAddingExam}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isAddingExam}>
              Schedule Exam
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Exam Confirmation Modal */}
      <ConfirmationModal
        isOpen={deletingExamId !== null}
        onClose={() => setDeletingExamId(null)}
        onConfirm={async () => {
          if (deletingExamId) {
            setIsDeletingExam(true);
            try {
              await handleDeleteExam(deletingExamId);
              setDeletingExamId(null);
            } finally {
              setIsDeletingExam(false);
            }
          }
        }}
        title="Delete Exam?"
        message="Are you sure you want to delete this exam? This action cannot be undone."
        confirmText="Yes, Delete Exam"
        variant="danger"
        isLoading={isDeletingExam}
      />
    </Drawer>
  );
}
