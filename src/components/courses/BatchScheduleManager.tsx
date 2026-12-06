"use client";

import React, { useCallback, useEffect, useState } from "react";
import type { CourseSession } from "../../types/course.types";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { CourseSessionList } from "./CourseSessionList";
import { CourseScheduleBuilder, ScheduleBuilderValues } from "./CourseScheduleBuilder";
import { ExtraSessionModal } from "./ExtraSessionModal";
import { ZoomLinkModal } from "./SessionEditModals";
import { setBatchZoomLink } from "../../services/live.service";
import { setClassTimes } from "../../services/lecturerPay.service";
import {
  addExtraSession,
  deleteUpcomingSession,
  generateBatchSchedule,
  getBatchSessions,
  rescheduleSession,
  updateSession,
} from "../../services/course.service";

interface BatchScheduleManagerProps {
  batchId: number;
  batchName: string;
  /** The course length, used as the default number of weeks for a new schedule */
  courseWeeks?: number;
  /** Where "Start class" opens the live classroom */
  liveBasePath?: string;
  /** Called after any change (e.g. so a course view can refresh) */
  onChanged?: () => void;
}

const todayInput = () => new Date().toISOString().slice(0, 10);

/**
 * A batch's lecture schedule: every session with Start class / Reschedule / Remove, plus
 * "Add extra session" and setting or changing the weekly schedule. Changing the weekly
 * schedule replaces only the sessions that have not started; past ones are kept.
 */
export function BatchScheduleManager({ batchId, batchName, courseWeeks = 12, liveBasePath = "/admin/live", onChanged }: BatchScheduleManagerProps) {
  const [sessions, setSessions] = useState<CourseSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [extraOpen, setExtraOpen] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const [weeklyError, setWeeklyError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [values, setValues] = useState<ScheduleBuilderValues>({
    startDate: todayInput(),
    academicWeeks: courseWeeks,
    recurringDay: 6,
    startTime: "18:00",
    endTime: "20:00",
    timezone: "Asia/Colombo",
  });

  const load = useCallback(
    () =>
      getBatchSessions(batchId).then(
        // In date order, so an extra session sits between the weekly ones
        (list) => setSessions([...list].sort((a, b) => new Date(a.scheduledStartAt).getTime() - new Date(b.scheduledStartAt).getTime())),
        (err) => setError(err instanceof Error ? err.message : "Could not load the schedule.")
      ),
    [batchId]
  );
  useEffect(() => {
    load();
  }, [load]);

  const changed = async () => {
    await load();
    onChanged?.();
  };

  const now = Date.now();
  const hasSessions = Boolean(sessions && sessions.length > 0);
  const upcomingCount = sessions?.filter((s) => new Date(s.scheduledStartAt).getTime() > now).length ?? 0;

  const openWeekly = () => {
    // Start from the current weekly pattern when there is one
    const next = sessions?.find((s) => new Date(s.scheduledStartAt).getTime() > now) ?? sessions?.[0];
    if (next) {
      const start = new Date(next.scheduledStartAt);
      const end = new Date(next.scheduledEndAt);
      setValues((v) => ({
        ...v,
        startDate: todayInput(),
        recurringDay: start.getDay(),
        startTime: start.toTimeString().slice(0, 5),
        endTime: end.toTimeString().slice(0, 5),
        timezone: next.timezone || v.timezone,
        academicWeeks: Math.max(1, upcomingCount || courseWeeks),
      }));
    }
    setWeeklyError(null);
    setWeeklyOpen(true);
  };

  const saveWeekly = async (e: React.FormEvent) => {
    e.preventDefault();
    setWeeklyError(null);
    if (!values.startDate) return setWeeklyError("Choose the first date.");
    if (values.endTime <= values.startTime) return setWeeklyError("The end time must be after the start time.");
    setSaving(true);
    try {
      await generateBatchSchedule(batchId, {
        startDate: values.startDate,
        academicWeeks: Number(values.academicWeeks) || courseWeeks,
        recurringDays: [values.recurringDay],
        startTime: values.startTime,
        endTime: values.endTime,
        timezone: values.timezone,
        replaceUpcoming: hasSessions,
      });
      setWeeklyOpen(false);
      await changed();
    } catch (err) {
      setWeeklyError(err instanceof Error ? err.message : "Could not save the schedule.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {sessions === null
            ? "Loading schedule…"
            : hasSessions
              ? `${sessions.length} sessions · ${upcomingCount} upcoming`
              : "No sessions scheduled yet."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant="outline" onClick={() => setZoomOpen(true)}>
            Zoom link
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setExtraOpen(true)}>
            + Add extra session
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={openWeekly}>
            {hasSessions ? "Change weekly schedule" : "Create weekly schedule"}
          </Button>
        </div>
      </div>

      {error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p>}
      {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{notice}</p>}

      {sessions && (
        <CourseSessionList
          sessions={sessions}
          liveBasePath={liveBasePath}
          onReschedule={async (sessionId, data) => {
            await rescheduleSession(sessionId, data);
            await changed();
          }}
          onRemove={async (sessionId) => {
            await deleteUpcomingSession(sessionId);
            await changed();
          }}
          onSetZoomLink={async (sessionId, liveUrl) => {
            await updateSession(sessionId, { liveUrl: liveUrl || null });
            await changed();
          }}
          onSetTimes={async (sessionId, times) => {
            await setClassTimes(sessionId, times);
            await changed();
          }}
          onChanged={changed}
        />
      )}

      <ZoomLinkModal
        isOpen={zoomOpen}
        withScope
        title="Zoom link for this batch"
        subtitle={`${batchName} · classes with a Zoom link are held on Zoom; without one, in the LMS classroom`}
        initialUrl={sessions?.find((s) => s.liveUrl && new Date(s.scheduledStartAt).getTime() > now)?.liveUrl ?? ""}
        onClose={() => setZoomOpen(false)}
        onSave={async (url, scope) => {
          const res = await setBatchZoomLink(batchId, url, scope);
          setZoomOpen(false);
          setNotice(url ? `Zoom link saved on ${res.updated} class${res.updated === 1 ? "" : "es"}.` : `Zoom link removed from ${res.updated} class${res.updated === 1 ? "" : "es"}.`);
          await changed();
        }}
      />

      <ExtraSessionModal
        isOpen={extraOpen}
        batchName={batchName}
        onClose={() => setExtraOpen(false)}
        onSubmit={async (input) => {
          await addExtraSession(batchId, input);
          await changed();
        }}
      />

      <Modal
        isOpen={weeklyOpen}
        onClose={() => setWeeklyOpen(false)}
        title={hasSessions ? "Change weekly schedule" : "Create weekly schedule"}
        subtitle={batchName}
        maxWidth="lg"
      >
        <form onSubmit={saveWeekly} className="flex flex-col gap-4">
          {hasSessions && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/20 dark:text-amber-200">
              The {upcomingCount} upcoming session{upcomingCount === 1 ? "" : "s"} will be replaced by the new weekly
              day and time. Sessions that have already started or passed stay as they are. To move just one session,
              use Reschedule on it instead.
            </div>
          )}
          <Input
            label="Number of weeks"
            type="number"
            min={1}
            max={104}
            step={1}
            value={String(values.academicWeeks)}
            onChange={(e) => setValues((p) => ({ ...p, academicWeeks: Math.max(1, Math.min(104, Number(e.target.value) || 1)) }))}
            helperText="How many weekly sessions to schedule from the first date."
          />
          <CourseScheduleBuilder values={values} onChange={(u) => setValues((p) => ({ ...p, ...u }))} />
          {weeklyError && <p className="text-xs text-rose-600">{weeklyError}</p>}
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <Button type="button" variant="outline" onClick={() => setWeeklyOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              {hasSessions ? "Replace upcoming sessions" : "Create schedule"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
