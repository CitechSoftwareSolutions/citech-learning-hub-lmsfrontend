"use client";

import React, { useState, useEffect } from "react";
import {
  MessageSquare,
  Star,
  Plus,
  BookOpen,
  Video,
  HelpCircle,
  Clock,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Layers,
  RefreshCw,
} from "lucide-react";
import {
  StudentFeedbackItem,
  FeedbackType,
  fetchStudentFeedbacks,
} from "@/lib/feedback-api";
import { SubmitFeedbackModal } from "@/components/student/feedback/SubmitFeedbackModal";
import { UISelect } from "@/components/common/UISelect";
import { LearningLoader } from "@/components/common/LearningLoader";

export default function StudentFeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<StudentFeedbackItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const loadFeedbacks = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchStudentFeedbacks();
      setFeedbacks(data);
    } catch (err: any) {
      console.error("Failed to load feedbacks:", err);
      setError(err.message || "Failed to load your feedback history.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedbacks();
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  // Metrics
  const totalCount = feedbacks.length;
  const avgRating =
    totalCount > 0
      ? (feedbacks.reduce((acc, f) => acc + f.rating, 0) / totalCount).toFixed(1)
      : "5.0";
  const resolvedCount = feedbacks.filter((f) => f.status === "RESOLVED").length;

  const getTypeIcon = (type: FeedbackType) => {
    switch (type) {
      case "COURSE":
        return <BookOpen className="w-3.5 h-3.5" />;
      case "LECTURE":
        return <Video className="w-3.5 h-3.5" />;
      case "QUIZ":
        return <HelpCircle className="w-3.5 h-3.5" />;
      default:
        return <MessageSquare className="w-3.5 h-3.5 text-primary dark:text-brand-400" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "RESOLVED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
            <CheckCircle2 className="w-3 h-3" />
            Resolved
          </span>
        );
      case "REVIEWED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
            <Clock className="w-3 h-3" />
            Reviewed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3" />
            Pending Review
          </span>
        );
    }
  };

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Toast Notification */}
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
              Feedback & Evaluations
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Share feedback on your courses, video lectures, and mock quizzes to help tutors continuously elevate teaching standards.
          </p>

          {totalCount > 0 && (
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                Total: {totalCount}
              </span>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/10 dark:bg-primary/20 text-primary dark:text-brand-300 border border-primary/20 dark:border-primary/40">
                <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                Resolved: {resolvedCount}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary hover:opacity-90 text-on-primary font-semibold text-xs rounded-xl shadow-xs transition-all shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Share Feedback</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Total Submissions
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-sans">
              {totalCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">evaluations shared</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Your Average Rating
          </span>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-2xl font-black text-slate-900 dark:text-white font-sans">
              {avgRating}
            </span>
            <div className="flex items-center text-amber-400">
              <Star className="w-4 h-4 fill-amber-400" />
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">out of 5.0</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
            Resolved / Answered
          </span>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-2xl font-black text-brand-600 dark:text-brand-400 font-sans">
              {resolvedCount}
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">reviewed by faculty</span>
          </div>
        </div>
      </div>

      {/* Feedbacks List */}
      {error ? (
        <div className="p-8 text-center rounded-3xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-900/40 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Unable to load feedback
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {error}
          </p>
          <button
            type="button"
            onClick={loadFeedbacks}
            className="inline-flex items-center gap-2 mt-2 px-4 py-2 bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      ) : loading ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-16 flex items-center justify-center">
          <LearningLoader
            size={56}
            speed={2.2}
            text="Loading Your Feedback Records..."
          />
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary dark:text-brand-400 border border-primary/20 flex items-center justify-center mx-auto">
            <MessageSquare className="w-6 h-6 text-primary dark:text-brand-400" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
            No feedback submitted yet
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            Have thoughts on your latest video lecture or mock test? Share your feedback with us!
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 mt-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Submit Your First Feedback</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Status Filter Bar with UISelect */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
            <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Showing <span className="font-bold text-slate-900 dark:text-white">{feedbacks.filter((f) => statusFilter === "ALL" || f.status === statusFilter).length}</span> {feedbacks.filter((f) => statusFilter === "ALL" || f.status === statusFilter).length === 1 ? "evaluation" : "evaluations"}
            </span>
            <div className="w-48">
              <UISelect
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                options={[
                  { value: "ALL", label: "All Statuses" },
                  { value: "PENDING", label: "Pending Review" },
                  { value: "REVIEWED", label: "Reviewed" },
                  { value: "RESOLVED", label: "Resolved" },
                ]}
              />
            </div>
          </div>

          {feedbacks.filter((f) => statusFilter === "ALL" || f.status === statusFilter).length === 0 ? (
            <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 text-primary dark:text-brand-400 border border-primary/20 flex items-center justify-center mx-auto">
                <MessageSquare className="w-5 h-5 text-primary dark:text-brand-400" />
              </div>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                No submissions matching the status filter
              </p>
              <button
                type="button"
                onClick={() => setStatusFilter("ALL")}
                className="text-xs text-primary dark:text-brand-400 font-bold hover:underline cursor-pointer"
              >
                Reset filter
              </button>
            </div>
          ) : (
            feedbacks
              .filter((f) => statusFilter === "ALL" || f.status === statusFilter)
              .map((item) => (
            <div
              key={item.feedbackId}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3.5 transition-colors"
            >
              {/* Header row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60">
                    {getTypeIcon(item.feedbackType)}
                    <span>{item.feedbackType}</span>
                  </span>

                  {item.category && (
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/60">
                      {item.category}
                    </span>
                  )}

                  {item.course && (
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      {item.course.courseName}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  {/* Star Rating Display */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          item.rating >= s
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-200 dark:text-slate-700"
                        }`}
                      />
                    ))}
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300 ml-1">
                      {item.rating}.0
                    </span>
                  </div>

                  {getStatusBadge(item.status)}
                </div>
              </div>

              {/* Subject & Comment */}
              <div>
                {item.subject && (
                  <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white mb-1">
                    {item.subject}
                  </h4>
                )}
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {item.comment}
                </p>
              </div>

              {/* Admin Response Box */}
              {item.adminResponse && (
                <div className="p-3.5 bg-brand-50/70 dark:bg-brand-950/40 rounded-xl border border-brand-200/80 dark:border-brand-800/60 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-brand-800 dark:text-brand-300">
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Response from Academic Team</span>
                    {item.reviewer?.fullName && (
                      <span className="text-[11px] text-brand-600 dark:text-brand-400 font-normal">
                        ({item.reviewer.fullName})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-brand-900 dark:text-brand-200/90 leading-relaxed whitespace-pre-wrap">
                    {item.adminResponse}
                  </p>
                </div>
              )}

              {/* Footer Meta */}
              <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                <span>
                  Submitted on {new Date(item.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                {item.isAnonymous && (
                  <span className="text-slate-400 dark:text-slate-500 italic">Submitted Anonymously</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    )}

      {/* Submission Modal */}
      <SubmitFeedbackModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSuccess={() => {
          loadFeedbacks();
          showToast("Feedback submitted successfully! Thank you for helping us improve.");
        }}
      />
    </div>
  );
}
