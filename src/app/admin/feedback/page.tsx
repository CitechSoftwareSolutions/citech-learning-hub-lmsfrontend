"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  MessageSquare,
  Search,
  Filter,
  Star,
  Loader2,
  BookOpen,
  Video,
  HelpCircle,
  Shield,
  CheckCircle2,
  Clock,
  ChevronRight,
  Archive,
  ArrowUpDown,
  Trash2,
  AlertCircle,
  X,
} from "lucide-react";
import {
  StudentFeedbackItem,
  FeedbackStats,
  FeedbackType,
  FeedbackStatus,
  fetchAdminFeedbacks,
  fetchAdminFeedbackStats,
  bulkDeleteFeedback,
  bulkUpdateFeedbackStatus,
} from "@/lib/feedback-api";
import { UISelect } from "@/components/common/UISelect";
import { LearningLoader } from "@/components/common/LearningLoader";

export default function AdminFeedbackPage() {
  const router = useRouter();
  const [feedbacks, setFeedbacks] = useState<StudentFeedbackItem[]>([]);
  const [stats, setStats] = useState<FeedbackStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [ratingFilter, setRatingFilter] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Bulk selection states
  const [selectedFeedbackIds, setSelectedFeedbackIds] = useState<number[]>([]);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [listRes, statsRes] = await Promise.all([
        fetchAdminFeedbacks({
          status: statusFilter,
          feedbackType: typeFilter,
          rating: ratingFilter,
          search,
          page,
          limit: 15,
        }),
        fetchAdminFeedbackStats(),
      ]);

      setFeedbacks(listRes.items);
      setTotalPages(listRes.totalPages);
      setTotalCount(listRes.total);
      setStats(statsRes);
    } catch (err) {
      console.error("Failed to load admin feedback:", err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, typeFilter, ratingFilter, search, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const handleRowClick = (item: StudentFeedbackItem) => {
    router.push(`/admin/feedback/${item.feedbackId}`);
  };

  // Bulk Selection helpers
  const isAllSelected =
    feedbacks.length > 0 && feedbacks.every((f) => selectedFeedbackIds.includes(f.feedbackId));
  const isSomeSelected =
    feedbacks.some((f) => selectedFeedbackIds.includes(f.feedbackId)) && !isAllSelected;

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      const currentPageIds = feedbacks.map((f) => f.feedbackId);
      setSelectedFeedbackIds((prev) => prev.filter((id) => !currentPageIds.includes(id)));
    } else {
      const currentPageIds = feedbacks.map((f) => f.feedbackId);
      setSelectedFeedbackIds((prev) => Array.from(new Set([...prev, ...currentPageIds])));
    }
  };

  const handleToggleSelectFeedback = (feedbackId: number) => {
    setSelectedFeedbackIds((prev) =>
      prev.includes(feedbackId) ? prev.filter((id) => id !== feedbackId) : [...prev, feedbackId]
    );
  };

  const handleClearSelection = () => {
    setSelectedFeedbackIds([]);
  };

  const handleBulkStatusChange = async (newStatus: FeedbackStatus) => {
    if (selectedFeedbackIds.length === 0) return;
    try {
      setActionLoading(true);
      const res = await bulkUpdateFeedbackStatus(selectedFeedbackIds, newStatus);
      showToast(
        `Updated status to ${newStatus} for ${res?.count || selectedFeedbackIds.length} feedback record(s)`
      );
      setSelectedFeedbackIds([]);
      loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to update feedback status");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedFeedbackIds.length === 0) return;
    try {
      setActionLoading(true);
      const res = await bulkDeleteFeedback(selectedFeedbackIds);
      showToast(
        `Successfully deleted ${res?.count || selectedFeedbackIds.length} feedback record(s)`
      );
      setSelectedFeedbackIds([]);
      setBulkDeleteModalOpen(false);
      loadData();
    } catch (err: any) {
      showToast(err.message || "Failed to bulk delete feedback records");
    } finally {
      setActionLoading(false);
    }
  };

  const getTypeIcon = (type: FeedbackType) => {
    switch (type) {
      case "COURSE":
        return <BookOpen className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />;
      case "LECTURE":
        return <Video className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />;
      case "QUIZ":
        return <HelpCircle className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400 shrink-0" />;
      default:
        return <MessageSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />;
    }
  };

  const getStatusBadge = (status: FeedbackStatus) => {
    switch (status) {
      case "RESOLVED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/80">
            <CheckCircle2 className="w-3 h-3 text-brand-600 dark:text-brand-400" />
            Resolved
          </span>
        );
      case "REVIEWED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800/80">
            <Clock className="w-3 h-3 text-sky-600 dark:text-sky-400" />
            Reviewed
          </span>
        );
      case "ARCHIVED":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            <Archive className="w-3 h-3 text-slate-400" />
            Archived
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80">
            <Clock className="w-3 h-3 text-amber-500" />
            Pending
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-brand-800 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-top duration-200">
          <CheckCircle2 className="w-4 h-4 text-brand-300" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Feedback Management
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Track student satisfaction ratings, evaluate course and lecture quality, and respond directly to student queries.
          </p>

          {stats && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {stats.totalCount}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-900/60">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Pending: {stats.pendingCount}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-900/60">
                <span className="w-1.5 h-1.5 rounded-full bg-sky-500" />
                Reviewed: {stats.reviewedCount}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/10 dark:bg-primary/20 text-primary dark:text-brand-300 border border-primary/20 dark:border-primary/40">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Resolved: {stats.resolvedCount}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Total Submissions
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-sans">
              {stats?.totalCount ?? 0}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">evaluations</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Average Rating
          </span>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-sans">
              {stats?.averageRating ?? "5.0"}
            </span>
            <div className="flex items-center text-amber-400">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">out of 5.0</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Pending Action
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-amber-600 dark:text-amber-400 font-sans">
              {stats?.pendingCount ?? 0}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">awaiting review</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Resolved Feedback
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-brand-600 dark:text-brand-400 font-sans">
              {stats?.resolvedCount ?? 0}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">addressed</span>
          </div>
        </div>
      </div>

      {/* Filter and Control Bar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by student, course, or keyword..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500"
            />
          </div>

          {/* Type & Rating Dropdowns */}
          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            <div className="w-44">
              <UISelect
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: "All Types" },
                  { value: "COURSE", label: "Courses" },
                  { value: "LECTURE", label: "Lectures" },
                  { value: "QUIZ", label: "Quizzes & Exams" },
                  { value: "GENERAL", label: "General Platform" },
                ]}
              />
            </div>

            <div className="w-36">
              <UISelect
                value={ratingFilter}
                onChange={(e) => {
                  setRatingFilter(e.target.value);
                  setPage(1);
                }}
                options={[
                  { value: "ALL", label: "All Ratings" },
                  { value: "5", label: "5 Stars" },
                  { value: "4", label: "4 Stars" },
                  { value: "3", label: "3 Stars" },
                  { value: "2", label: "2 Stars" },
                  { value: "1", label: "1 Star" },
                ]}
              />
            </div>
          </div>
        </div>

        {/* Status Tabs */}
        <div className="flex border-t border-slate-100 dark:border-slate-800 pt-3 overflow-x-auto gap-2">
          {[
            { id: "ALL", label: "All Submissions", count: stats?.totalCount },
            { id: "PENDING", label: "Pending", count: stats?.pendingCount },
            { id: "REVIEWED", label: "Reviewed", count: stats?.reviewedCount },
            { id: "RESOLVED", label: "Resolved", count: stats?.resolvedCount },
            { id: "ARCHIVED", label: "Archived", count: stats?.archivedCount },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? "bg-primary/10 text-primary border border-primary/25 dark:bg-primary/20 dark:text-brand-300 dark:border-primary/40 shadow-2xs"
                  : "border border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                  statusFilter === tab.id
                    ? "bg-primary/20 text-primary dark:bg-primary/40 dark:text-brand-200"
                    : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar when 1 or more items selected */}
      {selectedFeedbackIds.length > 0 && (
        <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur-md rounded-2xl px-4 py-3 shadow-2xs border border-slate-200/90 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-slate-800 dark:text-slate-100 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-3">
            <span className="w-6 h-6 rounded-lg bg-primary/10 text-primary font-black text-xs flex items-center justify-center border border-primary/20">
              {selectedFeedbackIds.length}
            </span>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {selectedFeedbackIds.length === 1
                ? "1 feedback selected"
                : `${selectedFeedbackIds.length} feedbacks selected`}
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
                  onClick={() => handleBulkStatusChange("PENDING")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Pending
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkStatusChange("REVIEWED")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-sky-700 dark:hover:text-sky-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Reviewed
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkStatusChange("RESOLVED")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-brand-700 dark:hover:text-brand-400 hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Resolved
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleBulkStatusChange("ARCHIVED")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white dark:hover:bg-slate-700 hover:shadow-2xs transition-all cursor-pointer disabled:opacity-50"
                >
                  Archived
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
              <span>Delete ({selectedFeedbackIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Data Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-14 flex items-center justify-center">
            <LearningLoader
              size={52}
              speed={2.2}
              text="Loading Student Feedback Records..."
            />
          </div>
        ) : feedbacks.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
            <p className="font-bold text-slate-700 dark:text-slate-300">No feedback matching your filters.</p>
            <p className="text-[11px] text-slate-400 mt-1">Try resetting the status or search query.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full text-left border-collapse text-xs min-w-[880px]">
              <thead>
                <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850/60 text-slate-500 dark:text-slate-400 uppercase tracking-wider text-[11px] font-bold">
                  <th className="py-3 px-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      ref={(el) => {
                        if (el) el.indeterminate = isSomeSelected;
                      }}
                      onChange={handleToggleSelectAll}
                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary focus:ring-primary cursor-pointer accent-primary"
                      aria-label="Select all feedback records on page"
                    />
                  </th>
                  <th className="py-3.5 px-4 min-w-[190px]">Student</th>
                  <th className="py-3.5 px-4 min-w-[150px]">Category</th>
                  <th className="py-3.5 px-4 w-24 whitespace-nowrap">Rating</th>
                  <th className="py-3.5 px-4 min-w-[260px]">Feedback Snippet</th>
                  <th className="py-3.5 px-4 w-32 whitespace-nowrap">Status</th>
                  <th className="py-3.5 px-4 w-28 whitespace-nowrap">Date</th>
                  <th className="py-3.5 px-4 w-28 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {feedbacks.map((item) => {
                  const isSelected = selectedFeedbackIds.includes(item.feedbackId);

                  return (
                    <tr
                      key={item.feedbackId}
                      onClick={() => handleRowClick(item)}
                      className={`group cursor-pointer transition-colors ${
                        isSelected ? "bg-primary/10 dark:bg-primary/20" : "hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      }`}
                    >
                      {/* Checkbox */}
                      <td className="py-3.5 px-3 text-center" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectFeedback(item.feedbackId)}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary focus:ring-primary cursor-pointer accent-primary"
                          aria-label={`Select feedback ${item.feedbackId}`}
                        />
                      </td>

                      {/* Student */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.isAnonymous ? (
                          <div>
                            <p className="font-semibold text-xs text-slate-700 dark:text-slate-300">Anonymous</p>
                            <p className="text-[11px] text-slate-400 font-mono mt-0.5">Identity Protected</p>
                          </div>
                        ) : (
                          <div className="min-w-0">
                            <p className="font-bold text-xs text-slate-900 dark:text-white truncate max-w-[200px] group-hover:text-primary transition-colors">
                              {item.student?.user?.fullName || "Student"}
                            </p>
                            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono mt-0.5">
                              {item.student?.studentCode || `ID #${item.studentId}`}
                            </p>
                          </div>
                        )}
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100/90 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/60 max-w-[190px]">
                          {getTypeIcon(item.feedbackType)}
                          <span className="truncate">
                            {item.category || (item.feedbackType === "COURSE" ? (item.course?.courseName || "Course") : item.feedbackType === "GENERAL" ? "General Feedback" : item.feedbackType)}
                          </span>
                        </div>
                        {item.course && item.category && (
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate max-w-[180px] mt-0.5 pl-0.5" title={item.course.courseName}>
                            {item.course.courseName}
                          </p>
                        )}
                      </td>

                      {/* Rating */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/50 font-bold text-xs">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          <span>{item.rating}.0</span>
                        </div>
                      </td>

                      {/* Feedback Snippet */}
                      <td className="py-3.5 px-4">
                        <div className="min-w-[240px] max-w-sm">
                          {item.subject ? (
                            <>
                              <p className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">
                                {item.subject}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                {item.comment}
                              </p>
                            </>
                          ) : (
                            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                              {item.comment}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {getStatusBadge(item.status)}
                      </td>

                      {/* Date */}
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400 text-xs font-medium">
                        {new Date(item.createdAt).toLocaleDateString("en-GB", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>

                      {/* Action */}
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRowClick(item);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 group-hover:bg-primary group-hover:text-white dark:group-hover:bg-primary dark:group-hover:text-white text-slate-700 dark:text-slate-300 font-semibold rounded-xl text-xs transition-all shadow-2xs cursor-pointer"
                        >
                          <span>Review</span>
                          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing page {page} of {totalPages} ({totalCount} total)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* BULK DELETE CONFIRMATION MODAL */}
      {/* ========================================================= */}
      {bulkDeleteModalOpen && selectedFeedbackIds.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 sm:p-7 animate-in fade-in zoom-in-95 duration-150 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-900 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  Delete {selectedFeedbackIds.length} Feedback Records?
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Permanent removal of selected student submissions
                </p>
              </div>
            </div>

            <div className="p-3.5 bg-rose-50/60 dark:bg-rose-950/30 rounded-2xl border border-rose-200 dark:border-rose-900/60 text-rose-950 dark:text-rose-200 text-xs leading-relaxed space-y-1">
              <p className="font-bold text-rose-800 dark:text-rose-300">Warning: Permanent Bulk Action</p>
              <p className="text-slate-600 dark:text-slate-300">
                Are you sure you want to permanently delete{" "}
                <span className="font-bold text-slate-900 dark:text-white">{selectedFeedbackIds.length} selected feedback record(s)</span>? This action cannot be undone and will update aggregate statistics accordingly.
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
                {actionLoading ? "Deleting..." : `Confirm Delete (${selectedFeedbackIds.length})`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
