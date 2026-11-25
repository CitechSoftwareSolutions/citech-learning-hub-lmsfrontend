"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  fetchStudents,
  fetchCoursesAndBatches,
  updateStudent,
  deleteStudent,
  bulkDeleteStudents,
  bulkUpdateStudentStatus,
  StudentRecord,
  StudentPagination,
  CourseWithBatches,
} from "@/lib/student-api";
import { useSystemDateFormat } from "@/lib/date-utils";
import { getPaymentStanding } from "@/lib/payment-standing";
import { formatCurrency } from "@/utils/currency";
import { UISelect } from "@/components/common/UISelect";
import { UIDatePicker } from "@/components/common/UIDatePicker";
import { LearningLoader } from "@/components/common/LearningLoader";
import {
  UserCheck,
  Search,
  Plus,
  Mail,
  Phone,
  Layers,
  BookOpen,
  Edit2,
  Eye,
  X,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MapPin,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Filter,
  RefreshCw,
  CheckSquare,
  Square,
  MinusSquare,
  Shield,
  Users,
  Globe,
  AlertTriangle,
  Clock,
} from "lucide-react";

export default function AdminStudentsListPage() {
  const { formatDate } = useSystemDateFormat();
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [courses, setCourses] = useState<CourseWithBatches[]>([]);
  const [pagination, setPagination] = useState<StudentPagination>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);

  // Filters & Search with 250ms debounce
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  // When the list was last loaded, to tell who is overdue right now
  const [loadedAt, setLoadedAt] = useState(() => Date.now());
  const [courseFilter, setCourseFilter] = useState("");
  const [batchFilter, setBatchFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");

  // Bulk selection states
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);

  // Modals
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<StudentRecord | null>(null);

  // Form states
  const [editFormData, setEditFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    dob: "",
    address: "",
    status: "ACTIVE",
  });

  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 4000);
  };

  // Debounce search input to make typing immediate without race conditions or latency
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPagination((p) => ({ ...p, page: 1 }));
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load available courses and batches for dropdowns
  useEffect(() => {
    async function loadFilterOptions() {
      try {
        const data = await fetchCoursesAndBatches();
        setCourses(data);
      } catch (e) {
        console.warn("Could not load course/batch filter options:", e);
      }
    }
    loadFilterOptions();
  }, []);

  // Compute available batches based on selected course
  const availableBatches = React.useMemo(() => {
    if (!courseFilter) {
      return courses.flatMap((c) => c.batches || []);
    }
    const selected = courses.find((c) => String(c.courseId) === String(courseFilter));
    return selected?.batches || [];
  }, [courses, courseFilter]);

  // Load students from database (with support for silent background revalidation)
  const loadStudents = useCallback(async (silent = false) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      setLoadError(null);
      const res = await fetchStudents({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        registrationSource: sourceFilter || undefined,
        courseId: courseFilter || undefined,
        batchId: batchFilter || undefined,
        page: pagination.page,
        limit: pagination.limit,
      });
      setStudents(res.students || []);
      setLoadedAt(Date.now());
      if (res.pagination) {
        setPagination(res.pagination);
      }
    } catch (err: any) {
      if (!silent) {
        const errMsg = err.message || "Could not load students";
        setLoadError(errMsg);
        showToast("error", errMsg);
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [search, statusFilter, sourceFilter, courseFilter, batchFilter, pagination.page, pagination.limit]);

  // Initial & Dependency-based load
  useEffect(() => {
    loadStudents(false);
  }, [loadStudents]);

  // Silent Auto-Refresh: window focus, tab visibility change, and 30s background heartbeat
  useEffect(() => {
    const handleFocus = () => {
      loadStudents(true);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadStudents(true);
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const intervalId = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadStudents(true);
      }
    }, 30000);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      clearInterval(intervalId);
    };
  }, [loadStudents]);

  // Selection helpers
  const isAllSelected =
    students.length > 0 && students.every((s) => selectedStudentIds.includes(s.studentId));
  const isSomeSelected =
    students.some((s) => selectedStudentIds.includes(s.studentId)) && !isAllSelected;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      const currentPageIds = students.map((s) => s.studentId);
      setSelectedStudentIds((prev) => prev.filter((id) => !currentPageIds.includes(id)));
    } else {
      const currentPageIds = students.map((s) => s.studentId);
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...currentPageIds])));
    }
  };

  const handleToggleSelectStudent = (studentId: number) => {
    setSelectedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleClearSelection = () => {
    setSelectedStudentIds([]);
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedStudentIds.length === 0) return;
    try {
      setActionLoading(true);
      const res = await bulkDeleteStudents(selectedStudentIds);
      showToast("success", `Successfully deleted ${res?.count || selectedStudentIds.length} student(s)`);
      setSelectedStudentIds([]);
      setBulkDeleteModalOpen(false);
      loadStudents(true);
    } catch (err: any) {
      showToast("error", err.message || "Failed to bulk delete students");
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkStatusChange = async (newStatus: string) => {
    if (selectedStudentIds.length === 0) return;
    try {
      setActionLoading(true);
      const res = await bulkUpdateStudentStatus(selectedStudentIds, newStatus);
      showToast(
        "success",
        `Updated status to ${newStatus} for ${res?.count || selectedStudentIds.length} student(s)`
      );
      setSelectedStudentIds([]);
      loadStudents(true);
    } catch (err: any) {
      showToast("error", err.message || "Failed to update student status");
    } finally {
      setActionLoading(false);
    }
  };

  // Reset batch filter if it's no longer valid for selected course
  const handleCourseFilterChange = (newCourseId: string) => {
    setCourseFilter(newCourseId);
    setBatchFilter("");
    setPagination((p) => ({ ...p, page: 1 }));
  };

  // Clear all filters
  const handleClearFilters = () => {
    setSearch("");
    setSearchInput("");
    setStatusFilter("");
    setCourseFilter("");
    setBatchFilter("");
    setSourceFilter("");
    setPagination((p) => ({ ...p, page: 1 }));
  };

  const overdueOnPage = students.filter((s) => getPaymentStanding(s.enrollments, loadedAt).state === "OVERDUE").length;

  const hasActiveFilters = Boolean(search || statusFilter || courseFilter || batchFilter || sourceFilter);

  // Open Edit Modal
  const handleOpenEditModal = (student: StudentRecord) => {
    setSelectedStudent(student);
    setEditFormData({
      fullName: student.user?.fullName || "",
      email: student.user?.email || "",
      phone: student.user?.phone || "",
      dob: student.dob ? new Date(student.dob).toISOString().split("T")[0] : "",
      address: student.address || "",
      status: student.user?.status || "ACTIVE",
    });
    setEditModalOpen(true);
  };

  // Handle Edit Submit
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    try {
      setActionLoading(true);
      await updateStudent(selectedStudent.studentId, editFormData);
      showToast("success", "Student profile updated successfully");
      setEditModalOpen(false);
      loadStudents(true);
    } catch (err: any) {
      showToast("error", err.message || "Failed to update student");
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Delete Submit
  const handleDeleteSubmit = async () => {
    if (!selectedStudent) return;

    try {
      setActionLoading(true);
      await deleteStudent(selectedStudent.studentId);
      showToast("success", `Student ${selectedStudent.user?.fullName} deleted successfully`);
      setDeleteModalOpen(false);
      loadStudents(true);
    } catch (err: any) {
      showToast("error", err.message || "Failed to delete student");
    } finally {
      setActionLoading(false);
    }
  };

  // Status Badge Helper
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-primary/10 text-primary border-primary/20";
      case "PENDING":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "INACTIVE":
      default:
        return "bg-rose-50 text-rose-700 border-rose-200";
    }
  };

  return (
    <div className="space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-semibold ${
              toast.type === "success"
                ? "bg-slate-900 text-white border-slate-800"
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

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <Users className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Student Directory
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            View and manage students, cohort allocations, payment plans, and student profiles.
          </p>

          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              Total: {pagination.total}
            </span>
            {overdueOnPage > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-900/60">
                {overdueOnPage} payment overdue on this page
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <Link
            href="/admin/students/new"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-semibold shadow-xs cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Student</span>
          </Link>
        </div>
      </div>

      {/* Search & 2-Way Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs space-y-3 transition-colors">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* 1. Search */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Search by name, STU code, email, phone..."
              className="w-full bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-xl text-xs py-2.5 pl-9 pr-8 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-2xs transition-colors"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            {searchInput && (
              <button
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setPagination((p) => ({ ...p, page: 1 }));
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md cursor-pointer"
                title="Clear Search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* 2. Course Filter */}
          <div>
            <UISelect
              value={courseFilter}
              placeholder="Select Course"
              onChange={(e) => handleCourseFilterChange(e.target.value)}
            >
              <option value="">All Courses</option>
              {courses.map((c) => (
                <option key={c.courseId} value={c.courseId}>
                  {c.courseName}
                </option>
              ))}
            </UISelect>
          </div>

          {/* 3. Batch Filter */}
          <div>
            <UISelect
              value={batchFilter}
              placeholder="Select Batch"
              onChange={(e) => {
                setBatchFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
            >
              <option value="">All Batches</option>
              {availableBatches.map((b) => (
                <option key={b.batchId} value={b.batchId}>
                  {b.batchName}
                </option>
              ))}
            </UISelect>
          </div>

          {/* 4. Registration Source Filter */}
          <div>
            <UISelect
              value={sourceFilter}
              placeholder="Registration Method"
              onChange={(e) => {
                setSourceFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
            >
              <option value="">All Registration Methods</option>
              <option value="SELF_REGISTERED">Self-Registered</option>
              <option value="ADMIN_MANUAL">By Admin</option>
            </UISelect>
          </div>

          {/* 5. Status Filter */}
          <div>
            <UISelect
              value={statusFilter}
              placeholder="Select Status"
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPagination((p) => ({ ...p, page: 1 }));
              }}
            >
              <option value="">All Account Statuses</option>
              <option value="ACTIVE">ACTIVE — Full Access</option>
              <option value="INACTIVE">INACTIVE — Suspended</option>
              <option value="PENDING">PENDING — Awaiting Review</option>
            </UISelect>
          </div>
        </div>

        {/* Active Filter Chips & Reset */}
        {hasActiveFilters && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold flex items-center gap-1 text-slate-600 dark:text-slate-300">
                <Filter className="w-3.5 h-3.5" /> Active Filters:
              </span>
              {search && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium border border-slate-200 dark:border-slate-700">
                  Search: &quot;{search}&quot;
                  <button
                    onClick={() => {
                      setSearchInput("");
                      setSearch("");
                    }}
                    className="hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {courseFilter && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-medium border border-primary/20">
                  Course: {courses.find((c) => String(c.courseId) === String(courseFilter))?.courseName || courseFilter}
                  <button onClick={() => handleCourseFilterChange("")} className="hover:text-rose-600 dark:hover:text-rose-400">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {batchFilter && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-medium border border-primary/20">
                  Batch: {availableBatches.find((b) => String(b.batchId) === String(batchFilter))?.batchName || batchFilter}
                  <button onClick={() => setBatchFilter("")} className="hover:text-rose-600 dark:hover:text-rose-400">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {sourceFilter && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 text-[11px] font-medium border border-violet-200 dark:border-violet-800">
                  Method: {sourceFilter === "ADMIN_MANUAL" ? "By Admin" : "Self-Registered"}
                  <button onClick={() => setSourceFilter("")} className="hover:text-rose-600 dark:hover:text-rose-400">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
              {statusFilter && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium border border-slate-200 dark:border-slate-700">
                  Status: {statusFilter}
                  <button onClick={() => setStatusFilter("")} className="hover:text-rose-600 dark:hover:text-rose-400">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>

            <button
              onClick={handleClearFilters}
              className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-semibold cursor-pointer"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Bulk Action Bar when 1 or more items selected */}
      {selectedStudentIds.length > 0 && (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl px-4 py-3 shadow-2xs border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-slate-800 dark:text-slate-100 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary font-black text-xs flex items-center justify-center border border-primary/20">
              {selectedStudentIds.length}
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {selectedStudentIds.length === 1
                ? "1 student selected"
                : `${selectedStudentIds.length} students selected`}
            </span>
            <button
              type="button"
              onClick={handleClearSelection}
              className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white font-semibold px-2 py-0.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Deselect All
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Status Changers */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Set Status:</span>
              <div className="inline-flex p-1 bg-slate-100/90 dark:bg-slate-800 rounded-xl gap-0.5 border border-slate-200/60 dark:border-slate-700">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkStatusChange("ACTIVE")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-primary hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Active
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkStatusChange("INACTIVE")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Inactive
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkStatusChange("PENDING")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Pending
                </button>
              </div>
            </div>

            {/* Bulk Delete */}
            <button
              type="button"
              disabled={actionLoading}
              onClick={() => setBulkDeleteModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete ({selectedStudentIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Students Data Table Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
        {loading ? (
          <div className="p-16 text-center space-y-3 flex items-center justify-center">
            <LearningLoader
              size={56}
              speed={2.2}
              text="Loading Student Directory..."
            />
          </div>
        ) : loadError ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto border border-rose-100 dark:border-rose-900">
              <AlertCircle className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Failed to load student directory</h3>
            <p className="text-xs text-rose-600 dark:text-rose-400 max-w-sm mx-auto font-medium">
              {loadError}
            </p>
            <div className="pt-2 flex items-center justify-center gap-2.5">
              <button
                onClick={() => loadStudents()}
                className="px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
              >
                Retry Loading
              </button>
            </div>
          </div>
        ) : students.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
              <UserCheck className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              {hasActiveFilters ? "No matching students found" : "No student records found"}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
              {hasActiveFilters
                ? "Try adjusting your search query, selected course, or status filter."
                : "No students are currently registered in the system."}
            </p>
            {hasActiveFilters && (
              <div className="pt-2">
                <button
                  onClick={handleClearFilters}
                  className="px-3.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-xl transition-all cursor-pointer border border-slate-200 dark:border-slate-700"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[880px] text-left text-xs border-collapse">
              <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isSomeSelected;
                      }}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary focus:ring-primary cursor-pointer accent-primary"
                      aria-label="Select all students on page"
                    />
                  </th>
                  <th className="py-3 px-3 w-28 whitespace-nowrap">Student ID</th>
                  <th className="py-3 px-3 min-w-[180px]">Student Profile</th>
                  <th className="py-3 px-3 min-w-[180px]">Contact Info</th>
                  <th className="py-3 px-3 min-w-[180px]">Course & Cohort Batch</th>
                  <th className="py-3 px-3 min-w-[145px] whitespace-nowrap">Registration Source</th>
                  <th className="py-3 px-3 min-w-[150px] whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 w-28 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {students.map((student) => {
                  const firstEnrollment = student.enrollments?.[0];
                  const batch = firstEnrollment?.batch;
                  const standing = getPaymentStanding(student.enrollments, loadedAt);
                  const isSelected = selectedStudentIds.includes(student.studentId);
                  const initials = student.user?.fullName
                    ? student.user.fullName
                        .split(" ")
                        .map((n) => n[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()
                    : "ST";

                  return (
                    <tr
                      key={student.studentId}
                      className={`transition-colors ${
                        isSelected
                          ? "bg-primary/10 dark:bg-primary/20"
                          : standing.state === "OVERDUE"
                            ? "bg-rose-50/60 dark:bg-rose-950/15 hover:bg-rose-50 dark:hover:bg-rose-950/25 shadow-[inset_3px_0_0_0_rgb(244_63_94)]"
                            : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectStudent(student.studentId)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary focus:ring-primary cursor-pointer accent-primary"
                          aria-label={`Select student ${student.user?.fullName}`}
                        />
                      </td>

                      {/* Student ID */}
                      <td className="py-3 px-3 font-mono font-bold text-primary whitespace-nowrap">
                        {student.studentCode || `STU-${student.studentId}`}
                      </td>

                      {/* Student Profile */}
                      <td className="py-3 px-3">
                        <div className="min-w-0">
                          <span className="font-bold text-slate-900 dark:text-white block truncate max-w-[200px]">
                            {student.user?.fullName || "Student"}
                          </span>
                          {student.address && (
                            <span
                              className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 mt-0.5 truncate max-w-[200px]"
                              title={student.address}
                            >
                              <MapPin className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                              <span className="truncate">{student.address}</span>
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3 px-3">
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                            <Mail className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                            <span className="truncate max-w-[180px]" title={student.user?.email || ""}>{student.user?.email}</span>
                          </div>
                          {student.user?.phone && (
                            <div className="flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-[11px]">
                              <Phone className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                              <span className="truncate max-w-[180px]">{student.user?.phone}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Course & Batch */}
                      <td className="py-3 px-3">
                        {batch ? (
                          <div className="min-w-0 space-y-0.5">
                            {batch.course && (
                              <div className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                                <BookOpen className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span className="truncate max-w-[200px]" title={batch.course.courseName}>{batch.course.courseName}</span>
                              </div>
                            )}
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                              <Layers className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                              <span className="truncate max-w-[200px]" title={batch.batchName}>{batch.batchName}</span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-500 italic">No active enrollment</span>
                        )}
                      </td>

                      {/* Registration Source */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {student.registrationSource === "ADMIN_MANUAL" ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-violet-200 dark:border-violet-800/60 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 shadow-2xs">
                            By Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-brand-200 dark:border-brand-800/60 bg-brand-50 dark:bg-brand-950/40 text-brand-700 dark:text-brand-300 shadow-2xs">
                            Self Registered
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${getStatusBadge(
                            student.user?.status || "ACTIVE"
                          )}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-current opacity-70" />
                          {student.user?.status || "ACTIVE"}
                        </span>
                        {standing.state === "OVERDUE" && (
                          <Link
                            href={`/admin/students/${student.studentId}/edit#payment-schedule`}
                            title={`${standing.overdueCount} installment${standing.overdueCount === 1 ? "" : "s"} overdue since ${formatDate(standing.overdueSince)}. The student is locked out of the LMS. Click to reopen with an extension.`}
                            className="mt-1.5 flex w-fit items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-rose-300 dark:border-rose-800 bg-rose-100 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-200 dark:hover:bg-rose-900/50 transition-colors"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            Overdue · {formatCurrency(standing.overdueAmount, standing.currencyCode)}
                          </Link>
                        )}
                        {standing.state === "EXTENDED" && (
                          <span
                            title={`An admin extended this student's payment deadline to ${formatDate(standing.extendedUntil)}`}
                            className="mt-1.5 flex w-fit items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-amber-300 dark:border-amber-800 bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300"
                          >
                            <Clock className="w-3 h-3" />
                            Extended to {formatDate(standing.extendedUntil)}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                          {/* View */}
                          <Link
                            href={`/admin/students/${student.studentId}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer inline-flex items-center justify-center"
                            title="View Student Profile"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>

                          {/* Edit */}
                          <Link
                            href={`/admin/students/${student.studentId}/edit`}
                            className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center justify-center"
                            title="Edit Student Details"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Link>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedStudent(student);
                              setDeleteModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 dark:text-slate-500 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer inline-flex items-center justify-center"
                            title="Delete Student"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400 transition-colors">
          <div>
            Showing page <span className="font-bold text-slate-900 dark:text-white">{pagination.page}</span> of{" "}
            <span className="font-bold text-slate-900 dark:text-white">{pagination.totalPages || 1}</span> (Total{" "}
            <span className="font-bold text-slate-900 dark:text-white">{pagination.total}</span> students)
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={!pagination.hasPrevPage}
              onClick={() => setPagination((p) => ({ ...p, page: p.page - 1 }))}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <button
              disabled={!pagination.hasNextPage}
              onClick={() => setPagination((p) => ({ ...p, page: p.page + 1 }))}
              className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Next</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* EDIT STUDENT MODAL */}
      {/* ========================================================= */}
      {editModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <h3 className="text-sm font-bold text-slate-900">
                Edit Profile — {selectedStudent.studentCode || `STU-${selectedStudent.studentId}`}
              </h3>
              <button
                onClick={() => setEditModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  value={editFormData.fullName}
                  onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                    required
                  />
                </div>
                <div className="flex-1">
                  <UISelect
                    label="Account Status"
                    value={editFormData.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                    <option value="PENDING">PENDING</option>
                  </UISelect>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1 text-xs">Phone</label>
                  <input
                    type="tel"
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 px-3 text-xs text-slate-800 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    value={editFormData.phone}
                    onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <UIDatePicker
                    label="Date of Birth"
                    value={editFormData.dob}
                    disableFuture={true}
                    onChange={(e) => setEditFormData({ ...editFormData, dob: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                  value={editFormData.address}
                  onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl bg-primary hover:opacity-90 text-on-primary font-bold cursor-pointer disabled:opacity-50 transition-all shadow-xs"
                >
                  {actionLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DELETE CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {deleteModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 sm:p-7 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">Delete Student Account?</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedStudent.user?.fullName} ({selectedStudent.studentCode || `STU-${selectedStudent.studentId}`})</p>
              </div>
            </div>

            <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-200 text-xs leading-relaxed">
              <p className="font-bold text-rose-800 dark:text-rose-300 mb-1">Confirm Permanent Deletion</p>
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to delete student{" "}
                <span className="font-bold text-slate-900 dark:text-white">{selectedStudent.user?.fullName}</span>? All enrolled courses, cohort batches, progress records, and login credentials will be permanently removed.
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteSubmit}
                disabled={actionLoading}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-900/15 cursor-pointer disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {actionLoading ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* VIEW DETAILS MODAL */}
      {/* ========================================================= */}
      {viewModalOpen && selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">{selectedStudent.user?.fullName}</h3>
                <p className="text-xs font-mono font-semibold text-primary">
                  {selectedStudent.studentCode || `STU-${selectedStudent.studentId}`}
                </p>
              </div>
              <button
                onClick={() => setViewModalOpen(false)}
                className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span className="font-semibold">{selectedStudent.user?.email}</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span>{selectedStudent.user?.phone || "No phone provided"}</span>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                <span>
                  DOB: {formatDate(selectedStudent.dob)}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 dark:text-slate-500 mt-0.5" />
                <span>{selectedStudent.address || "No address provided"}</span>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-slate-100 dark:border-slate-800 text-xs">
                {selectedStudent.registrationSource === "ADMIN_MANUAL" ? (
                  <span className="inline-flex items-center text-violet-700 dark:text-violet-300 font-semibold">
                    Registration Method: By Admin
                  </span>
                ) : (
                  <span className="inline-flex items-center text-brand-700 dark:text-brand-300 font-semibold">
                    Registration Method: Self-Registered
                  </span>
                )}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-2">
              <Link
                href={`/admin/students/${selectedStudent.studentId}`}
                className="px-4 py-2 rounded-xl bg-primary hover:opacity-90 text-on-primary text-xs font-semibold cursor-pointer transition-all shadow-xs"
              >
                Open Full Profile
              </Link>
              <button
                onClick={() => setViewModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* BULK DELETE CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {bulkDeleteModalOpen && selectedStudentIds.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 sm:p-7 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Delete {selectedStudentIds.length} Student Accounts?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Permanent removal of selected student accounts
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-200 text-xs leading-relaxed space-y-1">
              <p className="font-bold text-rose-800 dark:text-rose-300">Warning: Permanent Bulk Action</p>
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to permanently delete{" "}
                <span className="font-bold text-slate-900 dark:text-white">{selectedStudentIds.length} selected students</span>? All their cohort enrollments, course records, and login credentials will be removed.
              </p>
            </div>

            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setBulkDeleteModalOpen(false)}
                disabled={actionLoading}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                disabled={actionLoading}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-md shadow-rose-900/15 cursor-pointer disabled:opacity-50 transition-all flex items-center gap-2"
              >
                {actionLoading ? "Deleting..." : `Confirm Delete (${selectedStudentIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
