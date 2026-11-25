"use client";

import React, { useEffect, useState } from "react";
import { Button } from "../ui/Button";
import { XIcon } from "../ui/Icons";
import { Paperclip, ExternalLink, MailOpen, Trash2 } from "lucide-react";
import {
  Announcement,
  AUDIENCE_TYPE_LABELS,
  AudienceType,
} from "../../types/announcement.types";
import {
  getAnnouncementById,
  getAttachmentDownloadUrl,
} from "../../services/announcement.service";

interface AnnouncementDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  announcement: Announcement | null;
  onDeleteClick: (announcement: Announcement) => void;
}

export function AnnouncementDetailDrawer({
  isOpen,
  onClose,
  announcement,
  onDeleteClick,
}: AnnouncementDetailDrawerProps) {
  const [detail, setDetail] = useState<Announcement | null>(null);
  // Starts true because the caller remounts this drawer per announcement via a
  // key, so a fresh mount always means a fetch is about to run.
  const [isLoading, setIsLoading] = useState(true);

  // Re-fetch on open so read statistics reflect the current state rather than
  // whatever the list happened to hold. State is only written from the async
  // callbacks, never synchronously in the effect body.
  useEffect(() => {
    if (!isOpen || !announcement) return;

    let ignore = false;

    getAnnouncementById(announcement.notificationId)
      .then((full) => {
        if (!ignore) setDetail(full);
      })
      .catch(() => {
        // Fall back to the row the list already has
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [isOpen, announcement]);

  if (!isOpen || !announcement) return null;

  const shown = detail || announcement;
  const stats = shown.stats;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-2xl h-full bg-white dark:bg-slate-900 shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col z-10">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4 bg-slate-50/70 dark:bg-slate-800/50">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-white m-0 truncate">
              {shown.title}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0 mt-1">
              Sent {new Date(shown.createdAt).toLocaleString()}
              {shown.creator?.fullName ? ` by ${shown.creator.fullName}` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close announcement details"
          >
            <XIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          {/* Delivery stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-center">
              <span className="block text-lg font-black text-slate-900 dark:text-white">
                {isLoading ? "…" : stats?.recipientCount ?? shown._count?.recipients ?? 0}
              </span>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Recipients
              </span>
            </div>
            <div className="p-3 rounded-xl bg-brand-50 dark:bg-brand-950/40 border border-brand-200 dark:border-brand-900 text-center">
              <span className="block text-lg font-black text-brand-700 dark:text-brand-400">
                {isLoading ? "…" : stats?.readCount ?? 0}
              </span>
              <span className="text-[10px] font-semibold text-brand-800 dark:text-brand-300 uppercase tracking-wide">
                Opened
              </span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 text-center">
              <span className="block text-lg font-black text-slate-600 dark:text-slate-300">
                {isLoading ? "…" : stats?.unreadCount ?? 0}
              </span>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                Unopened
              </span>
            </div>
          </div>

          {/* Email delivery: only for announcements that were also emailed */}
          {shown.emailRequested && (
            <div className="px-3.5 py-3 rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900 text-xs text-sky-900 dark:text-sky-200">
              <span className="font-bold">Also sent by email. </span>
              {shown.emailFinishedAt
                ? `${shown.emailSentCount ?? 0} delivered${
                    shown.emailFailedCount ? `, ${shown.emailFailedCount} could not be sent` : ""
                  }.`
                : "Emails are still going out…"}
            </div>
          )}

          {/* Audience */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wide m-0">
              Audience
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {(shown.audiences || []).length === 0 ? (
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {shown.targetType || "—"}
                </span>
              ) : (
                (shown.audiences || []).map((rule) => (
                  <span
                    key={rule.id}
                    className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-300"
                  >
                    {AUDIENCE_TYPE_LABELS[rule.audienceType as AudienceType] || rule.audienceType}
                    {rule.targetId ? ` #${rule.targetId}` : ""}
                    {rule.paymentFilter ? `: ${rule.paymentFilter}` : ""}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Body text */}
          <div className="flex flex-col gap-2">
            <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wide m-0">
              Message
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap m-0">
              {shown.message}
            </p>
          </div>

          {/* Attachments */}
          {shown.attachments && shown.attachments.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="text-xs font-extrabold text-slate-900 dark:text-white uppercase tracking-wide m-0">
                Attachments ({shown.attachments.length})
              </h3>
              <div className="flex flex-col gap-1.5">
                {shown.attachments.map((attachment) => {
                  const isLink = attachment.kind === "LINK";
                  const href = isLink
                    ? attachment.url || attachment.fileUrl || "#"
                    : getAttachmentDownloadUrl(shown.notificationId, attachment.id);

                  return (
                    <a
                      key={attachment.id}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 hover:border-primary/40 transition-colors"
                    >
                      {isLink ? (
                        <ExternalLink className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      ) : (
                        <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      )}
                      <span className="text-[11px] font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {attachment.fileName || attachment.url || attachment.fileUrl}
                      </span>
                      <span className="ml-auto text-[10px] font-bold text-slate-400 uppercase shrink-0">
                        {attachment.kind}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-start gap-2.5">
            <MailOpen className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
            <p className="text-[11px] text-slate-600 dark:text-slate-400 m-0 leading-relaxed">
              Students can read this announcement and open its attachments. They cannot reply to or
              comment on it.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/50">
          <button
            type="button"
            onClick={() => onDeleteClick(shown)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Announcement
          </button>

          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </div>
  );
}
