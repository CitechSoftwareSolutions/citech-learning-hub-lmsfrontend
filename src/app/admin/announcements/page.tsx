"use client";

import React, { useState, useEffect, useCallback } from "react";
import { AnnouncementTable } from "@/components/announcements/AnnouncementTable";
import { AnnouncementComposerModal } from "@/components/announcements/AnnouncementComposerModal";
import { AnnouncementDetailDrawer } from "@/components/announcements/AnnouncementDetailDrawer";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { ToastContainer, ToastMessage } from "@/components/ui/Toast";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon, SearchIcon, PlusIcon, BellIcon } from "@/components/ui/Icons";
import {
  getAnnouncements,
  createAnnouncement,
  deleteAnnouncement,
} from "@/services/announcement.service";
import { getCourses } from "@/services/course.service";
import { getBatches } from "@/services/batch.service";
import { fetchStudents } from "@/lib/student-api";
import { ApiError } from "@/services/api";
import {
  Announcement,
  AnnouncementPagination,
  CreateAnnouncementInput,
} from "@/types/announcement.types";
import type {
  AudienceCourseOption,
  AudienceBatchOption,
  AudienceStudentOption,
} from "@/components/announcements/AudienceSelector";

export default function AdminAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [pagination, setPagination] = useState<AnnouncementPagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Audience options for the composer. A failure here must not block the list,
  // so each source falls back to an empty set.
  const [courses, setCourses] = useState<AudienceCourseOption[]>([]);
  const [batches, setBatches] = useState<AudienceBatchOption[]>([]);
  const [students, setStudents] = useState<AudienceStudentOption[]>([]);

  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [detailAnnouncement, setDetailAnnouncement] = useState<Announcement | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Announcement | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (type: "success" | "error" | "info" | "warning", message: string, title?: string) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 5000);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadAnnouncements = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const result = await getAnnouncements({
        page: pagination.page,
        limit: pagination.limit,
        search: search.trim() || undefined,
      });
      setAnnouncements(result.data);
      setPagination(result.pagination);
    } catch (err: unknown) {
      setAnnouncements([]);
      if (err instanceof ApiError && err.statusCode === 401) {
        setFetchError("Authentication is required to load announcements.");
      } else if (err instanceof Error) {
        setFetchError(err.message);
      } else {
        setFetchError("Unable to reach the Announcements API.");
      }
    } finally {
      setIsLoading(false);
    }
    // pagination.limit is stable; page and search drive reloads
  }, [pagination.page, pagination.limit, search]);

  useEffect(() => {
    let ignore = false;

    async function run() {
      setIsLoading(true);
      setFetchError(null);
      try {
        const result = await getAnnouncements({
          page: pagination.page,
          limit: pagination.limit,
          search: search.trim() || undefined,
        });
        if (ignore) return;
        setAnnouncements(result.data);
        setPagination(result.pagination);
      } catch (err: unknown) {
        if (ignore) return;
        setAnnouncements([]);
        if (err instanceof ApiError && err.statusCode === 401) {
          setFetchError("Authentication is required to load announcements.");
        } else if (err instanceof Error) {
          setFetchError(err.message);
        } else {
          setFetchError("Unable to reach the Announcements API.");
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    const timer = setTimeout(run, search ? 300 : 0);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [pagination.page, pagination.limit, search]);

  // Audience options, loaded once.
  useEffect(() => {
    let ignore = false;

    async function loadAudienceOptions() {
      const [courseList, batchList, studentResult] = await Promise.all([
        getCourses().catch(() => []),
        getBatches().catch(() => []),
        fetchStudents({ limit: 500 }).catch(() => null),
      ]);
      if (ignore) return;

      setCourses(courseList.map((c) => ({ courseId: c.courseId, courseName: c.courseName })));
      setBatches(
        batchList.map((b) => ({
          batchId: b.batchId,
          batchName: b.batchName,
          courseId: b.courseId,
        }))
      );

      const studentRows = studentResult?.students ?? [];
      setStudents(
        studentRows.map((s) => ({
          studentId: s.studentId,
          studentCode: s.studentCode,
          fullName: s.user?.fullName || s.studentCode,
        }))
      );
    }

    loadAudienceOptions();
    return () => {
      ignore = true;
    };
  }, []);

  const handleCreate = async (input: CreateAnnouncementInput) => {
    const result = await createAnnouncement(input);
    addToast(
      "success",
      `"${result.title}" was delivered to ${result.recipientCount} student(s).`,
      "Announcement Sent"
    );
    setPagination((prev) => ({ ...prev, page: 1 }));
    await loadAnnouncements();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteAnnouncement(deleteTarget.notificationId);
      addToast("success", `"${deleteTarget.title}" was deleted.`, "Announcement Deleted");
      if (detailAnnouncement?.notificationId === deleteTarget.notificationId) {
        setDetailAnnouncement(null);
      }
      setDeleteTarget(null);
      await loadAnnouncements();
    } catch (err: unknown) {
      addToast(
        "error",
        err instanceof Error ? err.message : "Failed to delete the announcement.",
        "Delete Failed"
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
                <BellIcon className="w-5 h-5" />
              </div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Announcements
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Send notices to students by course, batch, payment status or individually. Students can view announcements but cannot reply.
            </p>

            {pagination.total > 0 && (
              <div className="flex items-center gap-2 mt-3 flex-wrap">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                  Total: {pagination.total}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
            <Button
              variant="primary"
              onClick={() => setIsComposerOpen(true)}
              leftIcon={<PlusIcon className="w-4 h-4" />}
              className="shadow-xs cursor-pointer"
            >
              New Announcement
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex items-center gap-3">
          <div className="flex-1">
            <Input
              placeholder="Search announcements by heading..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadAnnouncements}
            disabled={isLoading}
            className="p-2 shrink-0"
            title="Refresh list"
          >
            <RefreshCwIcon className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>

        {/* Error */}
        {fetchError !== null && (
          <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
            <div className="flex items-center gap-2.5">
              <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
              <div>
                <span className="font-semibold block text-sm">
                  We couldn&rsquo;t load announcements.
                </span>
                <span className="text-rose-700 dark:text-rose-300">{fetchError}</span>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={loadAnnouncements}
              leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
              className="shrink-0 bg-white dark:bg-slate-900"
            >
              Retry
            </Button>
          </div>
        )}

        {/* Table */}
        {fetchError === null && (
          <AnnouncementTable
            announcements={announcements}
            isLoading={isLoading}
            onViewDetails={(a) => setDetailAnnouncement(a)}
            onDeleteClick={(a) => setDeleteTarget(a)}
            onCreateClick={() => setIsComposerOpen(true)}
            isFiltering={search.trim().length > 0}
          />
        )}

        {/* Pagination */}
        {fetchError === null && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1 || isLoading}
                onClick={() => setPagination((prev) => ({ ...prev, page: prev.page - 1 }))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages || isLoading}
                onClick={() => setPagination((prev) => ({ ...prev, page: prev.page + 1 }))}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Mounted only while open, so every opening starts from a blank draft
          without needing a reset effect. */}
      {isComposerOpen && (
        <AnnouncementComposerModal
          isOpen
          onClose={() => setIsComposerOpen(false)}
          onSubmit={handleCreate}
          courses={courses}
          batches={batches}
          students={students}
        />
      )}

      {/* Keyed so each announcement gets a fresh drawer: state resets on mount
          rather than being cleared inside an effect. */}
      <AnnouncementDetailDrawer
        key={detailAnnouncement?.notificationId ?? "none"}
        isOpen={Boolean(detailAnnouncement)}
        onClose={() => setDetailAnnouncement(null)}
        announcement={detailAnnouncement}
        onDeleteClick={(a) => setDeleteTarget(a)}
      />

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete this announcement?"
        message={`"${deleteTarget?.title || ""}" will be removed for every student who received it. This cannot be undone.`}
        confirmText="Yes, Delete"
        variant="danger"
        isLoading={isDeleting}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
