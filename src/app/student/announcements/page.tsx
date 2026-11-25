"use client";

import React, { useState, useEffect, useCallback } from "react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { CopyButton } from "@/components/common/CopyButton";
import { Button } from "@/components/ui/Button";
import { AlertCircleIcon, RefreshCwIcon } from "@/components/ui/Icons";
import { Megaphone, Paperclip, ExternalLink, Check } from "lucide-react";
import {
  getMyAnnouncements,
  getAttachmentDownloadUrl,
} from "@/services/announcement.service";
import { markNotificationReadApi } from "@/lib/student-dashboard-api";
import {
  StudentAnnouncement,
  AnnouncementPagination,
} from "@/types/announcement.types";

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Announcements a student has received.
 *
 * Read-only by design: there is no reply, comment or edit control anywhere on
 * this page, and the API exposes none.
 */
export default function StudentAnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<StudentAnnouncement[]>([]);
  const [pagination, setPagination] = useState<AnnouncementPagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setIsLoading(true);
    setFetchError(null);
    try {
      const result = await getMyAnnouncements(page, 20);
      setAnnouncements(result.data);
      setPagination(result.pagination);
    } catch (error: unknown) {
      setAnnouncements([]);
      setFetchError(
        error instanceof Error ? error.message : "Unable to load your announcements."
      );
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let ignore = false;

    async function run() {
      try {
        const result = await getMyAnnouncements(page, 20);
        if (ignore) return;
        setAnnouncements(result.data);
        setPagination(result.pagination);
        setFetchError(null);
      } catch (error: unknown) {
        if (ignore) return;
        setAnnouncements([]);
        setFetchError(
          error instanceof Error ? error.message : "Unable to load your announcements."
        );
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    run();
    return () => {
      ignore = true;
    };
  }, [page]);

  // Opening an unread announcement marks it read, which also clears the badge
  // on the bell. A failure here is silent: reading is not worth interrupting.
  const markRead = async (announcement: StudentAnnouncement) => {
    if (announcement.isRead) return;

    setAnnouncements((prev) =>
      prev.map((a) =>
        a.notificationId === announcement.notificationId ? { ...a, isRead: true } : a
      )
    );

    try {
      await markNotificationReadApi(announcement.notificationId);
    } catch {
      // The row stays visually read; the next load will correct it if needed.
    }
  };

  return (
    <div className="w-full space-y-6 font-sans text-slate-800 dark:text-slate-200 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
              <Megaphone className="w-5 h-5" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Announcements
            </h1>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Stay informed with notices, class schedule updates, and urgent messages from your course administrators.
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
            variant="outline"
            size="sm"
            onClick={load}
            disabled={isLoading}
            leftIcon={<RefreshCwIcon className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />}
            className="shadow-xs cursor-pointer"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Error */}
      {fetchError !== null && (
        <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-rose-900 dark:text-rose-200">
          <div className="flex items-center gap-2.5">
            <AlertCircleIcon className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <span className="font-semibold block text-sm">
                We couldn&rsquo;t load your announcements.
              </span>
              <span className="text-rose-700 dark:text-rose-300">{fetchError}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={load}
            leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />}
            className="shrink-0 bg-white dark:bg-slate-900"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Loading */}
      {isLoading && fetchError === null && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 flex items-center justify-center">
          <LearningLoader size={52} speed={2.2} text="Loading Announcements..." />
        </div>
      )}

      {/* Empty */}
      {!isLoading && fetchError === null && announcements.length === 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
            <Megaphone className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">No announcements yet</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 leading-relaxed">
            Notices from your course administrators will appear here.
          </p>
        </div>
      )}

      {/* Feed */}
      {!isLoading && fetchError === null && announcements.length > 0 && (
        <div className="flex flex-col gap-3">
          {announcements.map((announcement) => (
            <article
              key={announcement.notificationId}
              onClick={() => markRead(announcement)}
              className={`bg-white dark:bg-slate-900 rounded-2xl border shadow-2xs p-5 transition-colors ${
                announcement.isRead
                  ? "border-slate-200/90 dark:border-slate-800"
                  : "border-primary/40 dark:border-primary/40 bg-primary/5 dark:bg-primary/10 cursor-pointer"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!announcement.isRead && (
                      <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-primary/10 text-primary border border-primary/20 uppercase tracking-wide">
                        New
                      </span>
                    )}
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white m-0">
                      {announcement.title}
                    </h2>
                  </div>

                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1 m-0">
                    {new Date(announcement.createdAt).toLocaleString()}
                    {announcement.createdBy ? ` · ${announcement.createdBy}` : ""}
                  </p>
                </div>

                {announcement.isRead && (
                  <span
                    className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 dark:text-slate-500 shrink-0"
                    title="You have read this announcement"
                  >
                    <Check className="w-3 h-3" />
                    Read
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap break-words mt-3 m-0">
                {announcement.message}
              </p>

              <div className="mt-3 flex justify-end">
                <CopyButton text={announcement.message} label="Copy message" size="sm" />
              </div>

              {announcement.attachments.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-1.5">
                  <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                    Attachments ({announcement.attachments.length})
                  </span>

                  <div className="flex flex-wrap gap-2">
                    {announcement.attachments.map((attachment) => {
                      const isLink = attachment.kind === "LINK";
                      // Managed files are fetched through the authorised route;
                      // the storage URL is never sent to the browser.
                      const href = isLink
                        ? attachment.url || "#"
                        : getAttachmentDownloadUrl(
                            announcement.notificationId,
                            attachment.id
                          );
                      const size = formatBytes(attachment.fileSizeBytes);

                      return (
                        <a
                          key={attachment.id}
                          href={href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-primary/40 transition-colors max-w-full"
                        >
                          {isLink ? (
                            <ExternalLink className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                          ) : (
                            <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                            {attachment.fileName || attachment.url || attachment.kind}
                          </span>
                          {size && (
                            <span className="text-[10px] text-slate-400 shrink-0">{size}</span>
                          )}
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isLoading && fetchError === null && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1 || isLoading}
              onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages || isLoading}
              onClick={() => setPage((prev) => prev + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
