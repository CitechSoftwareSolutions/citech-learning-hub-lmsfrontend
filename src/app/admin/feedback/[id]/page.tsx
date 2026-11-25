"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MessageSquare,
  Star,
  CheckCircle2,
  Clock,
  Archive,
  User,
  Shield,
  BookOpen,
  Video,
  HelpCircle,
  Loader2,
  AlertCircle,
  Calendar,
  ChevronRight,
  ExternalLink,
  Save,
  MessageCircle,
} from "lucide-react";
import {
  StudentFeedbackItem,
  FeedbackStatus,
  FeedbackType,
  fetchAdminFeedbackDetail,
  reviewAdminFeedback,
} from "@/lib/feedback-api";
import { LearningLoader } from "@/components/common/LearningLoader";

const QUICK_RESPONSES = [
  "Thank you for your valuable feedback! We have updated the course content accordingly.",
  "Thank you for bringing this to our attention. Our academic team has resolved the issue.",
  "We really appreciate your kind words! We will share this with the lead instructor.",
  "Thank you for your suggestion. We have added this to our upcoming revision roadmap.",
];

export default function AdminFeedbackDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const feedbackId = resolvedParams.id;

  const [feedback, setFeedback] = useState<StudentFeedbackItem | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Form State
  const [status, setStatus] = useState<FeedbackStatus>("PENDING");
  const [adminResponse, setAdminResponse] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4000);
  };

  useEffect(() => {
    const loadDetail = async () => {
      try {
        setLoading(true);
        setErrorMsg(null);
        const data = await fetchAdminFeedbackDetail(feedbackId);
        setFeedback(data);
        setStatus(data.status);
        setAdminResponse(data.adminResponse || "");
      } catch (err: any) {
        console.error("Failed to load feedback detail:", err);
        setErrorMsg(err.message || "Failed to load feedback submission details.");
      } finally {
        setLoading(false);
      }
    };

    if (feedbackId) {
      loadDetail();
    }
  }, [feedbackId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback) return;

    try {
      setSaving(true);
      setErrorMsg(null);
      const updated = await reviewAdminFeedback(feedback.feedbackId, {
        status,
        adminResponse: adminResponse.trim() || undefined,
      });
      setFeedback(updated);
      showToast("Feedback review updated successfully.");
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to update feedback review.");
    } finally {
      setSaving(false);
    }
  };

  const getTypeIcon = (type?: FeedbackType) => {
    switch (type) {
      case "COURSE":
        return <BookOpen className="w-4 h-4 text-brand-600 dark:text-brand-400" />;
      case "LECTURE":
        return <Video className="w-4 h-4 text-sky-600 dark:text-sky-400" />;
      case "QUIZ":
        return <HelpCircle className="w-4 h-4 text-purple-600 dark:text-purple-400" />;
      default:
        return <MessageSquare className="w-4 h-4 text-brand-600 dark:text-brand-400" />;
    }
  };

  const getStatusBadge = (currentStatus: FeedbackStatus) => {
    switch (currentStatus) {
      case "RESOLVED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Resolved
          </span>
        );
      case "REVIEWED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800">
            <Clock className="w-3.5 h-3.5" />
            Reviewed
          </span>
        );
      case "ARCHIVED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
            <Archive className="w-3.5 h-3.5" />
            Archived
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3.5 h-3.5" />
            Pending Action
          </span>
        );
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-16 flex items-center justify-center max-w-4xl mx-auto my-12">
        <LearningLoader
          size={56}
          speed={2.2}
          text="Loading Feedback Details..."
        />
      </div>
    );
  }

  if (errorMsg && !feedback) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center space-y-4">
        <div className="w-14 h-14 bg-rose-50 dark:bg-rose-950/50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto border border-rose-200 dark:border-rose-900">
          <AlertCircle className="w-7 h-7" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
          Failed to load feedback details
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{errorMsg}</p>
        <Link
          href="/admin/feedback"
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Feedback Hub</span>
        </Link>
      </div>
    );
  }

  if (!feedback) return null;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-16">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 bg-brand-800 text-white px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2.5 text-xs font-bold animate-in slide-in-from-top duration-200">
          <CheckCircle2 className="w-4 h-4 text-brand-300" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-2 text-xs font-medium text-slate-400 dark:text-slate-500">
        <Link
          href="/admin/feedback"
          className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Feedback Hub</span>
        </Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-slate-700 dark:text-slate-300 font-semibold">
          Review #{feedback.feedbackId}
        </span>
      </nav>

      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-brand-500/10 text-brand-700 dark:text-brand-400 rounded-2xl border border-brand-500/20 shrink-0 mt-0.5">
            <MessageSquare className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {feedback.feedbackType} FEEDBACK #{feedback.feedbackId}
              </span>
              {getStatusBadge(feedback.status)}
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight mt-1">
              Review Student Submission
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Submitted on{" "}
              {new Date(feedback.createdAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
        </div>

        <Link
          href="/admin/feedback"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl transition-all self-start sm:self-auto cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to List</span>
        </Link>
      </div>

      {/* Main Two-Column Layout */}
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Student & Feedback Submission */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Student Identity Card */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Submitted By
              </span>
              {feedback.isAnonymous && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  <Shield className="w-3 h-3" />
                  Anonymous Identity
                </span>
              )}
            </div>

            {feedback.isAnonymous ? (
              <div className="flex items-center gap-3.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40">
                <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-slate-500 dark:text-slate-400">
                  <Shield className="w-6 h-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                    Anonymous Student
                  </h4>
                  <p className="text-xs text-slate-400 dark:text-slate-500">
                    The student chose to hide their profile name and email for this review.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-brand-600 text-white font-black text-sm flex items-center justify-center shadow-xs">
                    {feedback.student?.user?.fullName?.charAt(0).toUpperCase() || "S"}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {feedback.student?.user?.fullName || "Student"}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-0.5">
                      <span className="font-mono">{feedback.student?.studentCode}</span>
                      <span>•</span>
                      <span>{feedback.student?.user?.email}</span>
                    </p>
                  </div>
                </div>

                {feedback.studentId && (
                  <Link
                    href={`/admin/students/${feedback.studentId}`}
                    target="_blank"
                    className="p-2 rounded-xl text-slate-400 hover:text-brand-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                    title="View Student Profile"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </Link>
                )}
              </div>
            )}
          </div>

          {/* 2. Feedback Content & Rating */}
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Feedback Details
              </span>
              {/* Star Rating */}
              <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        feedback.rating >= s
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-200 dark:text-slate-700"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-black text-amber-700 dark:text-amber-300 ml-1">
                  {feedback.rating}.0 / 5.0
                </span>
              </div>
            </div>

            {/* Tags Row */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-300">
                {getTypeIcon(feedback.feedbackType)}
                <span>{feedback.feedbackType}</span>
              </span>

              {feedback.category && (
                <span className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-900/60">
                  Focus: {feedback.category}
                </span>
              )}

              {feedback.course && (
                <span className="px-2.5 py-1 rounded-lg bg-brand-50 dark:bg-brand-950/60 font-semibold text-brand-700 dark:text-brand-300 border border-brand-100 dark:border-brand-900/60">
                  Course: {feedback.course.courseName}
                </span>
              )}

              {feedback.batch && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                  Batch: {feedback.batch.batchName}
                </span>
              )}
            </div>

            {/* Subject */}
            {feedback.subject && (
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1">
                  Subject Line
                </span>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {feedback.subject}
                </h3>
              </div>
            )}

            {/* Comment Body */}
            <div>
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                Student Comment
              </span>
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                {feedback.comment}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Review & Faculty Response */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Administrative Actions
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-0.5">
                Update Status & Reply
              </h3>
            </div>

            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Status Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                Feedback Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(["PENDING", "REVIEWED", "RESOLVED", "ARCHIVED"] as FeedbackStatus[]).map(
                  (s) => {
                    const isSelected = status === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setStatus(s)}
                        className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                          isSelected
                            ? s === "RESOLVED"
                              ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                              : s === "REVIEWED"
                              ? "bg-sky-600 text-white border-sky-600 shadow-xs"
                              : s === "ARCHIVED"
                              ? "bg-slate-700 text-white border-slate-700 shadow-xs"
                              : "bg-amber-600 text-white border-amber-600 shadow-xs"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-750"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {s === "RESOLVED" && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {s === "REVIEWED" && <Clock className="w-3.5 h-3.5" />}
                          {s === "ARCHIVED" && <Archive className="w-3.5 h-3.5" />}
                          {s === "PENDING" && <Clock className="w-3.5 h-3.5" />}
                          <span className="capitalize">{s.toLowerCase()}</span>
                        </div>
                        {isSelected && <span className="text-[10px]">✓</span>}
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            {/* Response Section */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Faculty Official Response
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                This reply will be published directly to the student's portal view.
              </p>

              {/* Quick Template Chips */}
              <div className="space-y-1.5 pt-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Quick Responses:
                </span>
                <div className="flex flex-col gap-1.5">
                  {QUICK_RESPONSES.map((tmpl, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAdminResponse(tmpl)}
                      className="text-left p-2 rounded-xl text-[11px] bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors border border-slate-200/60 dark:border-slate-700/60 cursor-pointer"
                    >
                      "{tmpl}"
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={adminResponse}
                onChange={(e) => setAdminResponse(e.target.value)}
                rows={5}
                placeholder="Type your official academic response here..."
                className="w-full mt-2 p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 leading-relaxed resize-none"
              />
            </div>

            {/* Audit Info */}
            {feedback.reviewedAt && (
              <div className="text-[11px] text-slate-400 dark:text-slate-500 pt-2 border-t border-slate-100 dark:border-slate-800">
                Last reviewed by{" "}
                <strong className="text-slate-600 dark:text-slate-400">
                  {feedback.reviewer?.fullName || "Faculty Staff"}
                </strong>{" "}
                on {new Date(feedback.reviewedAt).toLocaleDateString("en-GB")}
              </div>
            )}

            {/* Actions */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-3">
              <Link
                href="/admin/feedback"
                className="flex-1 py-2.5 text-center text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-brand-600 hover:bg-brand-700 active:scale-98 text-white text-xs font-bold rounded-xl shadow-xs transition-all disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Review</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
