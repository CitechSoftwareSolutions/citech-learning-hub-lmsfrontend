"use client";

import React from "react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { Eye, Trash2, Megaphone, Paperclip, Users } from "lucide-react";
import {
  Announcement,
  AUDIENCE_TYPE_LABELS,
  AudienceType,
} from "../../types/announcement.types";

interface AnnouncementTableProps {
  announcements: Announcement[];
  isLoading: boolean;
  onViewDetails: (announcement: Announcement) => void;
  onDeleteClick: (announcement: Announcement) => void;
  onCreateClick: () => void;
  isFiltering: boolean;
}

/** Condense the stored audience rows into a readable summary. */
function audienceSummary(announcement: Announcement): string {
  const rows = announcement.audiences || [];
  if (rows.length === 0) return announcement.targetType || "—";

  if (rows.some((r) => r.audienceType === "ALL")) return "All Students";

  const counts = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.audienceType] = (acc[row.audienceType] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(counts)
    .map(([type, count]) => {
      const label = AUDIENCE_TYPE_LABELS[type as AudienceType] || type;
      return count > 1 ? `${count} ${label}s` : label;
    })
    .join(", ");
}

export function AnnouncementTable({
  announcements,
  isLoading,
  onViewDetails,
  onDeleteClick,
  onCreateClick,
  isFiltering,
}: AnnouncementTableProps) {
  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden p-14 flex items-center justify-center">
        <LearningLoader size={52} speed={2.2} text="Loading Announcements..." />
      </div>
    );
  }

  if (announcements.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
          <Megaphone className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-white">
          {isFiltering ? "No matching announcements" : "No announcements sent yet"}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-4 leading-relaxed">
          {isFiltering
            ? "No announcement matches your search. Try adjusting or clearing it."
            : "Send your first announcement to reach students by course, batch, payment status or individually."}
        </p>
        {!isFiltering && (
          <button
            type="button"
            onClick={onCreateClick}
            className="px-4 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            + New Announcement
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
      <div className="overflow-x-auto w-full">
        <table className="w-full min-w-[880px] text-left text-xs border-collapse">
          <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              <th className="py-3 px-3.5 min-w-[260px]">Announcement</th>
              <th className="py-3 px-3.5 min-w-[180px] whitespace-nowrap">Audience</th>
              <th className="py-3 px-3.5 w-28 whitespace-nowrap">Recipients</th>
              <th className="py-3 px-3.5 w-24 whitespace-nowrap">Files</th>
              <th className="py-3 px-3.5 w-36 whitespace-nowrap">Sent</th>
              <th className="py-3 px-4 w-24 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {announcements.map((announcement) => (
              <tr
                key={announcement.notificationId}
                className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors group cursor-pointer"
                onClick={() => onViewDetails(announcement)}
              >
                <td className="py-3 px-3.5">
                  <div className="min-w-0">
                    <span className="font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors block truncate max-w-[320px]">
                      {announcement.title}
                    </span>
                    <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate max-w-[320px]">
                      {announcement.message}
                    </p>
                  </div>
                </td>

                <td className="py-3 px-3.5 whitespace-nowrap">
                  <span className="text-slate-700 dark:text-slate-300 font-medium">
                    {audienceSummary(announcement)}
                  </span>
                </td>

                <td className="py-3 px-3.5 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-semibold">
                    <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {announcement._count?.recipients ?? announcement.stats?.recipientCount ?? 0}
                  </div>
                </td>

                <td className="py-3 px-3.5 whitespace-nowrap">
                  {announcement.attachments && announcement.attachments.length > 0 ? (
                    <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                      <Paperclip className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {announcement.attachments.length}
                    </div>
                  ) : (
                    <span className="text-slate-300 dark:text-slate-600">—</span>
                  )}
                </td>

                <td className="py-3 px-3.5 whitespace-nowrap text-slate-600 dark:text-slate-400">
                  {new Date(announcement.createdAt).toLocaleDateString()}
                </td>

                <td
                  className="py-3 px-4 text-right whitespace-nowrap"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onViewDetails(announcement)}
                      title="View Details"
                      className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                      aria-label="View announcement details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteClick(announcement)}
                      title="Delete Announcement"
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      aria-label="Delete announcement"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
