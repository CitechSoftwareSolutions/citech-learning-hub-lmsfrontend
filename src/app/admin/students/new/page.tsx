"use client";

import React, { useState, useEffect, useMemo } from "react";
import { StudentTeamSelect } from "@/components/common/StudentTeamSelect";
import { StudentTeam } from "@/types/material.types";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  fetchCoursesAndBatches,
  fetchNextStudentCode,
  createStudent,
  CourseWithBatches,
} from "@/lib/student-api";
import { formatCurrency, formatCurrencyDecimal } from "@/utils/currency";
import { stripCourseMetadata } from "@/utils/course";
import { UISelect } from "@/components/common/UISelect";
import { UIDatePicker } from "@/components/common/UIDatePicker";
import { useCurrencySymbol } from "@/components/payments/useCurrencySymbol";
import { formatMoney } from "@/utils/paymentAnalytics";
import { useSystemDateFormat } from "@/lib/date-utils";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Globe,
  Lock,
  Eye,
  EyeOff,
  Calendar,
  Layers,
  BookOpen,
  CreditCard,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  Users,
  Clock,
  DollarSign,
  Building,
  Info,
  Send,
  Trash2,
  Copy,
  Check,
  SlidersHorizontal,
  Gift,
  BadgePercent,
  Minus,
  Wand2,
} from "lucide-react";

import { ALL_COUNTRIES } from "@/utils/countries";

interface InstallmentRow {
  id: string;
  installmentNo: number;
  amount: string;
  dueDate: string;
  periodLabel: string;
}

function getFallbackSequentialCode() {

  const year = new Date().getFullYear();
  return `STU-${year}-0001`;
}

function calculateInstallmentSchedule(
  totalPrice: number,
  startDateStr: string,
  endDateStr: string,
  durationWeeks: number,
  count: number
): InstallmentRow[] {
  if (count <= 0) return [];
  const totalCents = Math.round(Number(totalPrice || 0) * 100);
  const baseCents = Math.floor(totalCents / count);
  const remainderCents = totalCents - baseCents * count;

  const rows: InstallmentRow[] = [];
  const start = startDateStr ? new Date(startDateStr) : new Date();
  const totalDays = (durationWeeks || 4) * 7;
  const stepDays = Math.floor(totalDays / count);

  for (let i = 1; i <= count; i++) {
    const due = new Date(start);
    due.setDate(due.getDate() + stepDays * (i - 1));
    const label =
      i === 1
        ? "1st Installment (Enrollment Deposit)"
        : i === count
        ? `${i}th Installment (Final)`
        : `${i}th Installment`;

    // Put any remainder cents onto the final milestone so the sum always matches exactly
    const rowCents = i === count ? baseCents + remainderCents : baseCents;
    const amount = (rowCents / 100).toFixed(2);

    rows.push({
      id: `inst-${i}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      installmentNo: i,
      amount,
      dueDate: due.toISOString().split("T")[0],
      periodLabel: label,
    });
  }
  return rows;
}

function generateRandomPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%";
  let pass = "";
  for (let i = 0; i < 10; i++) {
    pass += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return pass + "1!";
}

export default function AddNewStudentPage() {
  const router = useRouter();

  // Loading & Course Data
  const [courses, setCourses] = useState<CourseWithBatches[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [successModalData, setSuccessModalData] = useState<{
    fullName: string;
    email: string;
    studentCode: string;
    password: string;
    /** What became of the payment plan chosen in step 3 */
    planNote: { saved: boolean; text: string } | null;
  } | null>(null);
  const currencySymbol = useCurrencySymbol();
  const { formatDate } = useSystemDateFormat();

  // Section 1: Course (First) & Enrollment Mode
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [enrollmentType, setEnrollmentType] = useState<"INDIVIDUAL" | "BATCH">("BATCH");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedBatchId, setSelectedBatchId] = useState<string>("");
  // The student's team in the chosen course; decides which materials they see
  const [team, setTeam] = useState<StudentTeam | "">("");

  // Section 2: Personal Details
  const [fullName, setFullName] = useState("");
  const [studentCode, setStudentCode] = useState(getFallbackSequentialCode());
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("United Kingdom");
  const [password, setPassword] = useState(generateRandomPassword());
  const [showPassword, setShowPassword] = useState(false);

  // Section 3: Payment Plan
  const [paymentPlanType, setPaymentPlanType] = useState<"FULL" | "INSTALLMENTS" | "CUSTOM">("FULL");
  const [isCustomFree, setIsCustomFree] = useState<boolean>(false);
  const [customPaymentAmount, setCustomPaymentAmount] = useState<string>("");
  const [customPaymentNote, setCustomPaymentNote] = useState<string>("");
  const [paymentDeadlinePreset, setPaymentDeadlinePreset] = useState("7_DAYS");
  const [customDeadlineDate, setCustomDeadlineDate] = useState("");
  const [showScopeModal, setShowScopeModal] = useState<boolean>(false);
  const [paymentScopeOption, setPaymentScopeOption] = useState<"THIS_STUDENT_ONLY" | "ALL_FUTURE_INDIVIDUAL_STUDENTS">("THIS_STUDENT_ONLY");

  // Installment rows state
  const [installments, setInstallments] = useState<InstallmentRow[]>([
    {
      id: "inst-1",
      installmentNo: 1,
      amount: "",
      dueDate: "",
      periodLabel: "1st Installment (Enrollment Deposit)",
    },
    {
      id: "inst-2",
      installmentNo: 2,
      amount: "",
      dueDate: "",
      periodLabel: "2nd Installment (Midterm)",
    },
  ]);

  // Toast Helper
  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  const copyToClipboard = (text: string, fieldKey: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setTimeout(() => setCopiedField(null), 2000);
  };

  // Fetch Courses, Batches, and Next Sequential Student Code on mount
  useEffect(() => {
    async function loadData() {
      try {
        setLoadingCourses(true);
        const [data, nextCode] = await Promise.all([
          fetchCoursesAndBatches(),
          fetchNextStudentCode().catch(() => ""),
        ]);
        setCourses(data);
        if (nextCode) {
          setStudentCode(nextCode);
        }
      } catch (err: any) {
        showToast("error", err.message || "Failed to load courses");
      } finally {
        setLoadingCourses(false);
      }
    }
    loadData();
  }, []);

  // Selected Course Object & Dynamic Course Currency
  const selectedCourse = courses.find((c) => String(c.courseId) === String(selectedCourseId));
  const courseCurrency = selectedCourse?.currencyCode?.trim() || "";

  // Available batches for selected course
  const availableBatches = selectedCourse?.batches || [];

  const { todayStr, yesterdayStr } = useMemo(() => {
    const now = new Date();
    const today = now.toISOString().split("T")[0];
    const yest = new Date(now);
    yest.setDate(yest.getDate() - 1);
    const yesterday = yest.toISOString().split("T")[0];
    return { todayStr: today, yesterdayStr: yesterday };
  }, []);

  const minEndDate = useMemo(() => {
    if (!startDate) return todayStr;
    const d = new Date(startDate);
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }, [startDate, todayStr]);

  const maxDobDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 18);
    return d.toISOString().split("T")[0];
  }, []);

  // The installments must add up to the course fee exactly (the server enforces the same rule)
  const feeCents = selectedCourse ? Math.round(Number(selectedCourse.price) * 100) || 0 : 0;
  const installmentTotalCents = installments.reduce(
    (sum, row) => sum + (Math.round(Number(row.amount) * 100) || 0),
    0
  );
  const installmentGapCents = feeCents - installmentTotalCents;

  // Filter available batches specifically for the selected course
  const batchesForSelectedCourse = React.useMemo(() => {
    if (!selectedCourse || !selectedCourse.batches) return [];
    return selectedCourse.batches.filter(
      (b) => b.status === "ACTIVE" || b.accessStatus === "OPEN"
    );
  }, [selectedCourse]);

  // Handle Enrollment Type Change
  const handleEnrollmentTypeChange = (type: "INDIVIDUAL" | "BATCH") => {
    setEnrollmentType(type);
    if (type === "INDIVIDUAL") {
      const now = new Date();
      const start = now.toISOString().split("T")[0];
      const end = new Date(now);
      end.setDate(end.getDate() + (selectedCourse?.durationWeeks || 4) * 7);
      setStartDate(start);
      setEndDate(end.toISOString().split("T")[0]);
    }
  };

  // Handle Course Selection Change
  const handleCourseChange = (courseIdStr: string) => {
    setSelectedCourseId(courseIdStr);
    const targetCourse = courses.find((c) => String(c.courseId) === courseIdStr);
    const firstActiveBatch = targetCourse?.batches?.find(
      (b) => b.status === "ACTIVE" || b.accessStatus === "OPEN"
    ) || targetCourse?.batches?.[0];
    if (firstActiveBatch) {
      setSelectedBatchId(String(firstActiveBatch.batchId));
    } else {
      setSelectedBatchId("");
    }
    if (targetCourse) {
      const effStart = (firstActiveBatch?.startDate ? firstActiveBatch.startDate.split("T")[0] : null) || startDate || todayStr;
      const effEnd = (firstActiveBatch?.endDate ? firstActiveBatch.endDate.split("T")[0] : null) || endDate;
      const weeks = Number(targetCourse.durationWeeks || 4);
      const price = Number(targetCourse.price || 0);
      setInstallments(
        calculateInstallmentSchedule(price, effStart, effEnd, weeks, installments.length || 2)
      );
    }
  };

  // Handle Batch Selection Change
  const handleBatchChange = (batchIdStr: string) => {
    setSelectedBatchId(batchIdStr);
    const batch = availableBatches.find((b) => String(b.batchId) === batchIdStr);
    if (batch?.startDate && batch?.endDate) {
      setStartDate(batch.startDate.split("T")[0]);
      setEndDate(batch.endDate.split("T")[0]);
    }
  };

  // Dynamic Installment Handlers
  const addInstallmentRow = () => {
    const nextCount = installments.length + 1;
    const effectiveStart = startDate || todayStr;
    const effectiveEnd = endDate;
    const weeks = Number(selectedCourse?.durationWeeks || 4);
    const price = Number(selectedCourse?.price || 0);
    setInstallments(
      calculateInstallmentSchedule(price, effectiveStart, effectiveEnd, weeks, nextCount)
    );
  };

  const removeInstallmentRow = (id: string) => {
    if (installments.length <= 1) return;
    const nextCount = installments.length - 1;
    const effectiveStart = startDate || todayStr;
    const effectiveEnd = endDate;
    const weeks = Number(selectedCourse?.durationWeeks || 4);
    const price = Number(selectedCourse?.price || 0);
    setInstallments(
      calculateInstallmentSchedule(price, effectiveStart, effectiveEnd, weeks, nextCount)
    );
  };

  const handleAutoDistributeInstallments = () => {
    const effectiveStart = startDate || todayStr;
    const effectiveEnd = endDate;
    const weeks = Number(selectedCourse?.durationWeeks || 4);
    const price = Number(selectedCourse?.price || 0);
    setInstallments(
      calculateInstallmentSchedule(
        price,
        effectiveStart,
        effectiveEnd,
        weeks,
        installments.length || 2
      )
    );
    showToast("success", "Installment schedule and due dates re-calculated evenly!");
  };

  const updateInstallment = (id: string, field: keyof InstallmentRow, value: string) => {
    setInstallments((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row))
    );
  };

  const adjustInstallmentAmount = (id: string, delta: number) => {
    setInstallments((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row;
        const current = parseFloat(row.amount) || 0;
        const nextVal = Math.max(0, current + delta);
        return { ...row, amount: nextVal.toFixed(2) };
      })
    );
  };

  const balanceInstallmentToCourseFee = (id: string) => {
    if (!selectedCourse) return;
    const otherTotalCents = installments.reduce((sum, row) => {
      if (row.id === id) return sum;
      return sum + (Math.round(Number(row.amount) * 100) || 0);
    }, 0);
    const targetCents = Math.max(0, feeCents - otherTotalCents);
    setInstallments((prev) =>
      prev.map((row) =>
        row.id === id ? { ...row, amount: (targetCents / 100).toFixed(2) } : row
      )
    );
    showToast("success", "Installment adjusted to balance remaining course fee!");
  };

  const autoFixInstallmentGap = () => {
    if (!selectedCourse || installments.length === 0) return;
    const lastRow = installments[installments.length - 1];
    balanceInstallmentToCourseFee(lastRow.id);
  };

  // Helper: check if payment terms were customized from standard course pricing
  const isPaymentPlanModified = (): boolean => {
    if (!selectedCourse) return false;

    // 1. Custom payment (custom fee or free waiver) is a modification
    if (paymentPlanType === "CUSTOM") {
      return true;
    }

    // 2. Installments: check if count != 2 or amounts modified from default 50/50 split
    if (paymentPlanType === "INSTALLMENTS") {
      if (installments.length !== 2) return true;
      const standardPrice = Number(selectedCourse.price || 0);
      const halfPrice = (standardPrice / 2).toFixed(2);
      for (const inst of installments) {
        if (parseFloat(inst.amount).toFixed(2) !== halfPrice) {
          return true;
        }
      }
      return false;
    }

    return false;
  };

  // Execution of student registration with chosen scope
  const executeRegistration = async (scope: "THIS_STUDENT_ONLY" | "ALL_FUTURE_INDIVIDUAL_STUDENTS" = "THIS_STUDENT_ONLY") => {
    if (paymentPlanType === "FULL" && paymentDeadlinePreset === "CUSTOM" && !customDeadlineDate) {
      showToast("error", "Please pick the custom payment deadline date");
      return;
    }
    if (paymentPlanType === "INSTALLMENTS") {
      if (installments.some((row) => !(Number(row.amount) > 0) || !row.dueDate)) {
        showToast("error", "Every installment needs an amount and a due date");
        return;
      }
      if (feeCents > 0 && installmentGapCents !== 0) {
        showToast(
          "error",
          `The installments add up to ${formatMoney(installmentTotalCents / 100, currencySymbol)} but the course fee is ${formatMoney(feeCents / 100, currencySymbol)}`
        );
        return;
      }
    }

    try {
      setSubmitting(true);

      // Determine payment deadline string (for Full & Non-free Custom payment)
      let calculatedDeadline: string | undefined = undefined;
      if (enrollmentType === "BATCH" && (!selectedBatchId || isNaN(Number(selectedBatchId)))) {
        showToast("error", "Please select a valid ongoing cohort batch for this course");
        setSubmitting(false);
        return;
      }

      if (paymentPlanType === "FULL" || paymentPlanType === "INSTALLMENTS" || (paymentPlanType === "CUSTOM" && !isCustomFree)) {
        calculatedDeadline = paymentDeadlinePreset;
        if (paymentDeadlinePreset === "CUSTOM" && customDeadlineDate) {
          calculatedDeadline = customDeadlineDate;
        }
      }

      const result = await createStudent({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        studentCode: studentCode.trim(),
        phone: phone.trim() || undefined,
        dob: dob || undefined,
        address: address.trim() || undefined,
        country: country.trim() || undefined,
        courseId: selectedCourseId,
        batchId: enrollmentType === "BATCH" ? selectedBatchId : undefined,
        enrollmentType,
        ...(team && { team }),
        startDate: enrollmentType === "INDIVIDUAL" ? startDate : undefined,
        endDate: enrollmentType === "INDIVIDUAL" ? endDate : undefined,
        paymentPlan: {
          type: paymentPlanType === "CUSTOM" && isCustomFree ? "FREE" : paymentPlanType,
          deadline: calculatedDeadline,
          applyScope: scope === "ALL_FUTURE_INDIVIDUAL_STUDENTS" ? "COURSE" : "INDIVIDUAL",
          customAmount:
            paymentPlanType === "CUSTOM"
              ? isCustomFree
                ? 0
                : Number(customPaymentAmount)
              : undefined,
          customNote:
            paymentPlanType === "CUSTOM"
              ? customPaymentNote.trim() || undefined
              : undefined,
          installments:
            paymentPlanType === "INSTALLMENTS"
              ? installments.map((i) => ({
                  installmentNo: i.installmentNo,
                  amount: i.amount,
                  dueDate: i.dueDate,
                  periodLabel: i.periodLabel,
                }))
              : undefined,
        },
      });

      const plan = result?.paymentPlan as
        | { saved: true; planName: string; installments: number; firstDueDate: string }
        | { saved: false; reason: string }
        | undefined;
      let planNote: { saved: boolean; text: string } | null = null;
      if (plan?.saved) {
        planNote = {
          saved: true,
          text: `${plan.planName}: ${plan.installments} ${plan.installments === 1 ? "payment" : "payments"}, first due ${formatDate(plan.firstDueDate)}`,
        };
      } else if (plan) {
        planNote = { saved: false, text: `Payment plan was NOT saved. ${plan.reason}.` };
      }

      showToast(
        plan && !plan.saved ? "error" : "success",
        plan && !plan.saved
          ? "Student registered, but the payment plan was not saved"
          : "Student registered and credentials emailed successfully!"
      );
      setSuccessModalData({
        fullName: fullName.trim(),
        email: email.trim(),
        studentCode: studentCode.trim(),
        password,
        planNote,
      });
    } catch (err: any) {
      showToast("error", err.message || "Failed to register student");
    } finally {
      setSubmitting(false);
    }
  };

  // Form Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCourseId) {
      showToast("error", "Please select a course first");
      return;
    }
    if (!fullName.trim()) {
      showToast("error", "Please enter the student's full name");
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
        showToast("error", "Candidate must be at least 18 years old to register");
        return;
      }
    }

    if (!password || password.length < 8) {
      showToast("error", "Password must be at least 8 characters");
      return;
    }
    if (enrollmentType === "INDIVIDUAL") {
      if (!startDate || !endDate) {
        showToast("error", "Please select both Start Date and End Date for individual student access period");
        return;
      }
      if (startDate < yesterdayStr) {
        showToast("error", "Access start date cannot be before yesterday");
        return;
      }
      if (endDate <= startDate) {
        showToast("error", "Access expiry date must be strictly greater than access start date");
        return;
      }
    }
    if (enrollmentType === "BATCH" && !selectedBatchId) {
      showToast("error", "Please select an ongoing batch for the chosen course");
      return;
    }

    if (paymentPlanType === "CUSTOM" && !isCustomFree) {
      if (!customPaymentAmount || isNaN(Number(customPaymentAmount)) || Number(customPaymentAmount) < 0) {
        showToast("error", "Please enter a valid custom tuition amount (0 or greater)");
        return;
      }
    }

    // Only prompt for Scope Modal if Individual Student AND Payment Terms were modified
    if (enrollmentType === "INDIVIDUAL" && isPaymentPlanModified()) {
      setShowScopeModal(true);
      return;
    }

    // Otherwise, enroll directly for this student
    await executeRegistration("THIS_STUDENT_ONLY");
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto font-sans text-slate-800 dark:text-slate-100 pb-20">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold ${
              toast.type === "success"
                ? "bg-slate-900 dark:bg-slate-800 text-white border-slate-800 dark:border-slate-700"
                : "bg-rose-900 text-white border-rose-700"
            }`}
          >
            {toast.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-primary" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-300" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}

      {/* Top Header & Breadcrumb */}
      <div className="mb-2">
        <Link
          href="/admin/students"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-primary transition-colors mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Student Directory</span>
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Add New Student
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Select course & enrollment cohort first, then enter personal details and customize payment plan.
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
            e.preventDefault();
          }
        }}
        className="space-y-6"
      >
        {/* ==================================================================== */}
        {/* SECTION 1: COURSE & ENROLLMENT COHORT (COURSE FIRST) */}
        {/* ==================================================================== */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                1
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Course & Enrollment Cohort
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Step 1 of 3
            </span>
          </div>

          <div className="p-6 space-y-6">
            {/* 1. First: Course Selection */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Select the main course track for the student
                </span>
                {selectedCourse && (
                  <span className="text-[11px] font-semibold text-brand-800 dark:text-brand-300 bg-brand-50 dark:bg-brand-950/40 px-2.5 py-0.5 rounded-full border border-brand-200 dark:border-brand-800">
                    Fee: {formatMoney(Number(selectedCourse.price), currencySymbol)} • {selectedCourse.durationWeeks} Weeks
                  </span>
                )}
              </div>
              <UISelect
                label="Select Course"
                required
                icon={<BookOpen className="w-4 h-4 text-primary" />}
                value={selectedCourseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                className="font-semibold"
              >
                <option value="">-- Choose Course to Enroll In --</option>
                {courses.map((c) => (
                  <option key={c.courseId} value={c.courseId}>
                    {c.courseName} — {formatMoney(Number(c.price), currencySymbol)} ({c.durationWeeks} weeks)
                  </option>
                ))}
              </UISelect>

              {stripCourseMetadata(selectedCourse?.description) && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
                  {stripCourseMetadata(selectedCourse?.description)}
                </p>
              )}
            </div>

            {/* 2. Second: Enrollment Type Selector (Individual vs Mass Batch for this course) */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
              <label className="block font-bold text-slate-900 dark:text-white text-xs">
                Select Enrollment Mode for {selectedCourse ? `"${selectedCourse.courseName}"` : "Course"}
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Individual Student Card */}
                <label
                  onClick={() => handleEnrollmentTypeChange("INDIVIDUAL")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    enrollmentType === "INDIVIDUAL"
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 dark:text-white block">
                          Individual Student
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Custom personalized date range
                        </span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="enrollmentType"
                      checked={enrollmentType === "INDIVIDUAL"}
                      onChange={() => handleEnrollmentTypeChange("INDIVIDUAL")}
                      className="accent-primary mt-0.5"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Student gets isolated access duration calculated from chosen start date to expiry date.
                  </p>
                </label>

                {/* Batch Cohort Card */}
                <label
                  onClick={() => handleEnrollmentTypeChange("BATCH")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    enrollmentType === "BATCH"
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
                        <Users className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 dark:text-white block">
                          Batch Cohort
                        </span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          Join existing scheduled group
                        </span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="enrollmentType"
                      checked={enrollmentType === "BATCH"}
                      onChange={() => handleEnrollmentTypeChange("BATCH")}
                      className="accent-primary mt-0.5"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    Synchronized timetable with active cohorts. Access opens & closes with batch dates.
                  </p>
                </label>
              </div>
            </div>

            {/* Individual Date Range Inputs (Only if Individual Mode) */}
            {enrollmentType === "INDIVIDUAL" && (
              <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-850/50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Calendar className="w-4 h-4 text-primary" />
                  <span>Individual Access Duration</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Access Start Date <span className="text-rose-500">*</span>
                    </label>
                    <UIDatePicker
                      required
                      value={startDate}
                      min={yesterdayStr}
                      disablePast={true}
                      onChange={(e) => {
                        const newStart = e.target.value;
                        setStartDate(newStart);
                        if (newStart && (!endDate || endDate <= newStart)) {
                          const d = new Date(newStart);
                          const weeks = selectedCourse?.durationWeeks || 4;
                          d.setDate(d.getDate() + weeks * 7);
                          setEndDate(d.toISOString().split("T")[0]);
                        }
                      }}
                      placeholder="YYYY-MM-DD"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Access Expiry Date <span className="text-rose-500">*</span>
                    </label>
                    <UIDatePicker
                      required
                      value={endDate}
                      min={minEndDate}
                      disablePast={true}
                      onChange={(e) => setEndDate(e.target.value)}
                      placeholder="YYYY-MM-DD"
                    />
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                      Must be strictly after start date (min 1 day later).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Batch Selector (Only if Batch Mode) */}
            {enrollmentType === "BATCH" && (
              <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 space-y-3 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <Users className="w-4 h-4 text-primary" />
                    <span>Select Active Course Cohort</span>
                  </div>
                  {availableBatches.length > 0 && (
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {availableBatches.length} batch{availableBatches.length > 1 ? "es" : ""} available
                    </span>
                  )}
                </div>

                {!selectedCourseId ? (
                  <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
                    <Info className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                    <span>Please select a course above to see its available cohort batches.</span>
                  </div>
                ) : availableBatches.length === 0 ? (
                  <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs flex items-center justify-between">
                    <span>No active batches found for this course.</span>
                    <button
                      type="button"
                      onClick={() => setEnrollmentType("INDIVIDUAL")}
                      className="text-primary font-bold hover:underline cursor-pointer"
                    >
                      Switch to Individual Mode &rarr;
                    </button>
                  </div>
                ) : (
                  <UISelect
                    label="Select Batch"
                    required
                    icon={<Users className="w-4 h-4 text-primary" />}
                    value={selectedBatchId}
                    onChange={(e) => handleBatchChange(e.target.value)}
                    className="font-semibold"
                  >
                    <option value="">-- Choose Batch Cohort --</option>
                    {availableBatches.map((b) => (
                      <option key={b.batchId} value={b.batchId}>
                        {b.batchName} ({b.startDate ? b.startDate.split("T")[0] : "TBD"} &rarr; {b.endDate ? b.endDate.split("T")[0] : "TBD"}) • {b.accessStatus === "OPEN" ? "Access Open" : "Access Closed"}
                      </option>
                    ))}
                  </UISelect>
                )}
              </div>
            )}

            {selectedCourseId && (
              <StudentTeamSelect courseId={Number(selectedCourseId)} value={team} onChange={setTeam} />
            )}
          </div>
        </div>

        {/* ==================================================================== */}
        {/* SECTION 2: CANDIDATE PERSONAL DETAILS */}
        {/* ==================================================================== */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                2
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Personal Information & Sign-in
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Step 2 of 3
            </span>
          </div>

          <div className="p-6 space-y-4">
            {/* Top Row: Full Name & Registration Number */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  Full Name (with Title) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="e.g. Alex Perera"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 pl-9 pr-3 text-slate-800 dark:text-slate-100 font-medium focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200">
                    Student ID / Reg No <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const code = await fetchNextStudentCode();
                        if (code) setStudentCode(code);
                      } catch {
                        setStudentCode(getFallbackSequentialCode());
                      }
                    }}
                    className="text-[11px] font-semibold text-primary hover:opacity-80 hover:underline cursor-pointer"
                  >
                    Refresh ID
                  </button>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    required
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 px-3 font-mono text-primary font-bold focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900"
                  />
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Sequential candidate registration identifier (e.g. STU-2026-0001).
                </p>
              </div>
            </div>

            {/* Email & Phone */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    placeholder="student@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 pl-9 pr-3 text-slate-800 dark:text-slate-100 font-medium focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900"
                  />
                </div>
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                  Credentials & confirmation will be dispatched to this email.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  Contact Number
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    placeholder="+44 7700 900077"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^0-9+\s\-()]/g, ""))}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 pl-9 pr-3 text-slate-800 dark:text-slate-100 font-medium focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* DOB & Country */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  Date of Birth
                </label>
                <UIDatePicker
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  placeholder="YYYY-MM-DD"
                  disablePast={false}
                  disableFuture={true}
                  max={maxDobDate}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  Country of Practice / Residence
                </label>
                <UISelect
                  icon={<Globe className="w-4 h-4 text-slate-400" />}
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="-- Select Country --"
                  searchable={true}
                  searchPlaceholder="Search country..."
                  className="font-medium"
                >
                  {ALL_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </UISelect>
              </div>
            </div>

            {/* Address */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                Practice / Clinic Address
              </label>
              <div className="relative">
                <Building className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="12 Main Street, Colombo"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 pl-9 pr-3 text-slate-800 dark:text-slate-100 font-medium focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-slate-900"
                />
              </div>
            </div>

            {/* Generated Password */}
            <div className="pt-1">
              <div className="max-w-md">
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                  Initial Sign-in Password <span className="text-rose-500">*</span>
                </label>
                <div className="relative flex gap-2">
                  <div className="relative flex-1">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-800 font-mono border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 pl-9 pr-9 text-slate-800 dark:text-slate-100 font-bold focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPassword(generateRandomPassword())}
                    className="px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer transition-colors"
                  >
                    Generate Strong
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5">
                A welcome email with login credentials will be dispatched automatically upon submission.
              </p>
            </div>
          </div>
        </div>

        {/* ==================================================================== */}
        {/* SECTION 3: PAYMENT PLAN CONFIGURATION */}
        {/* ==================================================================== */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 rounded-t-2xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                3
              </div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Payment Plan & Tuition Fees
              </h2>
            </div>
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
              Step 3 of 3
            </span>
          </div>

          <div className="p-6 space-y-5">
            {/* Payment Mode Selector */}
            <div>
              <label className="block font-bold text-slate-800 dark:text-slate-200 mb-2">
                Choose Payment Structure {selectedCourse && `(Total: ${formatMoney(Number(selectedCourse.price), currencySymbol)})`}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label
                  onClick={() => setPaymentPlanType("FULL")}
                  className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                    paymentPlanType === "FULL"
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block text-xs">Full Payment</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {selectedCourse ? formatCurrency(selectedCourse.price, courseCurrency) : "Complete standard fee"}
                      </span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentPlanType"
                    checked={paymentPlanType === "FULL"}
                    onChange={() => setPaymentPlanType("FULL")}
                    className="accent-primary"
                  />
                </label>

                {/* 2. Installments Option */}
                <label
                  onClick={() => setPaymentPlanType("INSTALLMENTS")}
                  className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                    paymentPlanType === "INSTALLMENTS"
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <Layers className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block text-xs">Installments</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Multi-part schedule
                      </span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentPlanType"
                    checked={paymentPlanType === "INSTALLMENTS"}
                    onChange={() => setPaymentPlanType("INSTALLMENTS")}
                    className="accent-primary"
                  />
                </label>

                {/* 3. Custom Payment Option */}
                <label
                  onClick={() => setPaymentPlanType("CUSTOM")}
                  className={`p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between ${
                    paymentPlanType === "CUSTOM"
                      ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                      <SlidersHorizontal className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block text-xs">Custom Payment</span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        Custom fee or 100% Free
                      </span>
                    </div>
                  </div>
                  <input
                    type="radio"
                    name="paymentPlanType"
                    checked={paymentPlanType === "CUSTOM"}
                    onChange={() => setPaymentPlanType("CUSTOM")}
                    className="accent-primary"
                  />
                </label>
              </div>
            </div>

            {/* Custom Payment Panel */}
            {paymentPlanType === "CUSTOM" && (
              <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-4 animate-in fade-in duration-150">
                <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <SlidersHorizontal className="w-4 h-4 text-primary" />
                    <span>Custom Tuition Fee Settings</span>
                  </div>
                  {selectedCourse ? (
                    <div className="flex items-center gap-2 bg-primary/10 border border-primary/20 text-primary px-3 py-1 rounded-xl shadow-2xs">
                      <span className="text-[11px] font-semibold text-primary">
                        Full Course Fee:
                      </span>
                      <span className="text-xs font-black text-primary">
                        {formatCurrency(selectedCourse.price, courseCurrency)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-lg">
                      Select a course in Step 1 to view fee
                    </span>
                  )}
                </div>

                {/* Free Waiver Option Inside Custom Payment */}
                <div
                  onClick={() => setIsCustomFree(!isCustomFree)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isCustomFree
                      ? "bg-primary/10 border-primary/30 ring-1 ring-primary/20"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isCustomFree ? "bg-primary text-on-primary" : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500"}`}>
                      <Gift className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="font-bold text-xs text-slate-900 dark:text-white block">
                        100% Free / Tuition Fee Waiver
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                        No payment required for the student for this course ({formatCurrency(0, courseCurrency)} tuition fee)
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={isCustomFree}
                    onChange={(e) => setIsCustomFree(e.target.checked)}
                    className="w-4 h-4 rounded text-primary focus:ring-primary accent-primary cursor-pointer"
                  />
                </div>

                {/* When Free is Selected */}
                {isCustomFree ? (
                  <div className="p-4 rounded-xl bg-primary/5 dark:bg-primary/10 border border-primary/20 space-y-3 animate-in fade-in duration-150">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-bold text-slate-900 dark:text-white">
                          100% Full Tuition Waiver Active
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                          The student will be registered with {formatCurrency(0, courseCurrency)} fee. Portal access is granted immediately without requiring payment or generating pending invoices.
                        </p>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                        Waiver Justification / Scholarship Reason <span className="text-slate-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Full Academic Scholarship, Faculty / Reviewer Guest Pass, Partner Sponsor"
                        value={customPaymentNote}
                        onChange={(e) => setCustomPaymentNote(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 px-3 text-slate-800 dark:text-slate-100 font-medium focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                ) : (
                  /* When Custom Amount is Entered */
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                          Custom Tuition Amount {courseCurrency ? `(${courseCurrency})` : ""} <span className="text-rose-500">*</span>
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            required={paymentPlanType === "CUSTOM" && !isCustomFree}
                            placeholder={selectedCourse ? `e.g. ${formatCurrencyDecimal(selectedCourse.price) || "0.00"}` : "e.g. 0.00"}
                            value={customPaymentAmount}
                            onChange={(e) => setCustomPaymentAmount(e.target.value)}
                            className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 px-3 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                          />
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          {selectedCourse ? (
                            <span>
                              Standard course fee is <strong className="text-slate-700 dark:text-slate-300">{formatCurrency(selectedCourse.price, courseCurrency)}</strong>. Candidate will be invoiced for this customized amount.
                            </span>
                          ) : (
                            "The candidate will be invoiced for this specific amount instead of standard course fee."
                          )}
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                          Adjustment Note / Reason <span className="text-slate-400 font-normal">(Optional)</span>
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. 40% Merit Scholarship, Corporate Discount, Sponsor Approved"
                          value={customPaymentNote}
                          onChange={(e) => setCustomPaymentNote(e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs py-2.5 px-3 text-slate-800 dark:text-slate-100 font-medium focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                        />
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                          Internal reference note attached to student&apos;s invoice and financial profile.
                        </p>
                      </div>
                    </div>

                    {/* Payment Deadline for Custom Amount */}
                    <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/80">
                      <label className="block font-bold text-slate-800 dark:text-slate-200 text-xs mb-2">
                        Payment Deadline
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-2">
                        {[
                          { key: "7_DAYS", label: "Within 7 Days" },
                          { key: "14_DAYS", label: "Within 14 Days" },
                          { key: "30_DAYS", label: "Within 30 Days" },
                          { key: "CUSTOM", label: "Custom Date" },
                        ].map((preset) => (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => setPaymentDeadlinePreset(preset.key)}
                            className={`p-2.5 rounded-xl border text-xs text-center transition-all cursor-pointer ${
                              paymentDeadlinePreset === preset.key
                                ? "bg-primary/10 text-primary border-primary/40 ring-2 ring-primary/20 font-bold shadow-2xs"
                                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium"
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>

                      {paymentDeadlinePreset === "CUSTOM" && (
                        <div className="mt-2 animate-in fade-in duration-150">
                          <UIDatePicker
                            value={customDeadlineDate}
                            disablePast={true}
                            onChange={(e) => setCustomDeadlineDate(e.target.value)}
                            required={paymentDeadlinePreset === "CUSTOM"}
                            wrapperClassName="w-full sm:w-1/2"
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Payment Deadline Selector (For Full Payment) */}
            {paymentPlanType === "FULL" && (
              <div>
                <label className="block font-bold text-slate-800 dark:text-slate-200 mb-2 text-xs">
                  Payment Deadline
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-2">
                  {[
                    { key: "7_DAYS", label: "Within 7 Days" },
                    { key: "14_DAYS", label: "Within 14 Days" },
                    { key: "30_DAYS", label: "Within 30 Days" },
                    { key: "CUSTOM", label: "Custom Date" },
                  ].map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setPaymentDeadlinePreset(preset.key)}
                      className={`p-2.5 rounded-xl border text-xs text-center transition-all cursor-pointer ${
                        paymentDeadlinePreset === preset.key
                          ? "bg-primary/10 text-primary border-primary/40 ring-2 ring-primary/20 font-bold shadow-2xs"
                          : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium"
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                {paymentDeadlinePreset === "CUSTOM" && (
                  <div className="mt-2 animate-in fade-in duration-150">
                    <UIDatePicker
                      value={customDeadlineDate}
                      disablePast={true}
                      onChange={(e) => setCustomDeadlineDate(e.target.value)}
                      required={paymentDeadlinePreset === "CUSTOM"}
                      wrapperClassName="w-full sm:w-1/2"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Installments Builder Section */}
            {paymentPlanType === "INSTALLMENTS" && (
              <div className="space-y-4 animate-in fade-in duration-150">
                {/* Milestone Schedule Container */}
                <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                        <Layers className="w-4 h-4 text-primary" />
                        <span>Installment Milestone Schedule</span>
                        {selectedCourse && (
                          <span className="text-[11px] font-semibold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
                            Total: {formatCurrency(
                              installments.reduce((sum, inst) => sum + (parseFloat(inst.amount) || 0), 0),
                              courseCurrency
                            )}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Due dates and amounts automatically divide across the course duration ({installments.length} milestone{installments.length > 1 ? "s" : ""}).
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleAutoDistributeInstallments}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-[11px] flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                        title="Recalculate due dates and amounts evenly across the course time period"
                      >
                        <Clock className="w-3.5 h-3.5 text-primary" />
                        <span>Auto-Distribute Dates</span>
                      </button>

                      <button
                        type="button"
                        onClick={addInstallmentRow}
                        className="px-3 py-1.5 rounded-xl bg-primary hover:opacity-90 text-on-primary font-bold text-[11px] flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Installment</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {installments.map((inst) => (
                      <div
                        key={inst.id}
                        className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center shadow-2xs"
                      >
                        <div className="sm:col-span-3">
                          <span className="font-bold text-slate-900 dark:text-white block text-xs">
                            Installment {inst.installmentNo}
                          </span>
                          <input
                            type="text"
                            placeholder="e.g. Month 1 Deposit"
                            className="text-[11px] text-slate-500 dark:text-slate-400 bg-transparent border-0 p-0 focus:outline-none w-full"
                            value={inst.periodLabel}
                            onChange={(e) =>
                              updateInstallment(inst.id, "periodLabel", e.target.value)
                            }
                          />
                        </div>

                      <div className="sm:col-span-4">
                        <div className="flex items-center justify-between mb-1">
                          <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400 dark:text-slate-500">
                            Amount ({currencySymbol})
                          </label>
                          {installmentGapCents !== 0 && (
                            <button
                              type="button"
                              onClick={() => balanceInstallmentToCourseFee(inst.id)}
                              className="text-[10px] text-primary hover:text-primary-dark font-bold hover:underline transition-all cursor-pointer"
                              title="Set this installment's amount so total equals course fee"
                            >
                              Auto-Balance
                            </button>
                          )}
                        </div>
                        <div className="relative flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-[#FAFDFB] dark:bg-slate-800 overflow-hidden focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                          <button
                            type="button"
                            onClick={() => adjustInstallmentAmount(inst.id, -100)}
                            className="px-2.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0 border-r border-slate-200 dark:border-slate-700"
                            title="Decrease amount by 100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="e.g. 250.00"
                            className="w-full bg-transparent border-0 p-2 text-xs font-bold text-center text-slate-900 dark:text-slate-100 focus:outline-none"
                            value={inst.amount}
                            onChange={(e) =>
                              updateInstallment(inst.id, "amount", e.target.value)
                            }
                            required
                          />
                          <button
                            type="button"
                            onClick={() => adjustInstallmentAmount(inst.id, 100)}
                            className="px-2.5 py-2 text-xs font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0 border-l border-slate-200 dark:border-slate-700"
                            title="Increase amount by 100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                        <div className="sm:col-span-4">
                          <label className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400 dark:text-slate-500 mb-1">
                            Due Date
                          </label>
                          <UIDatePicker
                            value={inst.dueDate}
                            disablePast={true}
                            min={startDate || todayStr}
                            onChange={(e) =>
                              updateInstallment(inst.id, "dueDate", e.target.value)
                            }
                            placeholder="YYYY-MM-DD"
                          />
                        </div>

                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={installments.length <= 1}
                            onClick={() => removeInstallmentRow(inst.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                            title="Remove installment"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {feeCents > 0 && (
                  <div
                    role="status"
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 text-xs font-semibold ${
                      installmentGapCents === 0
                        ? "border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300"
                        : "border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {installmentGapCents === 0 ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400 shrink-0" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {installmentGapCents === 0
                          ? "The installments match the course fee exactly"
                          : installmentGapCents > 0
                            ? `${formatMoney(installmentGapCents / 100, currencySymbol)} still to allocate`
                            : `${formatMoney(-installmentGapCents / 100, currencySymbol)} over the course fee`}
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-slate-700 dark:text-slate-300">
                        {formatMoney(installmentTotalCents / 100, currencySymbol)} of {formatMoney(feeCents / 100, currencySymbol)}
                      </span>
                      {installmentGapCents !== 0 && (
                        <button
                          type="button"
                          onClick={autoFixInstallmentGap}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Wand2 className="w-3.5 h-3.5" />
                          <span>Auto-Adjust to Match Course Fee</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Payment Deadline for Initial Installment (Below Milestone Schedule) */}
                <div className="pt-2 border-t border-slate-200/80 dark:border-slate-700/80">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block font-bold text-slate-800 dark:text-slate-200 text-xs">
                      1st Installment / Initial Deposit Deadline
                    </label>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">
                      Date by which student must pay first installment to confirm enrollment
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-2">
                    {[
                      { key: "7_DAYS", label: "Within 7 Days" },
                      { key: "14_DAYS", label: "Within 14 Days" },
                      { key: "30_DAYS", label: "Within 30 Days" },
                      { key: "CUSTOM", label: "Custom Date" },
                    ].map((preset) => (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => setPaymentDeadlinePreset(preset.key)}
                        className={`p-2.5 rounded-xl border text-xs text-center transition-all cursor-pointer ${
                          paymentDeadlinePreset === preset.key
                            ? "bg-primary/10 text-primary border-primary/40 ring-2 ring-primary/20 font-bold shadow-2xs"
                            : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white font-medium"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {paymentDeadlinePreset === "CUSTOM" && (
                    <div className="mt-2 animate-in fade-in duration-150">
                      <UIDatePicker
                        value={customDeadlineDate}
                        disablePast={true}
                        onChange={(e) => setCustomDeadlineDate(e.target.value)}
                        required={paymentDeadlinePreset === "CUSTOM"}
                        wrapperClassName="w-full sm:w-1/2"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ==================================================================== */}
        {/* ACTIONS & SUBMISSION */}
        {/* ==================================================================== */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3">
          <Link
            href="/admin/students"
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors text-center cursor-pointer shadow-2xs"
          >
            Cancel & Return
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-primary hover:opacity-90 text-on-primary text-xs font-bold transition-all shadow-xs hover:shadow flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Registering Student...</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>Submit & Enroll Student</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* ========================================================= */}
      {/* PAYMENT PLAN SCOPE CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {showScopeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 max-w-lg w-full overflow-hidden text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shadow-xs">
                  <SlidersHorizontal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    Payment Plan Scope
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {selectedCourse?.courseName || "Individual Student Enrollment"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowScopeModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-800/50 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  You customized the standard payment terms for this course. How would you like to apply these changes?
                </p>
              </div>

              <div className="space-y-3">
                {/* Option 1: Apply for this student only */}
                <label
                  onClick={() => setPaymentScopeOption("THIS_STUDENT_ONLY")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                    paymentScopeOption === "THIS_STUDENT_ONLY"
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <input
                    type="radio"
                    name="scopeOption"
                    checked={paymentScopeOption === "THIS_STUDENT_ONLY"}
                    onChange={() => setPaymentScopeOption("THIS_STUDENT_ONLY")}
                    className="accent-primary mt-1"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-xs text-slate-900 dark:text-white block">
                      Apply for this student only
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-relaxed">
                      The customized fee and schedule will be saved exclusively for {fullName || "this candidate"}. Standard course defaults remain unchanged.
                    </span>
                  </div>
                </label>

                {/* Option 2: Apply for all future individual students */}
                <label
                  onClick={() => setPaymentScopeOption("ALL_FUTURE_INDIVIDUAL_STUDENTS")}
                  className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-start gap-3.5 ${
                    paymentScopeOption === "ALL_FUTURE_INDIVIDUAL_STUDENTS"
                      ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900"
                  }`}
                >
                  <input
                    type="radio"
                    name="scopeOption"
                    checked={paymentScopeOption === "ALL_FUTURE_INDIVIDUAL_STUDENTS"}
                    onChange={() => setPaymentScopeOption("ALL_FUTURE_INDIVIDUAL_STUDENTS")}
                    className="accent-primary mt-1"
                  />
                  <div className="flex-1">
                    <span className="font-bold text-xs text-slate-900 dark:text-white block">
                      Apply for all future individual students in this course
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block leading-relaxed">
                      Sets this payment structure as the default for upcoming individual registrations in <strong className="text-slate-700 dark:text-slate-300">{selectedCourse?.courseName}</strong>{courseCurrency ? ` (${courseCurrency})` : ""}. Existing/past student records are not affected.
                    </span>
                  </div>
                </label>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowScopeModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => executeRegistration(paymentScopeOption)}
                className="px-5 py-2 rounded-xl bg-primary hover:opacity-90 text-on-primary text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <span>Enrolling...</span>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Confirm & Enroll</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* SUCCESS CREDENTIALS & ONBOARDING MODAL */}
      {/* ========================================================= */}

      {successModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 max-w-md w-full p-6 sm:p-7 relative text-slate-800 dark:text-slate-100 animate-in zoom-in-95 duration-200">
            {/* Success Icon */}
            <div className="flex flex-col items-center text-center mb-5">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3 shadow-inner border border-primary/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Student Account Created!</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                Welcome onboarding email with sign-in credentials has been dispatched to the candidate.
              </p>
            </div>

            {/* Credentials Card */}
            <div className="bg-slate-50 dark:bg-slate-800/80 border border-slate-200/90 dark:border-slate-700 rounded-2xl p-4 mb-5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Candidate Name</span>
                <span className="font-bold text-slate-900 dark:text-white">{successModalData.fullName}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Student ID</span>
                <span className="font-mono font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">{successModalData.studentCode}</span>
              </div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-200/60 dark:border-slate-700/60">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Sign-in Email</span>
                <span className="font-mono font-bold text-slate-900 dark:text-white">{successModalData.email}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Initial Password</span>
                <span className="font-mono font-bold text-primary bg-white dark:bg-slate-900 border border-primary/20 px-2 py-0.5 rounded-md select-all">{successModalData.password}</span>
              </div>
            </div>

            {successModalData.planNote && (
              <p
                className={`mb-5 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                  successModalData.planNote.saved
                    ? "border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-950/40 text-green-800 dark:text-green-300"
                    : "border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300"
                }`}
              >
                {successModalData.planNote.saved ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{successModalData.planNote.text}</span>
              </p>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={async () => {
                  setSuccessModalData(null);
                  setFullName("");
                  setEmail("");
                  setPhone("");
                  setDob("");
                  setAddress("");
                  setPassword(generateRandomPassword());
                  try {
                    const nextCode = await fetchNextStudentCode();
                    setStudentCode(nextCode || getFallbackSequentialCode());
                  } catch {
                    setStudentCode(getFallbackSequentialCode());
                  }
                }}
                className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors text-center cursor-pointer"
              >
                Register Another
              </button>
              <Link
                href="/admin/students"
                className="w-full py-2.5 px-3 rounded-xl bg-primary hover:opacity-90 text-on-primary text-xs font-bold transition-all text-center cursor-pointer flex items-center justify-center shadow-xs"
              >
                Go to Students &rarr;
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
