"use client";

import React, { useState, useEffect, useMemo, use } from "react";
import { StudentTeamSelect } from "@/components/common/StudentTeamSelect";
import { StudentTeam, STUDENT_TEAM_LABELS } from "@/types/material.types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchStudentById,
  updateStudent,
  updateStudentEnrollmentAccess,
  assignStudentBatch,
  transferStudentBatch,
  removeStudentBatch,
  fetchCoursesAndBatches,
  StudentRecord,
  CourseWithBatches,
  EnrollmentDetail,
} from "@/lib/student-api";
import { useSystemDateFormat } from "@/lib/date-utils";
import { stripCourseMetadata } from "@/utils/course";
import { UISelect } from "@/components/common/UISelect";
import { UIDatePicker } from "@/components/common/UIDatePicker";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { LearningLoader } from "@/components/common/LearningLoader";
import { PaymentScheduleCard } from "@/components/students/PaymentScheduleCard";
import {
  User,
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  BookOpen,
  Layers,
  ChevronRight,
  MapPin,
  Calendar,
  Lock,
  Unlock,
  Mail,
  Phone,
  Globe,
  Building,
  Plus,
  Trash2,
  RotateCcw,
  Clock,
  DollarSign,
  Info,
  Shield,
  CreditCard,
  X,
  AlertTriangle,
} from "lucide-react";

import { formatCurrency } from "@/utils/currency";
import { ALL_COUNTRIES } from "@/utils/countries";

export default function AdminEditStudentPage({

  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const studentId = Number(resolvedParams.id);
  const router = useRouter();
  const { formatDate } = useSystemDateFormat();

  const [student, setStudent] = useState<StudentRecord | null>(null);
  const [courses, setCourses] = useState<CourseWithBatches[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Form fields - Personal Details
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE" | "PENDING">("ACTIVE");

  // New Enrollment Form State
  const [showAddEnrollment, setShowAddEnrollment] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [newBatchId, setNewBatchId] = useState<string>("");
  const [newTeam, setNewTeam] = useState<StudentTeam | "">("");
  const [savingTeamEnrollmentId, setSavingTeamEnrollmentId] = useState<number | null>(null);
  const [newAccessStatus, setNewAccessStatus] = useState<"OPEN" | "CLOSED">("OPEN");
  const [addingEnrollment, setAddingEnrollment] = useState(false);

  // Batch transfer modal state
  const [transferModalEnrollment, setTransferModalEnrollment] = useState<EnrollmentDetail | null>(null);
  const [transferTargetBatchId, setTransferTargetBatchId] = useState<string>("");
  const [transferring, setTransferring] = useState(false);

  // Custom Unenroll confirmation modal state
  const [unenrollModalEnrollment, setUnenrollModalEnrollment] = useState<EnrollmentDetail | null>(null);
  const [removingEnrollment, setRemovingEnrollment] = useState(false);
  const [togglingAccessEnrollmentId, setTogglingAccessEnrollmentId] = useState<number | null>(null);
  const [togglingGlobalAccess, setTogglingGlobalAccess] = useState(false);

  // LMS Access Status Success Pop-up Modal State
  const [accessSuccessModal, setAccessSuccessModal] = useState<{
    open: boolean;
    type: "CLOSED" | "OPENED";
    studentName: string;
    studentCode: string;
  } | null>(null);

  // Toast
  const [toast, setToast] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Toggle Global LMS Portal Access
  const handleToggleGlobalAccess = async () => {
    if (!student) return;
    const isCurrentlyActive = status === "ACTIVE" || student.user?.status === "ACTIVE";
    const nextStatus: "ACTIVE" | "INACTIVE" = isCurrentlyActive ? "INACTIVE" : "ACTIVE";

    try {
      setTogglingGlobalAccess(true);
      const updated = await updateStudent(student.studentId, { status: nextStatus });
      setStudent(updated);
      setStatus(nextStatus);

      // Open professional system pop-up window
      setAccessSuccessModal({
        open: true,
        type: nextStatus === "ACTIVE" ? "OPENED" : "CLOSED",
        studentName: student.user?.fullName || "Candidate",
        studentCode: student.studentCode,
      });
    } catch (err: any) {
      showToast("error", err.message || "Failed to update LMS platform access");
    } finally {
      setTogglingGlobalAccess(false);
    }
  };

  const loadData = async () => {
    if (!studentId || isNaN(studentId)) {
      setError("Invalid candidate student ID");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const [studentData, coursesData] = await Promise.all([
        fetchStudentById(studentId),
        fetchCoursesAndBatches().catch(() => []),
      ]);

      setStudent(studentData);
      setCourses(coursesData);

      // Pre-fill student info
      setFullName(studentData.user?.fullName || "");
      setEmail(studentData.user?.email || "");
      setPhone(studentData.user?.phone || "");
      setDob(
        studentData.dob
          ? new Date(studentData.dob).toISOString().split("T")[0]
          : ""
      );

      // Extract address & country
      if (studentData.address) {
        const parts = studentData.address.split(", ");
        if (parts.length > 1) {
          const matchedCountry = ALL_COUNTRIES.find(
            (c) => c.toLowerCase() === parts[parts.length - 1].trim().toLowerCase()
          );
          if (matchedCountry) {
            setCountry(matchedCountry);
            setAddress(parts.slice(0, -1).join(", "));
          } else {
            setAddress(studentData.address);
          }
        } else {
          setAddress(studentData.address);
        }
      }

      setStatus(studentData.user?.status || "ACTIVE");

      if (coursesData.length > 0) {
        setSelectedCourseId(String(coursesData[0].courseId));
      }
    } catch (err: any) {
      console.error("Failed to load student for edit:", err);
      setError(err.message || "Failed to load student data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [studentId]);

  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  // Memoize max date for 18+ requirement
  const maxDobDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return d.toISOString().split("T")[0];
  }, []);

  // Form Submit: Update Personal Details
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student) return;

    if (!fullName.trim()) {
      showToast("error", "Candidate full name is required");
      return;
    }

    // 1. Email format verification
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      showToast("error", "Please enter a valid email address (e.g. student@example.com)");
      return;
    }

    // 2. Phone number verification (digits, +, spaces, hyphens only, min 7 digits)
    if (phone.trim()) {
      const digitsOnly = phone.replace(/\D/g, "");
      if (digitsOnly.length < 7 || digitsOnly.length > 16) {
        showToast("error", "Please enter a valid phone number (minimum 7 digits, local or international with +)");
        return;
      }
    }

    // 3. Date of Birth verification (must be at least 18 years old)
    if (dob) {
      const birthDate = new Date(dob);
      const minAgeDate = new Date();
      minAgeDate.setFullYear(minAgeDate.getFullYear() - 18);
      minAgeDate.setHours(23, 59, 59, 999);
      if (birthDate > minAgeDate) {
        showToast("error", "Candidate must be at least 18 years old");
        return;
      }
    }

    setConfirmSaveOpen(true);
  };

  const executeSaveStudent = async () => {
    if (!student) return;
    setConfirmSaveOpen(false);
    try {
      setSaving(true);
      const isEmailChanging = email.trim().toLowerCase() !== (student.user?.email || "").toLowerCase();

      const fullAddress = address.trim()
        ? `${address.trim()}, ${country}`
        : country;

      const payload: any = {
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        dob: dob ? new Date(dob).toISOString() : undefined,
        address: fullAddress,
        status,
      };

      await updateStudent(student.studentId, payload);
      
      if (isEmailChanging) {
        showToast(
          "success",
          "Student profile updated. Email change notifications dispatched to both old and new addresses."
        );
      } else {
        showToast("success", "Student personal profile saved successfully");
      }

      // Reload fresh record from DB
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to save student profile changes");
    } finally {
      setSaving(false);
    }
  };

  // Toggle LMS Access
  const handleToggleAccess = async (enrollment: EnrollmentDetail) => {
    if (!student) return;
    const newAccess = enrollment.accessStatus === "OPEN" ? "CLOSED" : "OPEN";
    const newStatus = newAccess === "OPEN" ? "ACTIVE" : "SUSPENDED";

    try {
      setTogglingAccessEnrollmentId(enrollment.enrollmentId);
      await updateStudentEnrollmentAccess(student.studentId, enrollment.batchId, {
        accessStatus: newAccess,
        status: newStatus,
      });

      showToast(
        "success",
        `LMS portal access for "${enrollment.batch?.batchName}" set to ${newAccess}`
      );
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to update LMS access");
    } finally {
      setTogglingAccessEnrollmentId(null);
    }
  };

  // Change which team the student is in for one enrollment
  const handleChangeTeam = async (batchId: number, nextTeam: StudentTeam) => {
    if (!student) return;
    const enrollment = student.enrollments?.find((e) => e.batchId === batchId);
    setSavingTeamEnrollmentId(enrollment?.enrollmentId ?? null);
    try {
      await updateStudentEnrollmentAccess(student.studentId, batchId, { team: nextTeam });
      showToast("success", `Team changed to ${STUDENT_TEAM_LABELS[nextTeam]}`);
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Failed to change the student's team");
    } finally {
      setSavingTeamEnrollmentId(null);
    }
  };

  // Add Enrollment
  const handleAddNewEnrollment = async () => {
    if (!student || !newBatchId) {
      showToast("error", "Please choose an active batch cohort to enroll");
      return;
    }

    setAddingEnrollment(true);
    try {
      await assignStudentBatch(student.studentId, {
        batchId: Number(newBatchId),
        accessStatus: newAccessStatus,
        ...(newTeam && { team: newTeam }),
      });

      showToast("success", "Student successfully enrolled into cohort");
      setShowAddEnrollment(false);
      setNewBatchId("");
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to assign student to cohort");
    } finally {
      setAddingEnrollment(false);
    }
  };

  // Confirm Transfer Batch
  const handleConfirmTransfer = async () => {
    if (!student || !transferModalEnrollment || !transferTargetBatchId) return;

    setTransferring(true);
    try {
      await transferStudentBatch(student.studentId, {
        fromBatchId: transferModalEnrollment.batchId,
        toBatchId: Number(transferTargetBatchId),
      });

      showToast("success", "Student transferred to target batch successfully");
      setTransferModalEnrollment(null);
      setTransferTargetBatchId("");
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to transfer student batch");
    } finally {
      setTransferring(false);
    }
  };

  // Remove Enrollment execution from modal
  const handleConfirmRemoveEnrollment = async () => {
    if (!student || !unenrollModalEnrollment) return;

    setRemovingEnrollment(true);
    try {
      await removeStudentBatch(student.studentId, unenrollModalEnrollment.batchId);
      showToast("success", "Enrollment removed successfully");
      setUnenrollModalEnrollment(null);
      const updated = await fetchStudentById(studentId);
      setStudent(updated);
    } catch (err: any) {
      showToast("error", err.message || "Failed to remove enrollment");
    } finally {
      setRemovingEnrollment(false);
    }
  };

  // Helper getters for course/batches
  const selectedCourse = courses.find((c) => String(c.courseId) === selectedCourseId);
  const batchesForSelectedCourse = selectedCourse?.batches || [];

  if (loading) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto font-sans text-slate-800 dark:text-slate-100 pb-16">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-20 text-center shadow-2xs flex items-center justify-center">
          <LearningLoader
            size={60}
            speed={2.2}
            text="Loading Student Profile Editor..."
          />
        </div>
      </div>
    );
  }

  if (error || !student) {
    return (
      <div className="space-y-6 max-w-5xl mx-auto font-sans text-slate-800 pb-16">
        <div className="bg-white rounded-2xl border border-rose-200 p-12 text-center shadow-2xs space-y-4">
          <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto border border-rose-100">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-slate-900">Failed to Load Student</h2>
            <p className="text-xs text-slate-500 max-w-md mx-auto">{error || "Student record could not be found."}</p>
          </div>
          <div className="pt-3 flex justify-center gap-3">
            <Link
              href="/admin/students"
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-all"
            >
              Back to Directory
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const allEnrollments = student.enrollments || [];

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans text-slate-800 dark:text-slate-100 pb-16">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 px-4 py-3 rounded-xl border shadow-lg flex items-center gap-2.5 animate-in fade-in slide-in-from-top-4 duration-200 ${
            toast.type === "success"
              ? "bg-primary/10 border-primary/20 text-primary"
              : "bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span className="text-xs font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Top Header & Breadcrumb */}
      <div>
        <Link
          href={`/admin/students/${student.studentId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-primary transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Candidate View</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                Edit Candidate Profile
              </h1>
              <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                {student.studentCode}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Manage personal identity, contact information, and cohort training assignments.
            </p>
          </div>

          <Link
            href={`/admin/students/${student.studentId}`}
            className="px-3.5 py-1.5 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all shadow-2xs self-start sm:self-auto"
          >
            Cancel & View Profile
          </Link>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* LMS PORTAL ACCESS CONTROL & STATUS */}
      {/* ==================================================================== */}
      <div
        className={`p-5 rounded-2xl border transition-all ${
          status === "ACTIVE"
            ? "bg-gradient-to-r from-brand-500/10 via-brand-500/5 to-sky-500/10 dark:from-brand-950/40 dark:via-brand-950/20 dark:to-sky-950/40 border-brand-300/80 dark:border-brand-800/80"
            : "bg-gradient-to-r from-rose-500/10 via-rose-500/5 to-amber-500/10 dark:from-rose-950/40 dark:via-rose-950/20 dark:to-amber-950/40 border-rose-300/80 dark:border-rose-800/80"
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                status === "ACTIVE"
                  ? "bg-brand-500/20 text-brand-700 dark:text-brand-400"
                  : "bg-rose-500/20 text-rose-700 dark:text-rose-400"
              }`}
            >
              {status === "ACTIVE" ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                    status === "ACTIVE"
                      ? "bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 border border-brand-200 dark:border-brand-800"
                      : "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      status === "ACTIVE" ? "bg-brand-500 animate-pulse" : "bg-rose-500"
                    }`}
                  />
                  LMS Access: {status === "ACTIVE" ? "OPEN" : "CLOSED"}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  {status === "ACTIVE"
                    ? "Portal access is open. Student can log in normally."
                    : "Portal access is closed. Login permissions are restricted."}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {status === "ACTIVE"
                  ? "Click \"Close LMS Access\" to restrict login permissions for this student. They will see a notice from administration on login."
                  : "Click \"Open LMS Access\" to restore login permissions for this student immediately."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
            <button
              type="button"
              disabled={togglingGlobalAccess}
              onClick={handleToggleGlobalAccess}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-sm ${
                status === "ACTIVE"
                  ? "bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 hover:border-rose-400"
                  : "bg-gradient-to-r from-brand-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white shadow-brand-700/20"
              }`}
            >
              {togglingGlobalAccess ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : status === "ACTIVE" ? (
                <Lock className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              ) : (
                <Unlock className="w-4 h-4 text-white" />
              )}
              <span>{status === "ACTIVE" ? "Close LMS Access" : "Open LMS Access"}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Payment schedule: extend a deadline, or reopen the LMS for an overdue student */}
      {student && (
        <PaymentScheduleCard
          student={student}
          onToast={showToast}
          onChanged={async () => {
            const fresh = await fetchStudentById(student.studentId);
            setStudent(fresh);
          }}
        />
      )}

      {/* ==================================================================== */}
      {/* SECTION 1: COURSE & BATCH ENROLLMENTS MANAGEMENT */}
      {/* ==================================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-t-2xl flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
              1
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Course & Batch Enrollments
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAddEnrollment(!showAddEnrollment)}
            className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 font-semibold text-xs rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5" />
            {showAddEnrollment ? "Close Form" : "Add Course Enrollment"}
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Add New Enrollment Drawer / Card */}
          {showAddEnrollment && (
            <div className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-primary/20 space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-primary flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5" /> Enroll Student into a Course Cohort
                </h3>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                  Assigns curriculum access and schedule
                </span>
              </div>

              {/* Course Selector */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Target Course Curriculum <span className="text-rose-500">*</span>
                  </label>
                  <UISelect
                    value={selectedCourseId}
                    onChange={(e) => {
                      setSelectedCourseId(e.target.value);
                      setNewBatchId("");
                    }}
                    icon={<BookOpen className="w-3.5 h-3.5 text-primary" />}
                  >
                    {courses.map((c) => (
                      <option key={c.courseId} value={c.courseId}>
                        {c.courseName} ({formatCurrency(c.price, c.currencyCode)})
                      </option>
                    ))}
                  </UISelect>
                </div>

                {/* Batch Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Select Cohort Batch <span className="text-rose-500">*</span>
                  </label>
                  <UISelect
                    value={newBatchId}
                    onChange={(e) => setNewBatchId(e.target.value)}
                    icon={<Layers className="w-3.5 h-3.5 text-primary" />}
                  >
                    <option value="">-- Choose an Ongoing Batch --</option>
                    {batchesForSelectedCourse.map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchName} (Capacity: {b.capacity} | Access: {b.accessStatus})
                      </option>
                    ))}
                  </UISelect>
                  {batchesForSelectedCourse.length === 0 && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                      No active batches found for this course.
                    </p>
                  )}
                </div>

                {/* Team in the chosen course */}
                <StudentTeamSelect
                  courseId={selectedCourseId ? Number(selectedCourseId) : null}
                  value={newTeam}
                  onChange={setNewTeam}
                  compact
                />

                {/* Initial LMS Access */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Initial LMS Access Status
                  </label>
                  <UISelect
                    value={newAccessStatus}
                    onChange={(e) => setNewAccessStatus(e.target.value as any)}
                    options={[
                      { value: "OPEN", label: "OPEN - Full LMS Platform Access" },
                      { value: "CLOSED", label: "CLOSED - Block Portal & Content Access" },
                    ]}
                  />
                </div>

                {/* Actions */}
                <div className="flex items-end">
                  <button
                    type="button"
                    disabled={addingEnrollment || !newBatchId}
                    onClick={handleAddNewEnrollment}
                    className="w-full py-2.5 bg-primary hover:opacity-90 text-on-primary font-semibold text-xs rounded-xl shadow-2xs flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {addingEnrollment ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Enrolling...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Cohort Enrollment
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Existing Enrollments List */}
          {allEnrollments.length === 0 ? (
            <div className="p-8 text-center text-slate-400 dark:text-slate-500 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-2">
              <Layers className="w-6 h-6 mx-auto text-slate-300 dark:text-slate-600" />
              <p className="text-xs font-medium">No active enrollments for this student yet.</p>
              <p className="text-[11px] text-slate-400 dark:text-slate-500">
                Click &quot;Add Course Enrollment&quot; above to assign this student to a cohort.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {allEnrollments.map((enrollment) => {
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
                            {course?.courseName || "Course"}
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

                      {/* Controls: LMS Toggle, Transfer, Delete */}
                      <div className="flex flex-wrap items-center gap-2">
                        {/* LMS Access Toggle */}
                        <button
                          type="button"
                          disabled={togglingAccessEnrollmentId === enrollment.enrollmentId}
                          onClick={() => handleToggleAccess(enrollment)}
                          className={`px-3 py-1.5 rounded-xl font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer border ${
                            isAccessOpen
                              ? "bg-primary hover:opacity-90 text-on-primary border-primary shadow-2xs"
                              : "bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300 dark:border-rose-800"
                          }`}
                          title={isAccessOpen ? "Lock access" : "Grant access"}
                        >
                          {togglingAccessEnrollmentId === enrollment.enrollmentId ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : isAccessOpen ? (
                            <Unlock className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>{isAccessOpen ? "LMS Access OPEN" : "LMS Access CLOSED"}</span>
                        </button>

                        {/* Transfer Batch */}
                        <button
                          type="button"
                          onClick={() => {
                            setTransferModalEnrollment(enrollment);
                            setTransferTargetBatchId("");
                          }}
                          className="px-3 py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-semibold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                          title="Transfer to another cohort"
                        >
                          <RotateCcw className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" /> Transfer Batch
                        </button>

                        {/* Remove Enrollment */}
                        <button
                          type="button"
                          onClick={() => setUnenrollModalEnrollment(enrollment)}
                          className="p-1.5 bg-white dark:bg-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-800 rounded-xl transition-all cursor-pointer inline-flex items-center justify-center shadow-2xs"
                          title="Remove Enrollment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Team: which materials the student sees in this course */}
                    <div className="max-w-xs">
                      <StudentTeamSelect
                        courseId={course?.courseId ?? null}
                        value={enrollment.team ?? "ONLINE_GROUP"}
                        onChange={(next) => {
                          if (next !== (enrollment.team ?? "ONLINE_GROUP")) handleChangeTeam(enrollment.batchId, next);
                        }}
                        autoSelect={false}
                        compact
                        disabled={savingTeamEnrollmentId === enrollment.enrollmentId}
                      />
                    </div>

                    {/* Enrollment Details Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-2.5 border-t border-slate-200/60 dark:border-slate-700/60">
                      <div>
                        <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Duration</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {course?.durationWeeks ? `${course.durationWeeks} Weeks` : "Standard"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Schedule</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {batch?.startDate ? formatDate(batch.startDate) : "Flexible"}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Tuition Fee</span>
                        <span className="font-semibold text-primary">
                          {formatCurrency(enrollment.priceDue ?? course?.price, course?.currencyCode)}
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
              })}
            </div>
          )}
        </div>
      </div>

      {/* ==================================================================== */}
      {/* SECTION 2: PERSONAL & ACCOUNT PROFILE FORM */}
      {/* ==================================================================== */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Personal & Contact Information
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Identity & Credentials
            </span>
          </div>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              {/* Full Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. John Doe"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-9 pr-3 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* Email Address */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="e.g. student@example.com"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-9 pr-3 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* Phone Number */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Phone Number
                </label>
                <div className="relative">
                  <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\s\-()]/g, ""))}
                    placeholder="e.g. +44 7911 123456"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-9 pr-3 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all shadow-2xs"
                  />
                </div>
              </div>

              {/* Date of Birth (UIDatePicker) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Date of Birth
                </label>
                <UIDatePicker
                  value={dob}
                  disableFuture={true}
                  max={maxDobDate}
                  onChange={(e) => setDob(e.target.value)}
                  placeholder="YYYY-MM-DD"
                />
              </div>

              {/* Country (UISelect) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Country
                </label>
                <UISelect
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  icon={<Globe className="w-3.5 h-3.5 text-slate-400" />}
                  searchable={true}
                  searchPlaceholder="Search country..."
                >
                  {ALL_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </UISelect>
              </div>

              {/* Account Status (UISelect) */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Account Status
                </label>
                <UISelect
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  options={[
                    { value: "ACTIVE", label: "Active (Normal Access)" },
                    { value: "PENDING", label: "Pending (Under Review)" },
                    { value: "INACTIVE", label: "Inactive (Account Disabled)" },
                  ]}
                  placeholder="Select Account Status"
                />
              </div>

              {/* Residential Address */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Residential / Clinic Address
                </label>
                <div className="relative">
                  <Building className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 10 Harley Street, London, W1G 9PF"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 pl-9 pr-3 text-xs font-medium text-slate-900 dark:text-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 transition-all shadow-2xs"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Form Action Footer */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Link
            href={`/admin/students/${student.studentId}`}
            className="px-4 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs rounded-xl transition-all shadow-2xs"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-primary hover:opacity-90 active:scale-[0.98] text-on-primary font-semibold text-xs rounded-xl shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving Changes...
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" /> Save Candidate Details
              </>
            )}
          </button>
        </div>
      </form>

      {/* Transfer Batch Modal */}
      {transferModalEnrollment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 max-w-md w-full shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Transfer to Another Cohort
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {student.user?.fullName} ({student.studentCode})
                </p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200/80 dark:border-slate-700">
                <span className="text-slate-400 dark:text-slate-500 block text-[11px] font-medium">Current Cohort</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {transferModalEnrollment.batch?.batchName}
                </span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Select Target Cohort Batch <span className="text-rose-500">*</span>
                </label>
                <UISelect
                  value={transferTargetBatchId}
                  onChange={(e) => setTransferTargetBatchId(e.target.value)}
                  icon={<Layers className="w-3.5 h-3.5 text-primary" />}
                >
                  <option value="">-- Choose Target Batch --</option>
                  {courses
                    .flatMap((c) => c.batches || [])
                    .filter((b) => b.batchId !== transferModalEnrollment.batchId)
                    .map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchName} (Capacity: {b.capacity})
                      </option>
                    ))}
                </UISelect>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2.5">
              <button
                type="button"
                onClick={() => setTransferModalEnrollment(null)}
                className="flex-1 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={transferring || !transferTargetBatchId}
                onClick={handleConfirmTransfer}
                className="flex-1 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-semibold shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {transferring ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Transferring...
                  </>
                ) : (
                  "Confirm Transfer"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation for Saving Student Profile */}
      <ConfirmationModal
        isOpen={confirmSaveOpen}
        title="Save Student Changes?"
        message={`Are you sure you want to save changes to student "${fullName}"?`}
        confirmLabel="Yes, Save"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={saving}
        onConfirm={executeSaveStudent}
        onCancel={() => setConfirmSaveOpen(false)}
      />

      {/* Remove Enrollment Confirmation Modal (Replacing browser alert) */}
      {unenrollModalEnrollment && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 max-w-md w-full shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900/50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Remove Course Enrollment?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {student.user?.fullName} ({student.studentCode})
                </p>
              </div>
            </div>

            <div className="p-3 bg-rose-50/60 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-900/50 text-rose-950 dark:text-rose-200 text-xs leading-relaxed space-y-1">
              <p className="font-semibold text-rose-800 dark:text-rose-300">Confirm Cohort Removal</p>
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to remove the enrollment for{" "}
                <strong>&quot;{unenrollModalEnrollment.batch?.batchName}&quot;</strong>? This will revoke curriculum and LMS access for this cohort.
              </p>
            </div>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex gap-2.5">
              <button
                type="button"
                onClick={() => setUnenrollModalEnrollment(null)}
                className="flex-1 py-2 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={removingEnrollment}
                onClick={handleConfirmRemoveEnrollment}
                className="flex-1 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-semibold shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {removingEnrollment ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Removing...
                  </>
                ) : (
                  "Confirm Remove"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Professional System Pop-up Window: LMS Access Status Changed */}
      {accessSuccessModal && accessSuccessModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="relative bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 max-w-lg w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            {/* Close 'X' Button */}
            <button
              type="button"
              onClick={() => setAccessSuccessModal(null)}
              className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Header / Icon */}
            <div className="flex items-start gap-4">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${
                  accessSuccessModal.type === "CLOSED"
                    ? "bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-900/50 shadow-rose-100 shadow-sm"
                    : "bg-brand-50 dark:bg-brand-950/40 text-brand-600 dark:text-brand-400 border-brand-200 dark:border-brand-900/50 shadow-brand-100 shadow-sm"
                }`}
              >
                {accessSuccessModal.type === "CLOSED" ? (
                  <Lock className="w-6 h-6" />
                ) : (
                  <Unlock className="w-6 h-6" />
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                      accessSuccessModal.type === "CLOSED"
                        ? "bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-800"
                        : "bg-brand-100 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300 border-brand-200 dark:border-brand-800"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        accessSuccessModal.type === "CLOSED" ? "bg-rose-600" : "bg-brand-600"
                      }`}
                    />
                    {accessSuccessModal.type === "CLOSED"
                      ? "Access Blocked"
                      : "Access Restored"}
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-slate-400 dark:text-slate-500">
                    {accessSuccessModal.studentCode}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  {accessSuccessModal.type === "CLOSED"
                    ? "LMS Portal Access Closed Successfully"
                    : "LMS Portal Access Opened Successfully"}
                </h3>

                <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                  Candidate: <strong className="text-slate-800 dark:text-slate-200">{accessSuccessModal.studentName}</strong>
                </p>
              </div>
            </div>

            {/* Information Card Box */}
            <div
              className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
                accessSuccessModal.type === "CLOSED"
                  ? "bg-rose-50/50 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-900/50 text-rose-950 dark:text-rose-200"
                  : "bg-brand-50/50 dark:bg-brand-950/30 border-brand-200/80 dark:border-brand-900/50 text-brand-950 dark:text-brand-200"
              }`}
            >
              {accessSuccessModal.type === "CLOSED" ? (
                <>
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-rose-900 dark:text-rose-200">
                        Login Permissions Suspended
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        This candidate is now restricted from signing in to the LMS system.
                      </p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-rose-200/60 dark:border-rose-900/50 text-slate-600 dark:text-slate-300 space-y-1 pl-6">
                    <p>
                      • If the candidate attempts to log in, the system will display a formal notification stating that their account access has been suspended by administration.
                    </p>
                    <p>
                      • You can restore their full login permissions at any time by clicking <strong>&quot;Open LMS Access&quot;</strong>.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-brand-900 dark:text-brand-200">
                        Full Platform Login Restored
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        The candidate can now log in using their credentials and access their active curriculum without restriction.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Modal Action Buttons */}
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setAccessSuccessModal(null)}
                className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold shadow transition cursor-pointer"
              >
                Understood & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
