"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Play, Square } from "lucide-react";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { endCourseClass, startCourseClass } from "@/services/live.service";

export interface ClassStartEndProps {
  sessionId: number;
  mode: "room" | "zoom";
  zoomUrl?: string | null;
  actualStartAt?: string | null;
  actualEndAt?: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
  /** The LMS classroom page for this class (room classes) */
  roomHref: string;
  /** Called after Start or End so the parent can refresh */
  onChanged?: () => void;
  size?: "sm" | "md";
}

const START_EARLY_MS = 15 * 60 * 1000;
const GRACE_AFTER_END_MS = 30 * 60 * 1000;

const t = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

export function formatDuration(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Start class / End class for a course class. The lecturer presses Start when the class
 * begins (the time is recorded for their pay) and is taken to the Zoom meeting or the LMS
 * classroom; they press End when it finishes.
 */
export function ClassStartEnd({
  sessionId,
  mode,
  zoomUrl,
  actualStartAt,
  actualEndAt,
  scheduledStartAt,
  scheduledEndAt,
  roomHref,
  onChanged,
  size = "md",
}: ClassStartEndProps) {
  const router = useRouter();
  const [startedAt, setStartedAt] = useState(actualStartAt ?? null);
  const [endedAt, setEndedAt] = useState(actualEndAt ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => setStartedAt(actualStartAt ?? null), [actualStartAt]);
  useEffect(() => setEndedAt(actualEndAt ?? null), [actualEndAt]);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const pad = size === "sm" ? "px-2.5 py-1.5 text-[11px]" : "px-3.5 py-2 text-sm";
  const solid = `inline-flex items-center gap-1.5 rounded-lg font-semibold text-white disabled:opacity-60 ${pad}`;
  const primary = `${solid} bg-brand-600 hover:bg-brand-700`;
  const danger = `${solid} bg-rose-600 hover:bg-rose-700`;
  const outline = `inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 ${pad}`;

  const start = async () => {
    setError(null);
    setBusy(true);
    // Open the Zoom tab right away (inside the click) so the browser does not block it
    const zoomTab = mode === "zoom" ? window.open("about:blank", "_blank") : null;
    try {
      const res = await startCourseClass(sessionId);
      setStartedAt(res.actualStartAt);
      onChanged?.();
      if (res.mode === "zoom" && res.zoomUrl) {
        if (zoomTab) zoomTab.location.href = res.zoomUrl;
        else window.location.href = res.zoomUrl;
      } else {
        zoomTab?.close();
        router.push(roomHref);
      }
    } catch (err) {
      zoomTab?.close();
      setError(err instanceof Error ? err.message : "Could not start the class.");
    } finally {
      setBusy(false);
    }
  };

  const end = async () => {
    setConfirmEnd(false);
    setError(null);
    setBusy(true);
    try {
      const res = await endCourseClass(sessionId);
      setEndedAt(res.actualEndAt);
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not end the class.");
    } finally {
      setBusy(false);
    }
  };

  let body: React.ReactNode;
  if (startedAt && endedAt) {
    body = (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
        <CheckCircle2 className="h-4 w-4" />
        Held {t(startedAt)} – {t(endedAt)} · {formatDuration(new Date(endedAt).getTime() - new Date(startedAt).getTime())}
      </span>
    );
  } else if (startedAt) {
    body = (
      <>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          Started {t(startedAt)}
        </span>
        {mode === "zoom" && zoomUrl ? (
          <a href={zoomUrl} target="_blank" rel="noopener noreferrer" className={outline}>
            <ExternalLink className="h-3.5 w-3.5" /> Open Zoom
          </a>
        ) : mode === "room" ? (
          <Link href={roomHref} className={outline}>
            Open classroom
          </Link>
        ) : null}
        <button type="button" disabled={busy} onClick={() => setConfirmEnd(true)} className={danger}>
          <Square className="h-3.5 w-3.5" /> End class
        </button>
      </>
    );
  } else {
    const opensAt = new Date(scheduledStartAt).getTime() - START_EARLY_MS;
    const closesAt = new Date(scheduledEndAt).getTime() + GRACE_AFTER_END_MS;
    if (now < opensAt) {
      body = <span className="text-xs text-slate-500">Start opens {t(new Date(opensAt).toISOString())}</span>;
    } else if (now > closesAt) {
      body = <span className="text-xs font-medium text-amber-600">Not started · ask the coordinator to record the times</span>;
    } else {
      body = (
        <button type="button" disabled={busy} onClick={start} className={primary}>
          <Play className="h-3.5 w-3.5" /> {busy ? "Starting…" : mode === "zoom" ? "Start class on Zoom" : "Start class"}
        </button>
      );
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap items-center justify-end gap-2">{body}</div>
      {error && <p className="max-w-xs text-right text-xs text-rose-600">{error}</p>}
      <ConfirmationModal
        isOpen={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        onConfirm={end}
        title="End this class?"
        message={`The end time (now) is recorded for your pay${startedAt ? `: started ${t(startedAt)}, ${formatDuration(now - new Date(startedAt).getTime())} so far` : ""}.`}
        confirmText="End class"
        variant="danger"
      />
    </div>
  );
}
