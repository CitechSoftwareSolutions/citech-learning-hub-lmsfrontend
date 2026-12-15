"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchStudentById,
  updateStudentEnrollmentAccess,
  deleteStudent,
  StudentRecord,
  EnrollmentDetail,
} from "@/lib/student-api";
import {
  getFinalMockStatusApi,
  resetFinalMockAccessApi,
  FinalMockStatus,
} from "@/lib/mockExams/api";
import { useSystemDateFormat } from "@/lib/date-utils";
import { stripCourseMetadata } from "@/utils/course";
import { LearningLoader } from "@/components/common/LearningLoader";
import { RecordPaymentModal } from "@/components/payments/RecordPaymentModal";
import {
  User,
  ArrowLeft,
  Edit2,
  Trash2,
  BookOpen,
  Layers,
  Calendar,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Clock,
  GraduationCap,
  RotateCcw,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  FileText,
  Lock,
  Unlock,
  ExternalLink,
  ChevronRight,
  Receipt,
  UserCheck,
  RefreshCw,
  Award,
  Globe,
  Shield,
} from "lucide-react";

import { formatCurrency } from "@/utils/currency";

export default function AdminViewStudentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const studentId = Number(resolvedParams.id);
  const router = useRouter();

  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Examination / Mock status
  const [mockStatus, setMockStatus] = useState<FinalMockStatus | null>(null);
  const [mockLoading, setMockLoading] = useState(false);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  // LMS Access toggle loading state per enrollment
  const [togglingAccessId, setTogglingAccessId] = useState<number | null>(null);

  // Delete modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  // The enrollment whose payment is being recorded
  const [recordFor, setRecordFor] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast notification
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const loadStudentData = async () => {
    if (!studentId || isNaN(studentId)) {
      setError("Invalid candidate student ID");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const data = await fetchStudentById(studentId);
      setStudent(data);

      // If student has an enrolled course, load real-time final mock assessment status
      const primaryCourseId = data.enrollments?.[0]?.batch?.courseId || 1;
      loadMockStatus(studentId, primaryCourseId);
    } catch (err: any) {
      console.error("Failed to load student details:", err);
      setError(err.message || "Failed to retrieve student profile from database");
    } finally {
      setLoading(false);
    }
  };

  const loadMockStatus = async (sId: number, cId: number) => {
    try {
      setMockLoading(true);
      const mStatus = await getFinalMockStatusApi(sId, cId);
      setMockStatus(mStatus);
    } catch (err) {
      console.warn("Could not fetch final mock status:", err);
    } finally {
      setMockLoading(false);
    }
  };

  useEffect(() => {
    loadStudentData();
  }, [studentId]);

  // Handle Toggle Access Status
  const handleToggleAccess = async (enrollment: EnrollmentDetail) => {
    if (!student) return;
    const newAccess = enrollment.accessStatus === "OPEN" ? "CLOSED" : "OPEN";
    const newStatus = newAccess === "OPEN" ? "ACTIVE" : "SUSPENDED";

    try {
      setTogglingAccessId(enrollment.enrollmentId);
      await updateStudentEnrollmentAccess(student.studentId, enrollment.batchId, {
        accessStatus: newAccess,
        status: newStatus,
      });

      showToast(
        "success",
        `LMS portal access for "${enrollment.batch?.batchName || "Batch"}" updated to ${newAccess}`
      );
      // Reload student data from DB
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to update LMS access permissions");
    } finally {
      setTogglingAccessId(null);
    }
  };

  // Handle Mock Attempts Reset
  const handleConfirmResetAttempts = async () => {
    if (!student) return;
    const courseId = student.enrollments?.[0]?.batch?.courseId || 1;
    setResetting(true);

    try {
      const updated = await resetFinalMockAccessApi(student.studentId, courseId);
      setMockStatus(updated);
      setResetModalOpen(false);
      showToast(
        "success",
        "Assessment attempt quota reset successfully (3 fresh attempts available)."
      );
    } catch (err: any) {
      showToast("error", err.message || "Failed to reset final mock attempts");
    } finally {
      setResetting(false);
    }
  };

  // Handle Delete Student
  const handleDeleteStudent = async () => {
    if (!student) return;
    setDeleting(true);

    try {
      await deleteStudent(student.studentId);
      showToast("success", "Student account removed successfully");
      setTimeout(() => {
        router.push("/admin/students");
      }, 900);
    } catch (err: any) {
      showToast("error", err.message || "Failed to delete student record");
      setDeleting(false);
    }
  };

  const { formatDate } = useSystemDateFormat();

  if (loading) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto font-sans text-slate-800 dark:text-slate-100 pb-16">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-20 text-center shadow-2xs flex items-center justify-center">
          <LearningLoader
            size={60}
            speed={2.2}
            text="Loading Candidate Profile..."
          />
        </div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-6 max-w-7xl mx-auto font-sans text-slate-800 pb-16">
        <div className="bg-white rounded-2xl border border-rose-200 p-12 text-center shadow-xs space-y-4">
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto border border-rose-100">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">Student Record Not Found</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{error || "The requested student could not be located in the database."}</p>
          </div>
          <div className="pt-3 flex justify-center gap-3">
            <Link
              href="/admin/students"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all"
            >
              Back to Students
            </Link>
            <button
              type="button"
              onClick={loadStudentData}
              className="px-4 py-2 bg-primary hover:opacity-90 text-on-primary font-semibold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Calculate real-time financial totals from enrollments, payment plans, installments, and payments
  const allEnrollments = student.enrollments || [];
  const allPayments = allEnrollments.flatMap((e) => e.payments || []);
  const allInstallments = allEnrollments.flatMap((e) => e.paymentInstallments || []);

  const totalCourseFee = allEnrollments.reduce((acc, curr) => {
    // 1. Check if enrollment has custom plan totalAmount
    const planTotal = curr.paymentInstallments?.[0]?.plan?.totalAmount;
    if (planTotal !== undefined && planTotal !== null) {
      const pt = Number(planTotal);
      if (!isNaN(pt) && pt >= 0) return acc + pt;
    }
    // 2. Or sum of installment amountDue
    if (curr.paymentInstallments && curr.paymentInstallments.length > 0) {
      const sumInst = curr.paymentInstallments.reduce((sum, inst) => sum + (Number(inst.amountDue) || 0), 0);
      if (sumInst > 0) return acc + sumInst;
    }
    // 3. Fallback to the student's own price (offer price when it applies), else the course price
    const p = Number(curr.priceDue ?? curr.batch?.course?.price ?? 0);
    return acc + (isNaN(p) ? 0 : p);
  }, 0);

  const primaryCurrency = allEnrollments[0]?.batch?.course?.currencyCode || "LKR";

  // Payments in DB use status "SUCCESS" or "COMPLETED"
  const successfulPayments = allPayments.filter(
    (p) => p.status === "SUCCESS" || (p.status as string) === "COMPLETED"
  );

  const paymentRecordsPaidSum = successfulPayments.reduce((acc, curr) => {
    const a = Number(curr.amount || 0);
    return acc + (isNaN(a) ? 0 : a);
  }, 0);

  // Also account for paid installments without separate payment rows
  const standalonePaidInstallmentsSum = allInstallments
    .filter((inst) => inst.status === "PAID" && !inst.paymentId)
    .reduce((sum, inst) => sum + (Number(inst.amountDue) || 0), 0);

  const totalPaid = paymentRecordsPaidSum + standalonePaidInstallmentsSum;
  const outstandingBalance = Math.max(totalCourseFee - totalPaid, 0);

  const userInitials = student.user?.fullName
    ? student.user.fullName
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "ST";

  return (
    <div className="space-y-6 max-w-7xl mx-auto font-sans text-slate-800 dark:text-slate-100 pb-16">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl border shadow-lg flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 duration-200 ${
            toast.type === "success"
              ? "bg-primary/10 border-primary/20 text-primary"
              : "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Navigation Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-medium">
        <Link
          href="/admin/students"
          className="hover:text-primary transition-colors flex items-center gap-1 font-semibold"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Students Directory
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600" />
        <span className="text-slate-800 dark:text-slate-200 font-semibold">{student.user?.fullName || "Candidate Details"}</span>
      </div>

      {/* Hero Profile Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            {/* Student Profile Icon / Avatar */}
            <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-xl overflow-hidden bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-sm sm:text-base shadow-2xs shrink-0">
              {student.user?.profileImage ? (
                <img
                  src={student.user.profileImage}
                  alt={student.user.fullName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{userInitials}</span>
              )}
            </div>

            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  {student.user?.fullName || "Candidate"}
                </h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  {student.studentCode}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                    student.user?.status === "ACTIVE"
                      ? "bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-brand-800/60"
                      : "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/60"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      student.user?.status === "ACTIVE" ? "bg-brand-500 animate-pulse" : "bg-rose-500"
                    }`}
                  />
                  LMS Access: {student.user?.status === "ACTIVE" ? "OPEN" : "CLOSED"}
                </span>

                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    student.registrationSource === "ADMIN_MANUAL"
                      ? "bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800/60"
                      : "bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 border-brand-200 dark:border-brand-800/60"
                  }`}
                >
                  {student.registrationSource === "ADMIN_MANUAL" ? "By Admin" : "Self Registered"}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 font-medium pt-0.5">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                  {student.user?.email}
                </span>
                {student.user?.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                    {student.user.phone}
                  </span>
                )}
                <span className="flex items-center gap-1 text-slate-400 dark:text-slate-500">
                  <Calendar className="w-3.5 h-3.5" />
                  Registered {formatDate(student.user?.createdAt)}
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <Link
              href={`/admin/students/${student.studentId}/edit`}
              className="px-3 py-1.5 bg-primary hover:opacity-90 text-on-primary text-xs font-semibold rounded-lg shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5" /> Edit Profile
            </Link>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-800 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete
            </button>
          </div>
        </div>
      </div>

      {/* 4-Column Compact Metric KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Metric 1: Batches */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
              Enrolled Batches
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {allEnrollments.length}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
              {allEnrollments.filter((e) => e.accessStatus === "OPEN").length} with LMS Access
            </p>
          </div>
        </div>

        {/* Metric 2: Total Fee */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
              Total Course Fee
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              {formatCurrency(totalCourseFee, primaryCurrency)}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
              Standard curriculum cost
            </p>
          </div>
        </div>

        {/* Metric 3: Amount Paid */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
              Amount Paid
            </span>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <p className="text-base sm:text-lg font-bold text-primary">
              {formatCurrency(totalPaid, primaryCurrency)}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
              {successfulPayments.length === 0 && totalPaid === 0
                ? "No payments recorded yet"
                : `${successfulPayments.length} verified ${successfulPayments.length === 1 ? "payment" : "payments"}`}
            </p>
          </div>
        </div>

        {/* Metric 4: Outstanding Balance */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] sm:text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider truncate">
              Outstanding Due
            </span>
            <div
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center shrink-0 ${
                outstandingBalance > 0
                  ? "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
              }`}
            >
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2">
            <p
              className={`text-base sm:text-lg font-bold ${
                outstandingBalance > 0 ? "text-amber-600 dark:text-amber-400" : "text-slate-900 dark:text-white"
              }`}
            >
              {formatCurrency(outstandingBalance, primaryCurrency)}
            </p>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate">
              {outstandingBalance === 0 ? "Account fully settled" : "Pending installment balance"}
            </p>
          </div>
        </div>
      </div>

      {/* Grid Layout: Section 1 (Personal Info) & Section 2 (Courses) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Personal & Account Profile */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs transition-colors">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                  <User className="w-3.5 h-3.5" />
                </div>
                <h2 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                  Personal Profile
                </h2>
              </div>
              <Link
                href={`/admin/students/${student.studentId}/edit`}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Edit
              </Link>
            </div>

            <div className="p-5 space-y-3.5 text-xs">
              <div>
                <span className="text-slate-400 dark:text-slate-500 font-semibold block text-[11px]">Full Name</span>
                <span className="font-semibold text-slate-900 dark:text-white">{student.user?.fullName || "—"}</span>
              </div>

              <div>
                <span className="text-slate-400 dark:text-slate-500 font-semibold block text-[11px]">Student ID</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700">
                  {student.studentCode}
                </span>
              </div>

              <div>
                <span className="text-slate-400 dark:text-slate-500 font-semibold block text-[11px]">Email Address</span>
                <span className="font-semibold text-slate-900 dark:text-white break-all">{student.user?.email || "—"}</span>
              </div>

              <div>
                <span className="text-slate-400 dark:text-slate-500 font-semibold block text-[11px]">Contact Phone</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {student.user?.phone || <span className="text-slate-400 dark:text-slate-500 italic">Not provided</span>}
                </span>
              </div>

              <div>
                <span className="text-slate-400 dark:text-slate-500 font-semibold block text-[11px]">Date of Birth</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {student.dob ? formatDate(student.dob) : <span className="text-slate-400 dark:text-slate-500 italic">Not specified</span>}
                </span>
              </div>

              <div>
                <span className="text-slate-400 dark:text-slate-500 font-semibold block text-[11px]">Residential Address / Country</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {student.address || <span className="text-slate-400 dark:text-slate-500 italic">Not provided</span>}
                </span>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 dark:text-slate-500 font-semibold text-[11px]">System Role</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-semibold text-slate-700 dark:text-slate-300 text-[11px]">
                    {student.user?.role || "STUDENT"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 dark:text-slate-500 font-semibold text-[11px]">Account Status</span>
                  <span
                    className={`font-semibold text-[11px] ${
                      student.user?.status === "ACTIVE"
                        ? "text-brand-700 dark:text-brand-400"
                        : student.user?.status === "PENDING"
                        ? "text-amber-600 dark:text-amber-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {student.user?.status || "INACTIVE"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 dark:text-slate-500 font-semibold text-[11px]">Registered Date</span>
                  <span className="font-medium text-slate-600 dark:text-slate-400 text-[11px]">
                    {formatDate(student.user?.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Course & Batch Enrollments */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs transition-colors">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 rounded-t-2xl flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Course & Batch Enrollments
                  </h2>
                </div>
              </div>

              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-xs border border-slate-200 dark:border-slate-700">
                {allEnrollments.length} {allEnrollments.length === 1 ? "Program" : "Programs"}
              </span>
            </div>

            <div className="p-6 space-y-3">
              {allEnrollments.length === 0 ? (
                <div className="p-8 text-center text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2.5">
                  <Layers className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="text-xs font-medium">No active course enrollments registered for this student.</p>
                  <Link
                    href={`/admin/students/${student.studentId}/edit`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded-xl shadow-2xs hover:opacity-90"
                  >
                    Assign Batch
                  </Link>
                </div>
              ) : (
                allEnrollments.map((enrollment) => {
                  const batch = enrollment.batch;
                  const course = batch?.course;
                  const isAccessOpen = enrollment.accessStatus === "OPEN";

                  return (
                    <div
                      key={enrollment.enrollmentId}
                      className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 hover:border-primary/40 transition-all bg-slate-50/50 dark:bg-slate-800/40 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-slate-900 dark:text-white text-sm">
                              {course?.courseName || "Training Course"}
                            </h3>
                            <span className="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-mono text-[11px] font-semibold">
                              {batch?.batchName || `Batch #${enrollment.batchId}`}
                            </span>
                          </div>
                          {stripCourseMetadata(course?.description) && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                              {stripCourseMetadata(course?.description)}
                            </p>
                          )}
                        </div>

                        {/* LMS Access Status (Read-Only Indicator) */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setRecordFor(enrollment.enrollmentId)}
                            className="px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-primary hover:text-primary cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            Record payment
                          </button>
                          <div
                            className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 border select-none ${
                              isAccessOpen
                                ? "bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-brand-800"
                                : "bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800"
                            }`}
                          >
                            {isAccessOpen ? (
                              <Unlock className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
                            ) : (
                              <Lock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                            )}
                            <span>{isAccessOpen ? "LMS Access: OPEN" : "LMS Access: CLOSED"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Course & Batch Details Grid */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2.5 border-t border-slate-200/60 dark:border-slate-800">
                        <div>
                          <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Duration</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {course?.durationWeeks ? `${course.durationWeeks} Weeks` : "Standard"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Start Date</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {batch?.startDate ? formatDate(batch.startDate) : "Ongoing"}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Tuition Fee</span>
                          <span className="font-semibold text-primary">
                            {formatCurrency(enrollment.priceDue ?? course?.price, course?.currencyCode || primaryCurrency)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Enrolled Date</span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {formatDate(enrollment.enrolledAt)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Financial Structure & Payment Installments */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs transition-colors">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Payment Schedule & Transaction History
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Total Paid:</span>
            <span className="text-xs font-bold text-primary">
              {formatCurrency(totalPaid, primaryCurrency)}
            </span>
            <span className="text-slate-300 dark:text-slate-600">/</span>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              {formatCurrency(totalCourseFee, primaryCurrency)}
            </span>
          </div>
        </div>

        <div className="p-6 space-y-5">
          {/* Installment Milestones (if any) */}
          {allInstallments.length > 0 ? (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-primary" /> Milestone Installment Schedule
              </h3>

              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3">Installment #</th>
                      <th className="p-3">Plan Reference</th>
                      <th className="p-3">Due Date</th>
                      <th className="p-3">Amount Due</th>
                      <th className="p-3">Payment Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium text-slate-700 dark:text-slate-300">
                    {allInstallments.map((inst) => (
                      <tr key={inst.installmentId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-semibold text-slate-900 dark:text-white">
                          Milestone {inst.installmentNo}
                        </td>
                        <td className="p-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px] border border-slate-200 dark:border-slate-700">
                            {inst.plan?.planName || "Custom Plan"}
                          </span>
                        </td>
                        <td className="p-3 font-medium text-slate-600 dark:text-slate-400">{formatDate(inst.dueDate)}</td>
                        <td className="p-3 font-semibold text-slate-900 dark:text-white">
                          {formatCurrency(inst.amountDue, primaryCurrency)}
                        </td>
                        <td className="p-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              inst.status === "PAID"
                                ? "bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-brand-800"
                                : inst.status === "OVERDUE"
                                ? "bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-400 border-rose-200 dark:border-rose-800"
                                : "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-400 border-amber-200 dark:border-amber-800"
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            {inst.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
              <span>This candidate is registered on a <strong>Full Single Payment</strong> plan.</span>
            </div>
          )}

          {/* Transactions Table */}
          <div className="space-y-2.5 pt-1">
            <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-primary" /> Verified Database Transactions Ledger
            </h3>

            {allPayments.length === 0 ? (
              <div className="p-6 text-center text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <CreditCard className="w-5 h-5 mx-auto mb-1 text-slate-300 dark:text-slate-600" />
                <p className="text-xs font-medium">No payment transactions recorded in the database yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="p-3">Transaction Ref</th>
                      <th className="p-3">Payment Method</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Paid Date</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium text-slate-700 dark:text-slate-300">
                    {allPayments.map((p) => (
                      <tr key={p.paymentId} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-mono text-[11px] font-semibold text-slate-900 dark:text-white">
                          {p.transactionRef}
                        </td>
                        <td className="p-3">
                          <span className="capitalize">{p.paymentMethod?.replace(/_/g, " ").toLowerCase() || "Bank Transfer"}</span>
                        </td>
                        <td className="p-3 font-semibold text-primary">
                          {formatCurrency(p.amount, primaryCurrency)}
                        </td>
                        <td className="p-3 text-slate-500 dark:text-slate-400">{formatDate(p.paidAt)}</td>
                        <td className="p-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              p.status === "SUCCESS" || (p.status as string) === "COMPLETED"
                                ? "bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-400 border-brand-200 dark:border-brand-800"
                                : p.status === "FAILED"
                                ? "bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-400 border-rose-200 dark:border-rose-800"
                                : "bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-400 border-amber-200 dark:border-amber-800"
                            }`}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            {p.status === "SUCCESS" ? "COMPLETED" : p.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Section 4: Examination & Final Mock Qualifications */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs transition-colors">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Examination & Assessment Qualifications
              </h2>
            </div>
          </div>

          {mockStatus?.is_eligible ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/50 text-brand-700 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
              <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" /> Qualified for Assessment
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
              <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> Not Yet Qualified
            </span>
          )}
        </div>

        <div className="p-6 space-y-5">
          {/* Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Attempts Used</p>
              <p className="text-xl font-bold text-slate-900 dark:text-white">
                {mockStatus?.attempts_used ?? 0}{" "}
                <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                  / {mockStatus?.max_attempts ?? 3}
                </span>
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {mockStatus
                  ? Math.max(mockStatus.max_attempts - mockStatus.attempts_used, 0)
                  : 3}{" "}
                attempts remaining
              </p>
            </div>

            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Benchmark Cutoff</p>
              <p className="text-xl font-bold text-primary">
                {mockStatus?.cutoff_marks ?? 70}%
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Passing threshold score required
              </p>
            </div>

            <div className="p-4 bg-slate-50/70 dark:bg-slate-800/60 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
              <p className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider">Last Quota Reset</p>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {mockStatus?.last_reset_at ? formatDate(mockStatus.last_reset_at) : "Never reset"}
              </p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">Administrator granted</p>
            </div>
          </div>

          {/* Reset Action Box */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500 dark:text-slate-400 space-y-0.5">
              <p className="font-semibold text-slate-800 dark:text-slate-200">Grant Additional Attempt Quota</p>
              <p className="text-[11px]">
                Resetting attempts gives this candidate 3 fresh exam retries without clearing earned eligibility.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="px-4 py-2 bg-primary hover:opacity-90 active:scale-[0.98] text-on-primary font-semibold text-xs rounded-xl shadow-2xs transition-all flex items-center justify-center gap-1.5 cursor-pointer self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Attempt Quota
            </button>
          </div>
        </div>
      </div>

      {/* Reset Confirmation Modal */}
      {resetModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 max-w-md w-full shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Reset Assessment Attempts?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{student.user?.fullName} ({student.studentCode})</p>
              </div>
            </div>

            <div className="p-3 bg-primary/5 dark:bg-primary/10 rounded-xl border border-primary/20 text-slate-700 dark:text-slate-300 text-xs leading-relaxed space-y-1">
              <p className="font-semibold text-primary">Grant 3 Fresh Attempts</p>
              <p className="text-slate-600 dark:text-slate-300">
                This will reset the candidate&apos;s attempt counter back to <strong>0 of 3</strong>. Earned exam eligibility and existing attempt history will be preserved.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2.5">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="flex-1 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resetting}
                onClick={handleConfirmResetAttempts}
                className="flex-1 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-semibold shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {resetting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Resetting...
                  </>
                ) : (
                  "Confirm Reset"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Student Confirmation Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 max-w-md w-full shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Delete Student Account?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{student.user?.fullName} ({student.studentCode})</p>
              </div>
            </div>

            <div className="p-3 bg-rose-50/60 dark:bg-rose-950/30 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-200 text-xs leading-relaxed space-y-1">
              <p className="font-semibold text-rose-800 dark:text-rose-300">Permanent Record Deletion</p>
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to permanently delete this student account? This removes all active course assignments, enrollment records, and login access.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="flex-1 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteStudent}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Deleting...
                  </>
                ) : (
                  "Delete Student"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      <RecordPaymentModal
        enrollmentId={recordFor}
        onClose={() => setRecordFor(null)}
        onRecorded={async (message) => {
          showToast("success", message);
          try {
            setStudent(await fetchStudentById(studentId));
          } catch {
            /* the next visit shows it */
          }
        }}
      />
    </div>
  );
}
