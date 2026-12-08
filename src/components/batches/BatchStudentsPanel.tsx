"use client";

import React, { useCallback, useEffect, useState } from "react";
import { getBatches, getBatchStudents, removeBatchStudent, updateBatchStudent } from "../../services/batch.service";
import type { Batch, BatchStudent, EnrollmentStatus } from "../../types/batch.types";
import { STUDENT_TEAM_LABELS } from "../../types/material.types";
import { Button } from "../ui/Button";
import { RefreshCwIcon, Trash2Icon, UserPlusIcon, UsersIcon } from "../ui/Icons";

interface BatchStudentsPanelProps {
  batch: Batch;
  /** Bump to reload the list (e.g. after a student was assigned) */
  version: number;
  onAssignClick: () => void;
  /** The batch's student count changed (a student was removed or moved out) */
  onChanged: () => void;
  onToast: (type: "success" | "error", message: string, title?: string) => void;
}

const STATUS_OPTIONS: { value: EnrollmentStatus; label: string }[] = [
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
  { value: "COMPLETED", label: "Completed" },
];

const selectClass =
  "h-8 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200";

/**
 * The students in a batch: change their status, move them to another batch of the same course,
 * or take them out (only when they have no payments in the batch).
 */
export function BatchStudentsPanel({ batch, version, onAssignClick, onChanged, onToast }: BatchStudentsPanelProps) {
  const [students, setStudents] = useState<BatchStudent[] | null>(null);
  const [otherBatches, setOtherBatches] = useState<Batch[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, batches] = await Promise.all([
        getBatchStudents(batch.batchId),
        getBatches({ courseId: batch.courseId, sortBy: "createdAt", sortOrder: "desc" }),
      ]);
      setError(null);
      setStudents(list);
      setOtherBatches(batches.filter((b) => b.batchId !== batch.batchId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the students");
      setStudents([]);
    }
  }, [batch.batchId, batch.courseId]);

  useEffect(() => {
    load();
  }, [load, version]);

  const run = async (enrollmentId: number, action: () => Promise<unknown>, success: string, changesCount: boolean) => {
    setBusyId(enrollmentId);
    try {
      await action();
      onToast("success", success);
      await load();
      if (changesCount) onChanged();
    } catch (err) {
      onToast("error", err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusyId(null);
      setConfirmRemoveId(null);
    }
  };

  const count = students?.filter((s) => s.status !== "COMPLETED").length ?? 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Students {students ? `(${students.length})` : ""}
          <span className="ml-2 normal-case tracking-normal font-medium text-slate-400">
            {students ? `${count} of ${batch.capacity} places taken` : ""}
          </span>
        </h4>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={load}
            title="Reload students"
            aria-label="Reload students"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RefreshCwIcon className="w-3.5 h-3.5" />
          </button>
          <Button size="sm" variant="primary" onClick={onAssignClick} leftIcon={<UserPlusIcon className="w-4 h-4" />}>
            Add student
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40 overflow-hidden">
        {students === null ? (
          <p className="p-4 text-xs text-slate-400">Loading students…</p>
        ) : error ? (
          <p className="p-4 text-xs text-rose-600 dark:text-rose-400">{error}</p>
        ) : students.length === 0 ? (
          <div className="p-5 flex flex-col items-center text-center gap-1.5">
            <UsersIcon className="w-6 h-6 text-slate-300" />
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">No students in this batch yet</p>
            <p className="text-[11px] text-slate-400 max-w-xs">
              Students join automatically when their bank slip is approved, or add one with &ldquo;Add student&rdquo;.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.map((s) => {
              const busy = busyId === s.enrollmentId;
              return (
                <li key={s.enrollmentId} className="p-3 flex flex-col gap-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {s.fullName}
                        <span className="ml-2 font-mono text-[10px] font-medium text-slate-400">{s.studentCode}</span>
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {s.email}
                        {s.phone ? ` · ${s.phone}` : ""}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {STUDENT_TEAM_LABELS[s.team] || s.team} · joined {new Date(s.enrolledAt).toLocaleDateString()}
                        {s.hasPayments ? " · has payments" : ""}
                      </p>
                    </div>
                    {confirmRemoveId === s.enrollmentId ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[11px] text-slate-500">Remove?</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmRemoveId(null)}
                          disabled={busy}
                        >
                          No
                        </Button>
                        <Button
                          size="sm"
                          variant="primary"
                          isLoading={busy}
                          className="bg-rose-600 hover:bg-rose-700"
                          onClick={() =>
                            run(
                              s.enrollmentId,
                              () => removeBatchStudent(batch.batchId, s.enrollmentId),
                              `${s.fullName} was removed from ${batch.batchName}`,
                              true
                            )
                          }
                        >
                          Yes, remove
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || s.hasPayments}
                        onClick={() => setConfirmRemoveId(s.enrollmentId)}
                        title={
                          s.hasPayments
                            ? "Has payments in this batch: move them or set them to Suspended instead"
                            : "Remove from this batch"
                        }
                        aria-label={`Remove ${s.fullName} from this batch`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                      >
                        <Trash2Icon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      Status
                      <select
                        className={selectClass}
                        value={s.status}
                        disabled={busy}
                        onChange={(e) =>
                          run(
                            s.enrollmentId,
                            () => updateBatchStudent(batch.batchId, s.enrollmentId, { status: e.target.value as EnrollmentStatus }),
                            `${s.fullName} is now ${e.target.value.toLowerCase()}`,
                            true
                          )
                        }
                      >
                        {STATUS_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      Move to
                      <select
                        className={selectClass}
                        value=""
                        disabled={busy || otherBatches.length === 0}
                        onChange={(e) => {
                          const target = otherBatches.find((b) => b.batchId === Number(e.target.value));
                          if (!target) return;
                          run(
                            s.enrollmentId,
                            () => updateBatchStudent(batch.batchId, s.enrollmentId, { targetBatchId: target.batchId }),
                            `${s.fullName} was moved to ${target.batchName}`,
                            true
                          );
                        }}
                      >
                        <option value="">
                          {otherBatches.length === 0 ? "No other batch in this course" : "Choose a batch…"}
                        </option>
                        {otherBatches.map((b) => {
                          const taken = b._count?.enrollments;
                          const full = taken !== undefined && taken >= b.capacity;
                          return (
                            <option key={b.batchId} value={b.batchId} disabled={full}>
                              {b.batchName}
                              {taken !== undefined ? ` (${taken}/${b.capacity}${full ? ", full" : ""})` : ""}
                            </option>
                          );
                        })}
                      </select>
                    </label>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
