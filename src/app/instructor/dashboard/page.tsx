"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CalendarClock, Layers, Users, Video } from "lucide-react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { formatLiveTime } from "@/components/live/LiveClassList";
import { getLecturerOverview, type LecturerOverview } from "@/services/lecturer.service";

export default function LecturerDashboardPage() {
  const [data, setData] = useState<LecturerOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getLecturerOverview().then(setData, (err) => setError(err instanceof Error ? err.message : "Could not load your dashboard."));
  }, []);

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!data) return <div className="py-20 text-center"><LearningLoader text="Loading your dashboard…" /></div>;

  const stats = [
    { label: "Batches you teach", value: data.stats.batches, sub: `${data.stats.activeBatches} active`, icon: Layers },
    { label: "Students", value: data.stats.students, sub: "across your batches", icon: Users },
    { label: "Classes this week", value: data.stats.classesThisWeek, sub: "in the live classroom", icon: CalendarClock },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome, {data.lecturer.fullName}</h1>
        <p className="mt-1 text-sm text-slate-500">
          {data.lecturer.specialization ? `${data.lecturer.specialization} · ` : ""}Your teaching at a glance.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{s.label}</p>
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                <s.icon className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900 dark:text-white">{s.value}</p>
            <p className="mt-1 text-xs text-slate-500">{s.sub}</p>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900 dark:text-white">Next classes</h2>
          <Link href="/instructor/live" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline dark:text-brand-300">
            All live classes <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {data.nextClasses.length === 0 ? (
          <p className="text-sm text-slate-500">No classes coming up in the live classroom.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.nextClasses.map((c) => (
              <li key={`${c.kind}-${c.id}`} className="flex flex-wrap items-center gap-3 py-3">
                <Video className="h-4 w-4 text-brand-600" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800 dark:text-slate-100">{c.title}</p>
                  <p className="truncate text-xs text-slate-500">
                    {c.subtitle} · {formatLiveTime(c.startsAt, c.endsAt)}
                  </p>
                </div>
                {c.state === "OPEN" ? (
                  <Link
                    href={`/instructor/live/${c.kind}/${c.id}`}
                    className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                  >
                    Start class
                  </Link>
                ) : (
                  <span className="text-xs text-slate-500">
                    Opens {new Date(c.opensAt).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
