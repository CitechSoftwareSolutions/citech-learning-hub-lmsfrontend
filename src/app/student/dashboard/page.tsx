"use client";

import { ExploreOffers } from "@/components/student/ExploreOffers";
import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  GraduationCap,
  Calendar,
  Clock,
  CheckCircle2,
  AlertCircle,
  Clock3,
  CreditCard,
  Bell,
  Check,
  ChevronRight,
  ArrowRight,
  TrendingUp,
  FileText,
  Layers,
  Award,
  UserCheck,
  RefreshCw,
  MapPin,
} from "lucide-react";
import {
  fetchStudentDashboardApi,
  StudentDashboardResponse,
} from "@/lib/student-dashboard-api";
import { useAuth } from "@/context/AuthContext";
import { stripCourseMetadata, getCourseCoverUrl } from "@/utils/course";
import { CourseCoverImage } from "@/components/courses/CourseCoverImage";
import { useSystemDateFormat } from "@/lib/date-utils";
import { LearningLoader } from "@/components/common/LearningLoader";

export default function StudentDashboardPage() {
  const router = useRouter();
  const { user } = useAuth();

  const [data, setData] = useState<StudentDashboardResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Upcoming section active tab: 'all' | 'assignments' | 'exams'
  const [upcomingTab, setUpcomingTab] = useState<"all" | "assignments" | "exams">("all");

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchStudentDashboardApi();
      setData(res);
    } catch (err: any) {
      console.error("Dashboard load error:", err);
      setError(err.message || "Failed to load dashboard data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const { formatDate, formatDateTime } = useSystemDateFormat();

  const formatCurrency = (amount: number) => {
    return `Rs. ${amount.toLocaleString()}`;
  };

  if (loading) {
    return (
      <div className="flex-1 min-h-[70vh] flex items-center justify-center p-6">
        <LearningLoader
          size={64}
          speed={2.2}
          text="Loading Student Dashboard..."
        />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 min-h-screen bg-[#f8f9fa] dark:bg-slate-950 flex items-center justify-center p-6 transition-colors">
        <div className="bg-white dark:bg-slate-900 max-w-md w-full p-8 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-center">
          <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 mx-auto flex items-center justify-center mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-1">Dashboard Unavailable</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">{error || "Unable to retrieve dashboard information."}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1d4ed8] hover:bg-[#1e40af] text-white font-medium text-sm rounded-xl transition-colors shadow-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Retry</span>
          </button>
        </div>
      </div>
    );
  }

  const {
    studentProfile,
    summaryMetrics,
    continueLearning,
    courses,
    upcomingAssignments,
    upcomingExams,
    paymentSummary,
    attendance,
    recentResults,
    notifications,
    unreadNotificationCount,
  } = data;

  const combinedUpcomingCount = upcomingAssignments.length + upcomingExams.length;

  return (
    <div className="space-y-6">
      {/* Page Title & Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Dashboard
            </h1>
            {studentProfile.studentCode && (
              <span className="text-[10px] px-1.5 py-0.2 bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-400 font-semibold rounded uppercase tracking-wider border border-brand-200 dark:border-brand-800">
                {studentProfile.studentCode}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Welcome back, <span className="font-semibold text-slate-700 dark:text-slate-300">{studentProfile.fullName}</span>
          </p>
        </div>
      </div>

      {/* Top Summary Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: My Courses */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col justify-between transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                My Courses
              </span>
              <div className="p-2 bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 rounded-xl">
                <BookOpen className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-sans">
                {summaryMetrics.enrolledCoursesCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {summaryMetrics.enrolledCoursesCount === 1 ? "Active enrollment" : "Active enrollments"}
              </p>
            </div>
          </div>

          {/* Card 2: Learning Progress */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col justify-between transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Learning Progress
              </span>
              <div className="p-2 bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 rounded-xl">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline justify-between">
                <p className="text-2xl font-bold text-slate-900 dark:text-white font-sans">
                  {summaryMetrics.overallProgressPct}%
                </p>
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">Completed</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden">
                <div
                  className="bg-[#1d4ed8] dark:bg-brand-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${summaryMetrics.overallProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Card 3: Upcoming Deadlines */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col justify-between transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Upcoming
              </span>
              <div className="p-2 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-xl">
                <Calendar className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-bold text-slate-900 dark:text-white font-sans">
                {summaryMetrics.upcomingTasksCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {summaryMetrics.upcomingTasksCount === 0
                  ? "No pending tasks"
                  : `${summaryMetrics.upcomingTasksCount} scheduled task(s)`}
              </p>
            </div>
          </div>

          {/* Card 4: Payment Status */}
          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col justify-between transition-colors">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Payment Status
              </span>
              <div className="p-2 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl">
                <CreditCard className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3">
              <div className="flex items-center gap-2">
                {studentProfile.registrationSource === "SELF_REGISTERED" ? (
                  <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 border border-brand-200 dark:border-brand-800">
                    Paid / Active
                  </span>
                ) : (
                  <>
                    {summaryMetrics.paymentStatus === "PAID" && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 border border-brand-200 dark:border-brand-800">
                        Paid
                      </span>
                    )}
                    {summaryMetrics.paymentStatus === "DUE_SOON" && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        Due Soon
                      </span>
                    )}
                    {summaryMetrics.paymentStatus === "OVERDUE" && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                        Overdue
                      </span>
                    )}
                    {(summaryMetrics.paymentStatus === "PENDING" || summaryMetrics.paymentStatus === "NONE") && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                        Active
                      </span>
                    )}
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 truncate">
                {studentProfile.registrationSource === "SELF_REGISTERED"
                  ? "Full Access Granted"
                  : summaryMetrics.nextPaymentAmount > 0
                  ? `Next: ${formatCurrency(summaryMetrics.nextPaymentAmount)}`
                  : "All settled"}
              </p>
            </div>
          </div>
        </section>

        {/* Continue Learning Banner */}
        {continueLearning && (
          <section className="bg-gradient-to-r from-[#1d4ed8] to-[#084c37] dark:from-[#004d34] dark:to-[#04281c] rounded-3xl p-6 sm:p-7 text-white shadow-md relative overflow-hidden">
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-[11px] font-semibold backdrop-blur-xs">
                  <BookOpen className="w-3.5 h-3.5 text-brand-300" />
                  <span>Continue Learning</span>
                </div>
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white leading-tight">
                  {continueLearning.materialTitle}
                </h2>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-100 dark:text-brand-200">
                  <span>
                    <strong className="text-white">Course:</strong> {continueLearning.courseName}
                  </span>
                  <span>•</span>
                  <span>
                    <strong className="text-white">Module:</strong> {continueLearning.moduleName}
                  </span>
                  {continueLearning.durationSecs > 0 && (
                    <>
                      <span>•</span>
                      <span>
                        {Math.round(continueLearning.durationSecs / 60)} mins
                      </span>
                    </>
                  )}
                </div>
              </div>

              <Link
                href={`/student/learn/${continueLearning.materialId}`}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-[#1d4ed8] hover:bg-brand-50 rounded-xl font-bold text-xs sm:text-sm transition-all shadow-sm shrink-0 active:scale-98 cursor-pointer"
              >
                <span>Resume Lesson</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        )}

        {/* Main Grid: 2 Columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column (Span 2): Courses & Upcoming */}
          <div className="lg:col-span-2 space-y-6">
            {/* My Courses Section */}
            <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-5 transition-colors">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">My Enrolled Courses</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Your active curriculum and postgraduate modules
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {courses.length} {courses.length === 1 ? "Course" : "Courses"}
                </span>
              </div>

              {courses.length === 0 ? (
                <div className="p-8 text-center rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800">
                  <BookOpen className="w-8 h-8 text-slate-400 dark:text-slate-500 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">No courses yet</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                    You are not enrolled in a course yet. See what is open for registration.
                  </p>
                  <Link
                    href="/student/explore"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    Browse courses &amp; workshops
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4">
                  {courses.map((course) => {
                    const coverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);
                    return (
                    <div
                      key={course.enrollmentId}
                      className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-brand-200 dark:hover:border-brand-800 transition-all bg-[#fafdfb] dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 flex flex-col justify-between gap-4"
                    >
                      {coverUrl && (
                        <CourseCoverImage
                          src={coverUrl}
                          alt={`${course.courseName} cover`}
                          className="w-full aspect-[16/6] rounded-xl border border-slate-200 dark:border-slate-700"
                        />
                      )}
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 border border-brand-100 dark:border-brand-800">
                              {course.batchName}
                            </span>
                            {course.durationWeeks > 0 && (
                              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                                {course.durationWeeks} Weeks Duration
                              </span>
                            )}
                          </div>
                          <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                            {course.courseName}
                          </h3>
                          {stripCourseMetadata(course.description) && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                              {stripCourseMetadata(course.description)}
                            </p>
                          )}
                          {course.physicalVenue && (
                            <p className="flex items-start gap-1.5 text-xs text-slate-600 dark:text-slate-300 m-0 pt-0.5">
                              <MapPin className="w-3.5 h-3.5 text-[#1d4ed8] dark:text-brand-400 shrink-0 mt-0.5" />
                              <span className="whitespace-pre-line">
                                <strong className="font-semibold">Venue:</strong> {course.physicalVenue}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="shrink-0 text-right sm:text-right">
                          <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                            {course.progressPct}%
                          </span>
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 block">Course Progress</span>
                        </div>
                      </div>

                      {/* Course Progress Bar */}
                      <div>
                        <div className="w-full bg-slate-200/80 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                          <div
                            className="bg-[#1d4ed8] dark:bg-brand-500 h-full rounded-full transition-all duration-500"
                            style={{ width: `${course.progressPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Footer Actions & Next Lesson */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {course.nextMaterial ? (
                            <span>
                              <strong className="text-slate-700 dark:text-slate-300">Next:</strong>{" "}
                              {course.nextMaterial.title}
                            </span>
                          ) : (
                            <span className="text-slate-400 dark:text-slate-500">All materials up to date</span>
                          )}
                        </div>

                        <Link
                          href={
                            course.nextMaterial
                              ? `/student/learn/${course.nextMaterial.materialId}`
                              : `/student/learn`
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[#1d4ed8] hover:bg-[#1e40af] text-white rounded-xl text-xs font-semibold transition-colors shrink-0 cursor-pointer"
                        >
                          <span>Continue Learning</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Upcoming / What's Next Section */}
            <section className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">Upcoming & Deadlines</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Keep track of nearest assignment deadlines and scheduled exams
                  </p>
                </div>

                {/* Filter Tabs */}
                <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-semibold self-start sm:self-auto border border-slate-200/60 dark:border-slate-700/60">
                  <button
                    type="button"
                    onClick={() => setUpcomingTab("all")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      upcomingTab === "all" ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs" : "hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    All ({combinedUpcomingCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpcomingTab("assignments")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      upcomingTab === "assignments"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                        : "hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Assignments ({upcomingAssignments.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setUpcomingTab("exams")}
                    className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                      upcomingTab === "exams"
                        ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-2xs"
                        : "hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    Exams ({upcomingExams.length})
                  </button>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3 pt-2">
                {/* Empty State */}
                {((upcomingTab === "all" && combinedUpcomingCount === 0) ||
                  (upcomingTab === "assignments" && upcomingAssignments.length === 0) ||
                  (upcomingTab === "exams" && upcomingExams.length === 0)) && (
                  <div className="p-8 text-center rounded-xl bg-slate-50/60 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-800">
                    <CheckCircle2 className="w-8 h-8 text-brand-500 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">You&apos;re all caught up!</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      No upcoming assignments or exams scheduled at this time.
                    </p>
                  </div>
                )}

                {/* Assignments Items */}
                {(upcomingTab === "all" || upcomingTab === "assignments") &&
                  upcomingAssignments.map((assignment) => (
                    <div
                      key={assignment.assignmentId}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-850 dark:bg-slate-800/70"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 shrink-0 mt-0.5">
                          <FileText className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/80 px-2 py-0.5 rounded border border-indigo-100 dark:border-indigo-900">
                              Assignment
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                              {assignment.courseName}
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                            {assignment.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Clock3 className="w-3.5 h-3.5 text-slate-400" />
                            <span>Due: {formatDateTime(assignment.deadlineAt)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        {assignment.isSubmitted ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 border border-brand-200 dark:border-brand-800 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Submitted</span>
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            Pending
                          </span>
                        )}
                      </div>
                    </div>
                  ))}

                {/* Exams Items */}
                {(upcomingTab === "all" || upcomingTab === "exams") &&
                  upcomingExams.map((exam) => (
                    <div
                      key={exam.examId}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-850 dark:bg-slate-800/70"
                    >
                      <div className="flex items-start gap-3">
                        <div className="p-2.5 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 shrink-0 mt-0.5">
                          <Award className="w-4 h-4" />
                        </div>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider bg-purple-50 dark:bg-purple-950/80 px-2 py-0.5 rounded border border-purple-100 dark:border-purple-900">
                              {exam.examType || "Exam"}
                            </span>
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                              {exam.courseName}
                            </span>
                          </div>
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">{exam.title}</h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            <span>Scheduled: {formatDateTime(exam.startAt)}</span>
                            {exam.durationMins > 0 && <span>• {exam.durationMins} mins</span>}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        {exam.attemptStatus === "SUBMITTED" || exam.attemptStatus === "GRADED" ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 border border-brand-200 dark:border-brand-800 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Completed</span>
                          </span>
                        ) : exam.isEligible ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 border border-brand-200 dark:border-brand-800">
                            Eligible
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900">
                            Eligibility Pending
                          </span>
                        )}
                        <Link
                          href="/student/practice-questions"
                          className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white transition-colors"
                          title="View Exam"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          </div>

          {/* Right Column (Span 1): Payments, Attendance, Recent Results */}
          <div className="space-y-6">
            {/* Payment Overview Card (Shown only for Admin-registered students with installment plans) */}
            {studentProfile.registrationSource !== "SELF_REGISTERED" && (
              <section className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 rounded-lg">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Payment Overview</h3>
                  </div>
                  <Link
                    href="/student/payments"
                    className="text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 hover:underline"
                  >
                    View Details
                  </Link>
                </div>

                <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-2.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Total Course Fee</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {formatCurrency(paymentSummary.totalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Total Paid</span>
                    <span className="font-semibold text-brand-700 dark:text-brand-400">
                      {formatCurrency(paymentSummary.paidAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs pt-2 border-t border-slate-200/80 dark:border-slate-700">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Remaining Balance</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatCurrency(paymentSummary.remainingAmount)}
                    </span>
                  </div>
                </div>

                {paymentSummary.nextInstallment ? (
                  <div className="p-3.5 rounded-xl border border-amber-200/70 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/30 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-amber-900 dark:text-amber-300">
                        Next Installment #{paymentSummary.nextInstallment.installmentNo}
                      </span>
                      <span className="font-bold text-amber-900 dark:text-amber-300">
                        {formatCurrency(paymentSummary.nextInstallment.amountDue)}
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-700 dark:text-amber-400">
                      Due: {formatDate(paymentSummary.nextInstallment.dueDate)}
                    </p>
                  </div>
                ) : (
                  <div className="text-center py-2 text-xs text-brand-700 dark:text-brand-400 font-semibold bg-brand-50/60 dark:bg-brand-950/40 rounded-xl border border-brand-100 dark:border-brand-900">
                    ✓ No outstanding payments due
                  </div>
                )}
              </section>
            )}

            {/* Attendance Overview Card */}
            <section className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-brand-50 dark:bg-brand-950/60 text-[#1d4ed8] dark:text-brand-400 rounded-lg">
                    <UserCheck className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Attendance</h3>
                </div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {attendance.attendanceRate}% Rate
                </span>
              </div>

              <div className="space-y-2">
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#1d4ed8] dark:bg-brand-500 h-full rounded-full transition-all"
                    style={{ width: `${attendance.attendanceRate}%` }}
                  />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  <span>Attended {attendance.attendedSessions} sessions</span>
                  <span>Total {attendance.totalSessions} sessions</span>
                </div>
              </div>
            </section>

            {/* Recent Results Section */}
            <section className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4 transition-colors">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 rounded-lg">
                    <Award className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Results</h3>
                </div>
                <Link
                  href="/student/analytics"
                  className="text-xs font-semibold text-[#1d4ed8] dark:text-brand-400 hover:underline"
                >
                  View All
                </Link>
              </div>

              {recentResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400 dark:text-slate-500 bg-slate-50/60 dark:bg-slate-800/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                  No completed exam records yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentResults.map((res) => (
                    <div key={res.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{res.title}</p>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{res.courseName}</p>
                      </div>

                      <div className="text-right shrink-0">
                        {res.score !== null && res.score !== undefined ? (
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {res.score} {res.totalMarks ? `/ ${res.totalMarks}` : "%"}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500 font-medium">Graded</span>
                        )}
                        <span
                          className={`block text-[10px] font-semibold ${
                            res.isPassed ? "text-brand-600 dark:text-brand-400" : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {res.isPassed ? "Passed" : "Completed"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

      {/* What else is on offer: courses to register for and upcoming workshops */}
      <ExploreOffers compact />
    </div>
  );
}
