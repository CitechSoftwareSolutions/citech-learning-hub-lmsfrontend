import React, { useState } from "react";
import Link from "next/link";
import { CourseSession } from "../../types/course.types";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { ClassStartEnd, formatDuration } from "../live/ClassStartEnd";
import { ClassTimesModal, ZoomLinkModal } from "./SessionEditModals";

interface CourseSessionListProps {
  sessions: CourseSession[];
  onReschedule: (
    sessionId: number,
    data: { scheduledStartAt: string; scheduledEndAt: string; rescheduleReason?: string }
  ) => Promise<void>;
  /** Remove a session that has not started (shown only when given) */
  onRemove?: (sessionId: number) => Promise<void>;
  /** Where "Start class" opens the live classroom, e.g. /admin/live (omit to hide it) */
  liveBasePath?: string;
  /** Set or remove one class's Zoom link (admin) */
  onSetZoomLink?: (sessionId: number, liveUrl: string) => Promise<void>;
  /** Record or correct when a class really started and ended (admin) */
  onSetTimes?: (sessionId: number, times: { actualStartAt: string | null; actualEndAt: string | null }) => Promise<void>;
  /** Refresh after Start / End */
  onChanged?: () => void;
}

/** Hosts can open the classroom from 60 minutes before the start until 30 minutes after the end */
function isOpenForHost(s: CourseSession, now: number) {
  return (
    s.status !== "CANCELLED" &&
    now >= new Date(s.scheduledStartAt).getTime() - 60 * 60 * 1000 &&
    now <= new Date(s.scheduledEndAt).getTime() + 30 * 60 * 1000
  );
}

export function CourseSessionList({
  sessions,
  onReschedule,
  onRemove,
  liveBasePath,
  onSetZoomLink,
  onSetTimes,
  onChanged,
}: CourseSessionListProps) {
  const [zoomTarget, setZoomTarget] = useState<CourseSession | null>(null);
  const [timesTarget, setTimesTarget] = useState<CourseSession | null>(null);
  const [now] = useState(() => Date.now());
  const [removeTarget, setRemoveTarget] = useState<CourseSession | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<CourseSession | null>(null);
  const [rescheduleModalOpen, setRescheduleModalOpen] = useState(false);

  // Reschedule form state
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleStartTime, setRescheduleStartTime] = useState("18:00");
  const [rescheduleEndTime, setRescheduleEndTime] = useState("20:00");
  const [rescheduleReason, setRescheduleReason] = useState("");
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);
  const [isRescheduling, setIsRescheduling] = useState(false);

  // Confirmations
  const [confirmRescheduleOpen, setConfirmRescheduleOpen] = useState(false);

  function openRescheduleModal(session: CourseSession) {
    setSelectedSession(session);
    const start = new Date(session.scheduledStartAt);
    const end = new Date(session.scheduledEndAt);

    // The local calendar date (toISOString would give the UTC date, a day off for early sessions)
    const pad = (n: number) => String(n).padStart(2, "0");
    setRescheduleDate(`${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`);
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

    // "yyyy-mm-dd" with a time is read as local time; on its own it would be UTC midnight
    const newStart = new Date(`${rescheduleDate}T00:00`);
    newStart.setHours(startH, startM, 0, 0);

    const newEnd = new Date(`${rescheduleDate}T00:00`);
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
              <th className="py-2.5 px-3">Session</th>
              <th className="py-2.5 px-3">When</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-slate-700 dark:text-slate-300">
            {sessions.map((s) => {
              const isRescheduled = s.status === "RESCHEDULED";
              return (
                <tr key={s.sessionId} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="py-3 px-3">
                    <div className="font-semibold text-brand-800 dark:text-brand-400">#{s.sessionNumber}</div>
                    {s.title && <div className="text-[10px] text-slate-500 dark:text-slate-400 max-w-[160px] truncate" title={s.title}>{s.title}</div>}
                    <div className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-bold ${s.liveUrl ? "bg-sky-50 text-sky-700 dark:bg-sky-950 dark:text-sky-300" : "bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300"}`}>
                      {s.liveUrl ? "Zoom" : "LMS classroom"}
                    </div>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {formatDisplayDate(s.scheduledStartAt)}
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {formatDisplayTime(s.scheduledStartAt, s.scheduledEndAt)}
                    </div>
                    {isRescheduled && s.originalStartAt && (
                      <div className="text-[10px] text-amber-700 dark:text-amber-400 font-normal">
                        Originally: {formatDisplayDate(s.originalStartAt)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    {s.actualStartAt && s.actualEndAt ? (
                      <div className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        Held {new Date(s.actualStartAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}–
                        {new Date(s.actualEndAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                        <div className="text-[10px] text-slate-500">{formatDuration(new Date(s.actualEndAt).getTime() - new Date(s.actualStartAt).getTime())}</div>
                      </div>
                    ) : s.actualStartAt ? (
                      <Badge variant="success" size="sm">In progress</Badge>
                    ) : new Date(s.scheduledEndAt).getTime() < now && s.status !== "CANCELLED" ? (
                      <Badge variant="warning" size="sm">Not started</Badge>
                    ) : isRescheduled ? (
                      <Badge variant="warning" size="sm">
                        RESCHEDULED
                      </Badge>
                    ) : (
                      <Badge variant="success" size="sm">
                        Scheduled
                      </Badge>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {liveBasePath && (isOpenForHost(s, now) || (s.actualStartAt && !s.actualEndAt)) && !(s.actualStartAt && s.actualEndAt) && (
                        <ClassStartEnd
                          size="sm"
                          sessionId={s.sessionId}
                          mode={s.liveUrl ? "zoom" : "room"}
                          zoomUrl={s.liveUrl}
                          actualStartAt={s.actualStartAt}
                          actualEndAt={s.actualEndAt}
                          scheduledStartAt={s.scheduledStartAt}
                          scheduledEndAt={s.scheduledEndAt}
                          roomHref={`${liveBasePath}/course-session/${s.sessionId}`}
                          onChanged={onChanged}
                        />
                      )}
                      {onSetZoomLink && !s.actualStartAt && new Date(s.scheduledEndAt).getTime() > now && (
                        <Button type="button" size="sm" variant="outline" onClick={() => setZoomTarget(s)}>
                          Zoom link
                        </Button>
                      )}
                      {onSetTimes && (s.actualStartAt || new Date(s.scheduledStartAt).getTime() <= now) && (
                        <Button type="button" size="sm" variant="outline" onClick={() => setTimesTarget(s)}>
                          {s.actualStartAt ? "Edit times" : "Record times"}
                        </Button>
                      )}
                      {!s.actualStartAt && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openRescheduleModal(s)}
                        >
                          Reschedule
                        </Button>
                      )}
                      {onRemove && !s.actualStartAt && new Date(s.scheduledStartAt).getTime() > Date.now() && (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setRemoveError(null);
                            setRemoveTarget(s);
                          }}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {onSetZoomLink && (
        <ZoomLinkModal
          isOpen={Boolean(zoomTarget)}
          title={`Zoom link · session #${zoomTarget?.sessionNumber ?? ""}`}
          initialUrl={zoomTarget?.liveUrl ?? ""}
          onClose={() => setZoomTarget(null)}
          onSave={async (url) => {
            if (zoomTarget) await onSetZoomLink(zoomTarget.sessionId, url);
            setZoomTarget(null);
          }}
        />
      )}
      {onSetTimes && (
        <ClassTimesModal
          isOpen={Boolean(timesTarget)}
          session={timesTarget}
          onClose={() => setTimesTarget(null)}
          onSave={async (times) => {
            if (timesTarget) await onSetTimes(timesTarget.sessionId, times);
            setTimesTarget(null);
          }}
        />
      )}

      {/* Reschedule Modal */}
      <Modal
        isOpen={rescheduleModalOpen}
        onClose={() => setRescheduleModalOpen(false)}
        title={`Reschedule session #${selectedSession?.sessionNumber ?? ""}`}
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

      {/* Confirmation for Rescheduling */}
      <ConfirmationModal
        isOpen={confirmRescheduleOpen}
        title="Reschedule Session?"
        message={`Move session #${selectedSession?.sessionNumber ?? ""} to ${rescheduleDate} (${rescheduleStartTime} - ${rescheduleEndTime})?`}
        confirmLabel="Yes, Reschedule"
        cancelLabel="Cancel"
        variant="primary"
        isLoading={isRescheduling}
        onConfirm={executeReschedule}
        onCancel={() => setConfirmRescheduleOpen(false)}
      />

      {onRemove && (
        <ConfirmationModal
          isOpen={Boolean(removeTarget)}
          onClose={() => setRemoveTarget(null)}
          onConfirm={async () => {
            if (!removeTarget) return;
            try {
              await onRemove(removeTarget.sessionId);
              setRemoveTarget(null);
            } catch (err) {
              setRemoveError(err instanceof Error ? err.message : "Could not remove the session.");
              setRemoveTarget(null);
            }
          }}
          title="Remove this session?"
          message={`Session #${removeTarget?.sessionNumber ?? ""}${removeTarget?.title ? ` (${removeTarget.title})` : ""} will be removed from the schedule. Only sessions that have not started can be removed.`}
          confirmText="Remove session"
          variant="danger"
        />
      )}
      {removeError && <p className="text-xs text-rose-600">{removeError}</p>}
    </div>
  );
}
