"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Plus, Search, Trash2, Video } from "lucide-react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { ExtraSessionModal } from "@/components/courses/ExtraSessionModal";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { ClassStartEnd } from "@/components/live/ClassStartEnd";
import { addExtraSession, deleteUpcomingSession } from "@/services/course.service";
import { LecturerMaterialsPanel } from "@/components/lecturer/LecturerMaterialsPanel";
import { LecturerRecordingsPanel } from "@/components/lecturer/LecturerRecordingsPanel";
import { getLecturerBatch, type LecturerBatchDetail, type LecturerSession } from "@/services/lecturer.service";

type Tab = "schedule" | "students" | "materials" | "recordings";

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export default function LecturerBatchPage() {
  const params = useParams<{ id: string }>();
  const batchId = Number(params.id);
  const [batch, setBatch] = useState<LecturerBatchDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("schedule");
  const [extraOpen, setExtraOpen] = useState(false);
  const [removing, setRemoving] = useState<LecturerSession | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const load = useCallback(
    () => getLecturerBatch(batchId).then(setBatch, (err) => setError(err instanceof Error ? err.message : "Could not load the batch.")),
    [batchId]
  );
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!batch) return <div className="py-20 text-center"><LearningLoader text="Loading batch…" /></div>;

  const now = Date.now();
  const students = batch.students.filter((s) =>
    `${s.fullName} ${s.studentCode} ${s.email}`.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start gap-4">
        <Link
          href="/instructor/batches"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" /> My batches
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">{batch.courseName}</p>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{batch.batchName}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {batch.students.length} students · {batch.sessions.length} sessions ({batch.heldSessions} held)
          </p>
        </div>
      </div>

      <div className="flex w-fit max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-1 text-sm dark:border-slate-800 dark:bg-slate-900">
        {(
          [
            ["schedule", "Schedule"],
            ["students", `Students (${batch.students.length})`],
            ["materials", "Materials"],
            ["recordings", "Recordings"],
          ] as [Tab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-lg px-4 py-1.5 font-semibold transition-colors ${
              tab === key ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {actionError && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>}

      {tab === "schedule" && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setExtraOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              <Plus className="h-4 w-4" /> Add extra session
            </button>
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Session</th>
                  <th className="px-4 py-3">Date & time</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {batch.sessions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">No sessions scheduled yet.</td>
                  </tr>
                )}
                {batch.sessions.map((s) => {
                  const upcoming = new Date(s.scheduledStartAt).getTime() > now && !s.actualStartAt;
                  return (
                    <tr key={s.sessionId} className={s.status === "CANCELLED" ? "opacity-50" : ""}>
                      <td className="px-4 py-3 font-semibold text-brand-700 dark:text-brand-300">{s.sessionNumber}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800 dark:text-slate-100">
                          {s.title || "Session"}
                          <span className={`ml-2 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-bold ${s.mode === "zoom" ? "bg-sky-50 text-sky-700" : "bg-brand-50 text-brand-700"}`}>
                            {s.mode === "zoom" ? "Zoom" : "LMS classroom"}
                          </span>
                        </p>
                        {(s.status === "RESCHEDULED" || s.status === "CANCELLED") && <p className="text-xs text-amber-700">{s.status.toLowerCase()}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {fmtDay(s.scheduledStartAt)}
                        <span className="block text-xs text-slate-500">
                          {fmtTime(s.scheduledStartAt)} – {fmtTime(s.scheduledEndAt)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {!upcoming ? `${s.joinedCount} / ${batch.students.length}` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          {s.status !== "CANCELLED" && (s.liveState !== "UPCOMING" || s.actualStartAt) && (
                            <ClassStartEnd
                              size="sm"
                              sessionId={s.sessionId}
                              mode={s.mode}
                              zoomUrl={s.zoomUrl}
                              actualStartAt={s.actualStartAt}
                              actualEndAt={s.actualEndAt}
                              scheduledStartAt={s.scheduledStartAt}
                              scheduledEndAt={s.scheduledEndAt}
                              roomHref={`/instructor/live/course-session/${s.sessionId}`}
                              onChanged={load}
                            />
                          )}
                          {upcoming && (
                            <button
                              type="button"
                              onClick={() => {
                                setActionError(null);
                                setRemoving(s);
                              }}
                              aria-label="Remove session"
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Press &ldquo;Start class&rdquo; when the class begins (from 15 minutes before) and &ldquo;End class&rdquo; when it
            finishes: these times are recorded for your pay. Zoom classes open the batch&apos;s Zoom meeting; the
            coordinator handles the rest. &ldquo;Joined&rdquo; counts students who entered the LMS classroom.
          </p>
        </div>
      )}

      {tab === "students" && (
        <div className="space-y-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search students"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-900"
            />
          </div>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-950">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Live classes joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {students.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">No students found.</td>
                  </tr>
                )}
                {students.map((s) => (
                  <tr key={s.studentId}>
                    <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-100">{s.fullName}</td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{s.studentCode}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.email}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{s.phone || "—"}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {s.liveClassesJoined} / {batch.heldSessions}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "materials" && <LecturerMaterialsPanel batchId={batch.batchId} modules={batch.modules} durationWeeks={batch.durationWeeks} />}
      {tab === "recordings" && <LecturerRecordingsPanel batchId={batch.batchId} modules={batch.modules} />}

      <ExtraSessionModal
        isOpen={extraOpen}
        batchName={batch.batchName}
        onClose={() => setExtraOpen(false)}
        onSubmit={async (input) => {
          await addExtraSession(batch.batchId, input);
          await load();
        }}
      />
      <ConfirmationModal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await deleteUpcomingSession(removing.sessionId);
            await load();
          } catch (err) {
            setActionError(err instanceof Error ? err.message : "Could not remove the session.");
          } finally {
            setRemoving(null);
          }
        }}
        title="Remove this session?"
        message={`${removing?.title || "This session"} on ${removing ? fmtDay(removing.scheduledStartAt) : ""} will be removed from the schedule.`}
        confirmText="Remove session"
        variant="danger"
      />
    </div>
  );
}
