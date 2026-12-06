"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarClock, Users } from "lucide-react";
import { LearningLoader } from "@/components/common/LearningLoader";
import { LiveRoom } from "./LiveRoom";
import { ClassStartEnd } from "./ClassStartEnd";
import { getLiveJoins, joinLiveClass, type LiveJoin, type LiveJoinRecord, type LiveKind } from "@/services/live.service";
import { formatLiveTime } from "./LiveClassList";

interface Props {
  kind: string;
  id: string;
  /** Where "Back" goes, e.g. /student/live */
  backHref: string;
}

/** Joins one class and shows the classroom */
export function LiveClassroomPage({ kind, id, backHref }: Props) {
  const [data, setData] = useState<LiveJoin | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(false);
  const [joins, setJoins] = useState<LiveJoinRecord[] | null>(null);

  const load = useCallback(
    () =>
      joinLiveClass(kind as LiveKind, Number(id)).then(
        (result) => setData(result),
        (err) => setError(err instanceof Error ? err.message : "Could not open the class.")
      ),
    [kind, id]
  );

  useEffect(() => {
    load();
  }, [load]);

  /** Try again / rejoin: asks for a fresh token */
  const join = () => {
    setError(null);
    setLeft(false);
    setData(null);
    load();
  };

  const showJoins = async () => {
    try {
      setJoins(await getLiveJoins(kind as LiveKind, Number(id)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load who joined.");
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" /> Live classes
        </Link>
        {data && (
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-slate-900 dark:text-white">{data.title}</h1>
            <p className="truncate text-xs text-slate-500">
              {data.subtitle} · {formatLiveTime(data.startsAt, data.endsAt)}
              {data.isHost && " · You are hosting"}
            </p>
          </div>
        )}
        {data?.isHost && data.kind === "course-session" && (
          <div className="ml-auto">
            <ClassStartEnd
              size="sm"
              sessionId={data.id}
              mode={data.mode}
              zoomUrl={data.zoomUrl}
              actualStartAt={data.actualStartAt}
              actualEndAt={data.actualEndAt}
              scheduledStartAt={data.startsAt}
              scheduledEndAt={data.endsAt}
              roomHref={typeof window !== "undefined" ? window.location.pathname : ""}
            />
          </div>
        )}
        {data?.isHost && (
          <button
            type="button"
            onClick={showJoins}
            className=" inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Users className="h-4 w-4" /> Who joined
          </button>
        )}
      </div>

      {joins && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold text-slate-800 dark:text-slate-100">{joins.length} people joined</p>
            <button type="button" onClick={() => setJoins(null)} className="text-xs text-slate-500 hover:underline">
              Close
            </button>
          </div>
          <ul className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
            {joins.map((j, i) => (
              <li key={i} className="text-slate-600 dark:text-slate-300">
                {j.displayName}
                {j.isHost && <span className="ml-1 text-xs text-brand-600">(host)</span>}
                <span className="ml-1 text-xs text-slate-400">
                  {new Date(j.firstJoinedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error ? (
        <div className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <CalendarClock className="mx-auto h-10 w-10 text-brand-600" />
          <p className="mt-4 font-semibold text-slate-800 dark:text-slate-100">{error}</p>
          <button
            type="button"
            onClick={join}
            className="mt-5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Try again
          </button>
        </div>
      ) : !data ? (
        <div className="flex flex-1 items-center justify-center">
          <LearningLoader text="Opening the classroom…" />
        </div>
      ) : left ? (
        <div className="mx-auto mt-10 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="font-semibold text-slate-800 dark:text-slate-100">You left the class.</p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={join}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Rejoin
            </button>
            <Link href={backHref} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200">
              Back to live classes
            </Link>
          </div>
        </div>
      ) : data.roomUrl && data.token ? (
        <div>
          <LiveRoom roomUrl={data.roomUrl} token={data.token} onLeave={() => setLeft(true)} />
        </div>
      ) : null}
    </div>
  );
}
