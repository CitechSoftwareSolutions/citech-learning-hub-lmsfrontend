"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

/**
 * Set or remove a Zoom link. With `withScope`, it applies to a whole batch (upcoming
 * classes or all of them).
 */
export function ZoomLinkModal({
  isOpen,
  title,
  subtitle,
  initialUrl = "",
  withScope = false,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  initialUrl?: string;
  withScope?: boolean;
  onClose: () => void;
  onSave: (url: string, scope: "upcoming" | "all") => Promise<void>;
}) {
  const [url, setUrl] = useState(initialUrl);
  const [scope, setScope] = useState<"upcoming" | "all">("upcoming");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setUrl(initialUrl);
      setError(null);
      setScope("upcoming");
    }
  }, [isOpen, initialUrl]);

  const save = async (value: string) => {
    setError(null);
    if (value && !/^https:\/\/\S+$/i.test(value.trim())) return setError("Paste the full Zoom link, starting with https://");
    setSaving(true);
    try {
      await onSave(value.trim(), scope);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the link.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle} maxWidth="md">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save(url);
        }}
        className="flex flex-col gap-4"
      >
        <Input
          label="Zoom meeting link"
          placeholder="https://us02web.zoom.us/j/…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          helperText="The lecturer is taken to this meeting when they press Start class. Students get the link in the batch WhatsApp group; the LMS never shows it to them."
        />
        {withScope && (
          <fieldset className="flex flex-col gap-1.5 text-xs text-slate-700 dark:text-slate-300">
            <legend className="mb-1 font-semibold">Apply to</legend>
            <label className="flex items-center gap-2">
              <input type="radio" checked={scope === "upcoming"} onChange={() => setScope("upcoming")} /> Upcoming classes (recommended)
            </label>
            <label className="flex items-center gap-2">
              <input type="radio" checked={scope === "all"} onChange={() => setScope("all")} /> Every class of the batch, past ones too
            </label>
          </fieldset>
        )}
        {error && <p className="text-xs text-rose-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <Button type="button" variant="ghost" disabled={saving} onClick={() => save("")}>
            Remove link (use LMS classroom)
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving} disabled={!url.trim()}>
              Save link
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

export interface TimedClass {
  sessionNumber: number;
  title?: string | null;
  scheduledStartAt: string;
  scheduledEndAt: string;
  actualStartAt?: string | null;
  actualEndAt?: string | null;
}

/** Record or correct when a class really started and ended (used for hourly pay) */
export function ClassTimesModal({
  isOpen,
  session,
  onClose,
  onSave,
}: {
  isOpen: boolean;
  session: TimedClass | null;
  onClose: () => void;
  onSave: (times: { actualStartAt: string | null; actualEndAt: string | null }) => Promise<void>;
}) {
  const [date, setDate] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !session) return;
    const s = new Date(session.actualStartAt || session.scheduledStartAt);
    const e = session.actualEndAt ? new Date(session.actualEndAt) : session.actualStartAt ? null : new Date(session.scheduledEndAt);
    setDate(localDate(s));
    setStart(localTime(s));
    setEnd(e ? localTime(e) : "");
    setError(null);
  }, [isOpen, session]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!date || !start || !end) return setError("Enter the date, start time and end time.");
    const startAt = new Date(`${date}T${start}`);
    let endAt = new Date(`${date}T${end}`);
    // A class that ran past midnight ends the next day
    if (endAt <= startAt) endAt = new Date(endAt.getTime() + 24 * 3600 * 1000);
    setSaving(true);
    try {
      await onSave({ actualStartAt: startAt.toISOString(), actualEndAt: endAt.toISOString() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the times.");
    } finally {
      setSaving(false);
    }
  };

  const clear = async () => {
    setSaving(true);
    try {
      await onSave({ actualStartAt: null, actualEndAt: null });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not clear the times.");
    } finally {
      setSaving(false);
    }
  };

  const scheduled = session
    ? `${new Date(session.scheduledStartAt).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}, ${localTime(new Date(session.scheduledStartAt))}–${localTime(new Date(session.scheduledEndAt))}`
    : "";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Class times · session #${session?.sessionNumber ?? ""}`}
      subtitle="When the class really started and ended. Hourly lecturers are paid for this time."
      maxWidth="md"
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <p className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <span className="font-semibold">Scheduled:</span> {scheduled}
        </p>
        <Input label="Date" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        <div className="grid grid-cols-2 gap-3">
          <Input label="Started at" type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
          <Input label="Ended at" type="time" value={end} onChange={(e) => setEnd(e.target.value)} required />
        </div>
        {error && <p className="text-xs text-rose-600">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          {session?.actualStartAt ? (
            <Button type="button" variant="ghost" disabled={saving} onClick={clear}>
              Clear times
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save times
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
