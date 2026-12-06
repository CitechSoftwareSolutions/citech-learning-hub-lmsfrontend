"use client";

import React, { useState } from "react";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";

interface ExtraSessionModalProps {
  isOpen: boolean;
  batchName?: string;
  onClose: () => void;
  onSubmit: (input: { title: string; scheduledStartAt: string; scheduledEndAt: string; timezone: string }) => Promise<void>;
}

/** Add one extra lecture session to a batch, outside its weekly schedule */
export function ExtraSessionModal(props: ExtraSessionModalProps) {
  if (!props.isOpen) return null;
  return <ExtraSessionForm {...props} />;
}

function ExtraSessionForm({ batchName, onClose, onSubmit }: ExtraSessionModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("20:00");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!date) return setError("Choose the date.");
    // The admin's own clock and time zone, like the rest of the schedule screens
    const start = new Date(`${date}T${startTime}`);
    const end = new Date(`${date}T${endTime}`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return setError("Enter valid times.");
    if (end <= start) return setError("The end time must be after the start time.");
    setSaving(true);
    try {
      await onSubmit({
        title: title.trim() || "Extra session",
        scheduledStartAt: start.toISOString(),
        scheduledEndAt: end.toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the session.");
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Add extra session"
      subtitle={`One additional lecture${batchName ? ` for ${batchName}` : ""}, outside the weekly schedule. Students see it with the other classes.`}
      maxWidth="md"
    >
      <form onSubmit={submit} className="space-y-4">
        <Input
          label="Title"
          placeholder="e.g. Revision class"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input label="Date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          <Input label="Starts" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          <Input label="Ends" type="time" required value={endTime} onChange={(e) => setEndTime(e.target.value)} />
        </div>
        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" isLoading={saving}>
            Add session
          </Button>
        </div>
      </form>
    </Modal>
  );
}
