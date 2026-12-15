"use client";

import React, { useEffect, useState } from "react";
import { Modal } from "../ui/Modal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { ScheduleFields } from "./ScheduleFields";
import { getCourses, updateBatch } from "../../services/batch.service";
import type { AccessStatus, Batch, BatchStatus, BatchType, CourseSummary } from "../../types/batch.types";

interface EditBatchModalProps {
  batch: Batch | null;
  onClose: () => void;
  onSaved: (batch: Batch) => void;
}

/** yyyy-mm-dd for a date input, from a stored date */
const toDateInput = (iso: string | null) => (iso ? new Date(iso).toISOString().slice(0, 10) : "");

/** Edit everything about a batch. The course can change only while the batch has no students. */
export function EditBatchModal({ batch, onClose, onSaved }: EditBatchModalProps) {
  if (!batch) return null;
  return <EditBatchForm key={batch.batchId} batch={batch} onClose={onClose} onSaved={onSaved} />;
}

function EditBatchForm({ batch, onClose, onSaved }: { batch: Batch; onClose: () => void; onSaved: (b: Batch) => void }) {
  const [courseId, setCourseId] = useState(String(batch.courseId));
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [batchName, setBatchName] = useState(batch.batchName);
  const [batchType, setBatchType] = useState<BatchType>(batch.batchType || "CORE_THEORY");
  const [startDate, setStartDate] = useState(toDateInput(batch.startDate));
  const [endDate, setEndDate] = useState(toDateInput(batch.endDate));
  const [capacity, setCapacity] = useState(String(batch.capacity));
  const [accessStatus, setAccessStatus] = useState<AccessStatus>(batch.accessStatus);
  const [status, setStatus] = useState<BatchStatus>(batch.status);
  const [scheduleLabel, setScheduleLabel] = useState(batch.scheduleLabel ?? "");
  const [scheduleDetails, setScheduleDetails] = useState(batch.scheduleDetails ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const studentCount = batch._count?.enrollments;
  const courseLocked = studentCount === undefined || studentCount > 0;

  useEffect(() => {
    if (courseLocked) return;
    getCourses().then(setCourses);
  }, [courseLocked]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!batchName.trim()) return setError("Batch name is required.");
    const cap = Number(capacity);
    if (!Number.isInteger(cap) || cap < 1) return setError("Capacity must be a whole number of at least 1.");
    if (startDate && endDate && endDate <= startDate) return setError("The end date must be after the start date.");
    setSaving(true);
    try {
      const saved = await updateBatch(batch.batchId, {
        ...(!courseLocked && Number(courseId) !== batch.courseId ? { courseId: Number(courseId) } : {}),
        batchName: batchName.trim(),
        batchType,
        startDate: startDate || null,
        endDate: endDate || null,
        capacity: cap,
        accessStatus,
        status,
        scheduleLabel: scheduleLabel.trim() || null,
        scheduleDetails: scheduleDetails.trim() || null,
      });
      const course = saved.course ?? courses.find((c) => c.courseId === saved.courseId) ?? batch.course;
      onSaved({ ...batch, ...saved, course });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the batch.");
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Edit batch"
      subtitle={batch.course?.courseName || undefined}
      maxWidth="lg"
    >
      <form onSubmit={submit} className="space-y-4">
        {courseLocked ? (
          <Input
            label="Course"
            value={batch.course?.courseName || `Course #${batch.courseId}`}
            disabled
            helperText={
              studentCount
                ? `The course can be changed only while the batch has no students (it has ${studentCount}). Move them to another batch first.`
                : undefined
            }
          />
        ) : (
          <Select label="Course" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            {courses.length === 0 && <option value={batch.courseId}>{batch.course?.courseName || `Course #${batch.courseId}`}</option>}
            {courses.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.courseName}
              </option>
            ))}
          </Select>
        )}
        <Input label="Batch name" required value={batchName} onChange={(e) => setBatchName(e.target.value)} maxLength={150} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Batch type" value={batchType} onChange={(e) => setBatchType(e.target.value as BatchType)}>
            <option value="CORE_THEORY">Core Theory</option>
            <option value="RAPID_REVISION">Rapid Revision</option>
          </Select>
          <Input
            label="Capacity"
            type="number"
            min={1}
            step={1}
            required
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            helperText="Cannot be lower than the students already enrolled."
          />
          <Input label="Start date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <Input label="End date" type="date" value={endDate} min={startDate || undefined} onChange={(e) => setEndDate(e.target.value)} />
          <Select
            label="Enrollment access"
            value={accessStatus}
            onChange={(e) => setAccessStatus(e.target.value as AccessStatus)}
            helperText="Closed: no new students can be added."
          >
            <option value="OPEN">Open</option>
            <option value="CLOSED">Closed</option>
          </Select>
          <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as BatchStatus)}>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="COMPLETED">Completed</option>
          </Select>
        </div>
        <ScheduleFields label={scheduleLabel} details={scheduleDetails} onLabel={setScheduleLabel} onDetails={setScheduleDetails} />
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Changing the dates does not move sessions that are already scheduled. Reschedule or add sessions from the
          course&apos;s Batches &amp; Sessions tab.
        </p>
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
            Save changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
