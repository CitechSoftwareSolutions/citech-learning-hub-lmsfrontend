"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { LecturerSelect, PeriodPicker, StatCard } from "@/components/lecturer/EarningsStatement";
import { ClassTimesModal } from "@/components/courses/SessionEditModals";
import {
  describeRate,
  formatMoney,
  getPaySummary,
  periodFor,
  setClassLecturer,
  setClassTimes,
  type ClassMissingTimes,
  type PaySummary,
  type Period,
} from "@/services/lecturerPay.service";

export default function LecturerEarningsPage() {
  const [period, setPeriod] = useState<Period>(() => periodFor("this-month"));
  const [data, setData] = useState<PaySummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [timing, setTiming] = useState<ClassMissingTimes | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setData(await getPaySummary(period));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load earnings.");
    }
  }, [period]);
  useEffect(() => {
    load();
  }, [load]);

  const assign = async (sessionId: number, instructorId: number | null) => {
    try {
      await setClassLecturer(sessionId, instructorId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Lecturer Earnings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Hourly lecturers earn for every class they teach; revenue-share lecturers earn a percentage of what students
          pay for their batches. Open a lecturer to set their pay and record payments.
        </p>
      </div>

      <PeriodPicker onChange={setPeriod} />
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {!data ? (
        <p className="text-sm text-slate-500">Loading earnings…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <StatCard label="Earned in period" value={formatMoney(data.totals.earned)} tone="emerald" />
            <StatCard label="Paid in period" value={formatMoney(data.totals.paidOut)} />
            <StatCard label="Balance to pay (all time)" value={formatMoney(data.totals.balance)} tone="amber" />
          </div>

          {data.classesMissingTimes.length > 0 && (
            <section className="rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/30">
              <h2 className="font-semibold text-rose-900 dark:text-rose-200">Classes missing a start or end time</h2>
              <p className="mt-0.5 text-sm text-rose-800 dark:text-rose-300">
                The lecturer did not press Start or End class, so these are not paid yet. Record the real times.
              </p>
              <ul className="mt-3 divide-y divide-rose-200/70 dark:divide-rose-900">
                {data.classesMissingTimes.map((c) => (
                  <li key={c.sessionId} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium text-slate-800 dark:text-slate-100">{c.title || `Session ${c.sessionNumber}`}</span>
                      <span className="text-slate-500">
                        {" "}
                        · {c.courseName} – {c.batchName} ·{" "}
                        {new Date(c.scheduledStartAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                      </span>
                      <span className="ml-2 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950">
                        {c.problem === "NOT_ENDED"
                          ? `Started ${new Date(c.actualStartAt as string).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}, never ended`
                          : "Never started"}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setTiming(c)}
                      className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950 dark:text-rose-200"
                    >
                      Record times
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.unassignedClasses.length > 0 && (
            <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/30">
              <h2 className="font-semibold text-amber-900 dark:text-amber-200">Classes that need a lecturer</h2>
              <p className="mt-0.5 text-sm text-amber-800 dark:text-amber-300">
                These batches have more than one lecturer (or none) and the class was not started by a lecturer, so
                choose who taught it.
              </p>
              <ul className="mt-3 divide-y divide-amber-200/70 dark:divide-amber-900">
                {data.unassignedClasses.map((c) => (
                  <li key={c.sessionId} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="font-medium text-slate-800 dark:text-slate-100">{c.title || `Session ${c.sessionNumber}`}</span>
                      <span className="text-slate-500">
                        {" "}
                        · {c.courseName} – {c.batchName} · {new Date(c.startAt).toLocaleDateString([], { day: "numeric", month: "short" })} ·{" "}
                        {c.hours} h
                      </span>
                    </span>
                    <LecturerSelect value={null} lecturers={data.lecturers} onChange={(id) => id && assign(c.sessionId, id)} placeholder="Choose lecturer" />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.lecturers.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
              No lecturers yet. Add them under{" "}
              <Link href="/admin/lecturers" className="font-semibold text-brand-600">
                Lecturers
              </Link>
              .
            </p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800/60">
                  <tr>
                    <th className="px-4 py-3">Lecturer</th>
                    <th className="px-4 py-3">Pay method</th>
                    <th className="px-4 py-3 text-right">Hours</th>
                    <th className="px-4 py-3 text-right">Earned</th>
                    <th className="px-4 py-3 text-right">Paid</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                    <th className="w-8" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {data.lecturers.map((l) => {
                    const href = `/admin/lecturer-earnings/${l.instructorId}`;
                    const owed = Object.values(l.balance).some((v) => v > 0);
                    return (
                      <tr key={l.instructorId} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-3">
                          <Link href={href} className="font-semibold text-slate-900 hover:text-brand-700 dark:text-white">
                            {l.fullName}
                          </Link>
                          {l.status !== "ACTIVE" && <span className="ml-2 text-xs font-semibold text-red-600">Inactive</span>}
                          <p className="text-xs text-slate-500">{l.email}</p>
                        </td>
                        <td className={`px-4 py-3 ${l.currentRate ? "text-slate-700 dark:text-slate-200" : "font-semibold text-amber-600"}`}>
                          {describeRate(l.currentRate)}
                        </td>
                        <td className="px-4 py-3 text-right">{l.hours || "–"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-emerald-700 dark:text-emerald-400">{formatMoney(l.earned)}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">{formatMoney(l.paidOut)}</td>
                        <td className={`whitespace-nowrap px-4 py-3 text-right font-semibold ${owed ? "text-amber-600" : "text-slate-500"}`}>{formatMoney(l.balance)}</td>
                        <td className="px-2">
                          <Link href={href} aria-label={`Open ${l.fullName}`} className="text-slate-400 hover:text-brand-600">
                            <ChevronRight className="h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
      <ClassTimesModal
        isOpen={Boolean(timing)}
        session={timing}
        onClose={() => setTiming(null)}
        onSave={async (times) => {
          if (!timing) return;
          await setClassTimes(timing.sessionId, times);
          setTiming(null);
          await load();
        }}
      />
    </div>
  );
}
