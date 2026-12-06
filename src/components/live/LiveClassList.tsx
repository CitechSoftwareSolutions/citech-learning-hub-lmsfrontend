"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Radio, Video } from "lucide-react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { getLiveStatus, getMyLiveClasses, type LiveClass } from "@/services/live.service";
import { ClassStartEnd } from "./ClassStartEnd";

export function formatLiveTime(startsAt: string, endsAt: string) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const day = start.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
  const t = (d: Date) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return `${day}, ${t(start)} – ${t(end)}`;
}

const STATE_BADGE: Record<string, string> = {
  OPEN: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-900",
  UPCOMING: "bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-950 dark:text-brand-300 dark:ring-brand-900",
  ENDED: "bg-slate-100 text-slate-500 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700",
};

/**
 * Upcoming live classes for whoever is signed in. `basePath` is the role's own
 * area (/student/live, /instructor/live, /admin/live) so the class opens there.
 */
export function LiveClassList({ basePath, emptyHint }: { basePath: string; emptyHint?: string }) {
  const [classes, setClasses] = useState<LiveClass[] | null>(null);
  const [configured, setConfigured] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [list, status] = await Promise.all([getMyLiveClasses(), getLiveStatus()]);
        if (!cancelled) {
          setClasses(list);
          setConfigured(status.configured);
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load live classes.");
      }
    };
    load();
    // Refresh so "Join" appears on its own when a class opens
    const timer = setInterval(() => {
      setNow(Date.now());
      load();
    }, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>;
  if (!classes) return <div className="py-16 text-center"><LearningLoader text="Loading live classes…" /></div>;

  const visible = classes.filter((c) => c.state !== "ENDED");
  const ended = classes.filter((c) => c.state === "ENDED");

  return (
    <div className="space-y-4">
      {!configured && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-200">
          The live classroom is not connected yet (no Daily API key on the server). Classes are listed, but cannot be opened.
        </p>
      )}
      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <Video className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-semibold text-slate-700 dark:text-slate-200">No live classes coming up</p>
          <p className="mt-1 text-sm text-slate-500">{emptyHint || "Classes appear here when they are scheduled."}</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {visible.map((c) => (
            <LiveClassRow key={`${c.kind}-${c.id}`} c={c} basePath={basePath} now={now} onChanged={() => setNow(Date.now())} />
          ))}
        </ul>
      )}
      {ended.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
          <summary className="cursor-pointer font-semibold text-slate-600 dark:text-slate-300">Recently ended ({ended.length})</summary>
          <ul className="mt-3 grid gap-2">
            {ended.map((c) => (
              <li key={`${c.kind}-${c.id}`} className="flex flex-wrap justify-between gap-2 text-slate-500">
                <span>{c.title} · {c.subtitle}</span>
                <span>{formatLiveTime(c.startsAt, c.endsAt)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function LiveClassRow({ c, basePath, now }: { c: LiveClass; basePath: string; now: number; onChanged?: () => void }) {
  const open = c.state === "OPEN" || (c.state === "UPCOMING" && new Date(c.opensAt).getTime() <= now);
  const label = c.isHost ? "Start class" : "Join class";
  const hostOfCourseClass = c.isHost && c.kind === "course-session";
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 dark:bg-brand-950 dark:text-brand-300 dark:ring-brand-900">
        <Video className="h-5 w-5" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate font-semibold text-slate-900 dark:text-white">{c.title}</p>
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${STATE_BADGE[open ? "OPEN" : c.state] || STATE_BADGE.UPCOMING}`}>
            {open ? (
              <span className="inline-flex items-center gap-1"><Radio className="h-3 w-3" /> Open now</span>
            ) : (
              "Upcoming"
            )}
          </span>
          {c.isHost && <span className="text-[11px] font-semibold text-brand-600">Host</span>}
          {c.mode === "zoom" && (
            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-900">
              Zoom
            </span>
          )}
        </div>
        <p className="mt-0.5 truncate text-sm text-slate-500">{c.subtitle}</p>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">{formatLiveTime(c.startsAt, c.endsAt)}</p>
      </div>
      {hostOfCourseClass ? (
        <ClassStartEnd
          sessionId={c.id}
          mode={c.mode}
          zoomUrl={c.zoomUrl}
          actualStartAt={c.actualStartAt}
          actualEndAt={c.actualEndAt}
          scheduledStartAt={c.startsAt}
          scheduledEndAt={c.endsAt}
          roomHref={`${basePath}/${c.kind}/${c.id}`}
        />
      ) : c.mode === "zoom" ? (
        <span className="max-w-[14rem] text-right text-xs text-slate-500">
          This class is on Zoom. Use the link shared in your batch WhatsApp group.
        </span>
      ) : open ? (
        <Link
          href={`${basePath}/${c.kind}/${c.id}`}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {label}
        </Link>
      ) : (
        <span className="text-right text-xs text-slate-500">
          Opens {new Date(c.opensAt).toLocaleString([], { weekday: "short", hour: "2-digit", minute: "2-digit" })}
        </span>
      )}
    </li>
  );
}
