import React, { useState } from "react";
import { CourseSession } from "../../types/course.types";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { ConfirmationModal } from "../ui/ConfirmationModal";

interface CourseSessionListProps {
  sessions: CourseSession[];
  onReschedule: (
    sessionId: number,
    data: { scheduledStartAt: string; scheduledEndAt: string; rescheduleReason?: string }
  ) => Promise<void>;
  onUpdateLiveUrl: (sessionId: number, liveUrl: string | null) => Promise<void>;
}

export function CourseSessionList({
  sessions,
  onReschedule,
  onUpdateLiveUrl,
}: CourseSessionListProps) {
  const [selectedSession, setSelectedSession] = useState<CourseSession | null>(null);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);
  const [liveUrlModalOpen, setLiveUrlModalOpen] = useState(false);

  // Reschedule form state
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleStartTime, setRescheduleStartTime] = useState("18:00");
  const [rescheduleEndTime, setRescheduleEndTime] = useState("20:00");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);

  // Live URL form state
  const [liveUrlInput, setLiveUrlInput] = useState("");
  const [liveUrlError, setLiveUrlError] = useState<string | null>(null);
  const [isUpdatingUrl, setIsUpdatingUrl] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Confirmations
  const [confirmRescheduleOpen, setConfirmRescheduleOpen] = useState(false);
  const [confirmLiveUrlOpen, setConfirmLiveUrlOpen] = useState(false);

  function openRescheduleModal(session: CourseSession) {
    setSelectedSession(session);
    const start = new Date(session.scheduledStartAt);
    const end = new Date(session.scheduledEndAt);

    setRescheduleDate(start.toISOString().split("T")[0]);
    setRescheduleStartTime(
      start.toTimeString().slice(0, 5) || "18:00"
    );
    setRescheduleEndTime(
      end.toTimeString().slice(0, 5) || "20:00"
    );
    setRescheduleReason(session.rescheduleReason || "");
    setRescheduleError(null);
    setRescheduleModalOpen(true);
  }

  function openLiveUrlModal(session: CourseSession) {
    setSelectedSession(session);
    setLiveUrlInput(session.liveUrl || "");
    setLiveUrlError(null);
    setLiveUrlModalOpen(true);
  }

  function handleRescheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSession) return;
    setRescheduleError(null);

    if (!rescheduleDate) {
      setRescheduleError("Reschedule date is required.");
      return;
    }

    const [startH, startM] = rescheduleStartTime.split(":").map(Number);
    const [endH, endM] = rescheduleEndTime.split(":").map(Number);

    if (endH * 60 + endM <= startH * 60 + startM) {
      setRescheduleError("End time must be after start time.");
      return;
    }

    setConfirmRescheduleOpen(true);
  }

  async function executeReschedule() {
    if (!selectedSession) return;
    setConfirmRescheduleOpen(false);

    const [startH, startM] = rescheduleStartTime.split(":").map(Number);
    const [endH, endM] = rescheduleEndTime.split(":").map(Number);

    const newStart = new Date(rescheduleDate);
    newStart.setHours(startH, startM, 0, 0);

    const newEnd = new Date(rescheduleDate);
    newEnd.setHours(endH, endM, 0, 0);

    setIsRescheduling(true);
    try {
      await onReschedule(selectedSession.sessionId, {
        scheduledStartAt: newStart.toISOString(),
        scheduledEndAt: newEnd.toISOString(),
        rescheduleReason: rescheduleReason.trim() || undefined,
      });
      setRescheduleModalOpen(false);
    } catch (err) {
      setRescheduleError(err instanceof Error ? err.message : "Failed to reschedule session.");
    } finally {
      setIsRescheduling(false);
    }
  }

  function handleLiveUrlSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSession) return;
    setLiveUrlError(null);

    if (liveUrlInput.trim().length > 0) {
      try {
        const parsed = new URL(liveUrlInput.trim());
        if (parsed.protocol !== "https:") {
          setLiveUrlError("Live lesson URL must use secure https://");
          return;
        }
        if (parsed.username || parsed.password) {
          setLiveUrlError("URLs with embedded credentials or secrets are not permitted");
          return;
        }
      } catch {
        setLiveUrlError("Please enter a valid secure HTTPS URL (e.g. https://zoom.us/j/123456789)");
        return;
      }
    }

    setConfirmLiveUrlOpen(true);
  }

  async function executeLiveUrl() {
    if (!selectedSession) return;
    setConfirmLiveUrlOpen(false);
    setIsUpdatingUrl(true);
    try {
      await onUpdateLiveUrl(
        selectedSession.sessionId,
        liveUrlInput.trim().length > 0 ? liveUrlInput.trim() : null
      );
      setLiveUrlModalOpen(false);
    } catch (err) {
      setLiveUrlError(err instanceof Error ? err.message : "Failed to update link.");
    } finally {
      setIsUpdatingUrl(false);
    }
  }

  function handleCopyLink(sessionId: number, url: string) {
    navigator.clipboard.writeText(url);
    setCopiedId(sessionId);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function formatDisplayDate(dateStr: string) {
    try {
      return new Date(dateStr).toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  function formatDisplayTime(startStr: string, endStr: string) {
    try {
      const s = new Date(startStr).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });
      const e = new Date(endStr).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });
      return `${s}–${e}`;
    } catch {
      return "—";
    }
  }

  if (!sessions || sessions.length === 0) {
    return (
      <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 border border-slate-200/70 rounded-xl">
        No sessions have been generated for this batch yet.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto border border-slate-200/90 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 shadow-xs transition-colors">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200/80 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
              <th className="py-2.5 px-3">Week</th>
              <th className="py-2.5 px-3">Date</th>
              <th className="py-2.5 px-3">Time</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3">Live Lesson</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
            {sessions.map((s) => {
              const isRescheduled = s.status === "RESCHEDULED";
              return (
                <tr key={s.sessionId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3 font-semibold text-brand-800 dark:text-brand-400">
                    Week {s.sessionNumber}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-slate-800 dark:text-slate-200">
                      {formatDisplayDate(s.scheduledStartAt)}
                    </div>
                    {isRescheduled && s.originalStartAt && (
                      <div className="text-[10px] text-amber-700 dark:text-amber-400 font-normal">
                        Originally: {formatDisplayDate(s.originalStartAt)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                    {formatDisplayTime(s.scheduledStartAt, s.scheduledEndAt)}
                  </td>
                  <td className="py-3 px-3">
                    {isRescheduled ? (
                      <Badge variant="warning" size="sm">
                        RESCHEDULED
                      </Badge>
                    ) : (
                      <Badge variant="success" size="sm">
                        Scheduled
                      </Badge>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    {s.liveUrl ? (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={s.liveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300 font-medium underline max-w-[120px] truncate"
                          title={s.liveUrl}
                        >
                          Zoom Link
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(s.sessionId, s.liveUrl!)}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          title="Copy Link"
                        >
                          {copiedId === s.sessionId ? "Copied!" : "Copy"}
                        </button>
                      </div>
                    ) : (
                      <span className="text-slate-400 dark:text-slate-500 italic">No link</span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openLiveUrlModal(s)}
                      >
                        {s.liveUrl ? "Edit Link" : "Add Link"}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openRescheduleModal(s)}
                      >
                        Reschedule
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Reschedule Modal */}
      <Modal
        isOpen={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        title={`Reschedule Session — Week ${selectedSession?.sessionNumber}`}
        subtitle="Move this specific lesson to a new date/time without affecting other cohort sessions."
        maxWidth="md"
      >
        <form onSubmit={handleRescheduleSubmit} className="flex flex-col gap-4">
          {rescheduleError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-700 rounded-lg">
              {rescheduleError}
            </div>
          )}

          <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-lg text-xs text-slate-700">
            <span className="font-semibold text-slate-900">Current Schedule:</span>{" "}
            {selectedSession && formatDisplayDate(selectedSession.scheduledStartAt)} (
            {selectedSession &&
              formatDisplayTime(selectedSession.scheduledStartAt, selectedSession.scheduledEndAt)}
            )
          </div>

          <Input
            label="New Date"
            type="date"
            required
            value={rescheduleDate}
            onChange={(e) => setRescheduleDate(e.target.value)}
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="New Start Time"
              type="time"
              required
              value={rescheduleStartTime}
              onChange={(e) => setRescheduleStartTime(e.target.value)}
            />
            <Input
              label="New End Time"
              type="time"
              required
              value={rescheduleEndTime}
              onChange={(e) => setRescheduleEndTime(e.target.value)}
            />
          </div>

          <Input
            label="Reason for Rescheduling (Optional)"
            placeholder="e.g. Instructor schedule conflict"
            value={rescheduleReason}
            onChange={(e) => setRescheduleReason(e.target.value)}
            helperText="Recorded for administrative tracking."
          />

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRescheduleModalOpen(false)}
              disabled={isRescheduling}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isRescheduling}>
              Confirm Reschedule
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Zoom / Live Link Modal */}
      <Modal
        isOpen={liveUrlModalOpen}
        onClose={() => setLiveUrlModalOpen(false)}
        title="Zoom / Live Lesson Link"
        subtitle={`Configure live classroom meeting URL for Week ${selectedSession?.sessionNumber}.`}
        maxWidth="md"
      >
        <form onSubmit={handleLiveUrlSubmit} className="flex flex-col gap-4">
          {liveUrlError && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-xs text-rose-700 rounded-lg">
              {liveUrlError}
            </div>
          )}

          <Input
            label="Live Meeting URL"
            type="url"
            placeholder="https://zoom.us/j/987654321?pwd=..."
            value={liveUrlInput}
            onChange={(e) => setLiveUrlInput(e.target.value)}
            helperText="Valid HTTPS meeting link. Secrets and credentials are not exposed."
          />

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLiveUrlModalOpen(false)}
              disabled={isUpdatingUrl}
            >
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isUpdatingUrl}>
              Save Link
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirmation for Rescheduling */}
      <ConfirmationModal
        isOpen={confirmRescheduleOpen}
        title="Reschedule Session?"
        message={`Are you sure you want to reschedule Week ${selectedSession?.sessionNumber} to ${rescheduleDate} (${rescheduleStartTime} - ${rescheduleEndTime})?`}
        confirmLabel="Yes, Reschedule"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={isRescheduling}
        onConfirm={executeReschedule}
        onCancel={() => setConfirmRescheduleOpen(false)}
      />

      {/* Confirmation for Live URL */}
      <ConfirmationModal
        isOpen={confirmLiveUrlOpen}
        title="Update Live Lesson Link?"
        message={`Are you sure you want to update the live lesson URL for Week ${selectedSession?.sessionNumber}?`}
        confirmLabel="Yes, Update"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={isUpdatingUrl}
        onConfirm={executeLiveUrl}
        onCancel={() => setConfirmLiveUrlOpen(false)}
      />
    </div>
  );
}
