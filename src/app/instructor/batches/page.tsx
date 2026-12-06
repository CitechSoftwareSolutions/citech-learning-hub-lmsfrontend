"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { CalendarDays, Layers, Users } from "lucide-react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { getLecturerBatches, type LecturerBatch } from "@/services/lecturer.service";

const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function LecturerBatchesPage() {
  const [batches, setBatches] = useState<LecturerBatch[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getLecturerBatches().then(setBatches, (err) => setError(err instanceof Error ? err.message : "Could not load your batches."));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Batches</h1>
        <p className="mt-1 text-sm text-slate-500">The batches you teach: their schedule, students and live class attendance.</p>
      </div>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {!batches && !error && <div className="py-16 text-center"><LearningLoader text="Loading batches…" /></div>}
      {batches && batches.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Layers className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-semibold text-slate-700 dark:text-slate-200">No batches yet</p>
          <p className="mt-1 text-sm text-slate-500">An administrator assigns you to courses or batches.</p>
        </div>
      )}
      {batches && batches.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {batches.map((b) => (
            <Link
              key={b.batchId}
              href={`/instructor/batches/${b.batchId}`}
              className="group rounded-2xl border border-slate-200 bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold uppercase tracking-wide text-brand-600">{b.courseName}</p>
                  <h2 className="mt-1 truncate text-lg font-bold text-slate-900 dark:text-white">{b.batchName}</h2>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    b.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {b.status === "ACTIVE" ? "Active" : b.status.toLowerCase()}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4 text-slate-400" /> {b.studentCount} students</span>
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-slate-400" /> {b.sessionCount} sessions</span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {fmtDate(b.startDate)} – {fmtDate(b.endDate)}
              </p>
              <div className="mt-4 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                {b.nextSession
                  ? `Next: ${b.nextSession.title || "Session"} · ${new Date(b.nextSession.scheduledStartAt).toLocaleString([], {
                      weekday: "short",
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}`
                  : "No upcoming sessions"}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
