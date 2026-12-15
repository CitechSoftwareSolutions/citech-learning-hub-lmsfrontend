import React, { useState } from "react";
import { ScheduleFields } from "./ScheduleFields";
import { CreateBatchInput, CourseSummary, AccessStatus, BatchStatus, BatchType } from "../../types/batch.types";
import { getLocalTodayString, getNextDayString } from "../../utils/date";
import { Modal } from "../ui/Modal";
import { ConfirmationModal } from "../ui/ConfirmationModal";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { suggestBatchName } from "../../services/batch.service";

const WHATSAPP_LINK = /^https:\/\/(chat\.whatsapp\.com|www\.whatsapp\.com|whatsapp\.com|wa\.me)\/\S+$/i;

interface CreateBatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateBatchInput) => Promise<void>;
  courses: CourseSummary[];
}

export function CreateBatchModal({
  isOpen,
  onClose,
  onSubmit,
  courses,
}: CreateBatchModalProps) {
  const [courseId, setCourseId] = useState<number | "">("");
  const [batchName, setBatchName] = useState("");
  const [batchType, setBatchType] = useState<BatchType | "">("");
  const [capacity, setCapacity] = useState<number | "">(30);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [accessStatus, setAccessStatus] = useState<AccessStatus>("OPEN");
  const [status, setStatus] = useState<BatchStatus>("ACTIVE");
  const [whatsappGroupUrl, setWhatsappGroupUrl] = useState("");
  const [scheduleLabel, setScheduleLabel] = useState("");
  const [scheduleDetails, setScheduleDetails] = useState("");
  // The name follows the course reference (e.g. PF-JAN-B01) until the admin types their own
  const [nameEdited, setNameEdited] = useState(false);
  React.useEffect(() => {
    if (!courseId || nameEdited) return;
    let ignore = false;
    suggestBatchName(Number(courseId), startDate || undefined)
      .then((name) => {
        if (!ignore && name) setBatchName(name);
      })
      .catch(() => undefined);
    return () => {
      ignore = true;
    };
  }, [courseId, startDate, nameEdited]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmCreateOpen, setConfirmCreateOpen] = useState(false);

  // Helper to calculate end date based on start date & course duration (weeks)
  function calculateAutoEndDate(startVal: string, targetCourseId: number | ""): string {
    if (!startVal || !targetCourseId) return "";
    const selectedCourse = courses.find((c) => Number(c.courseId) === Number(targetCourseId));
    const weeks = selectedCourse?.durationWeeks || 12;

    const parts = startVal.split("-");
    if (parts.length < 3 || parts[0].length !== 4) return "";
    const d = new Date(startVal);
    if (isNaN(d.getTime())) return "";

    d.setDate(d.getDate() + weeks * 7);

    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function handleCourseChange(newId: number) {
    setCourseId(newId);
    if (startDate) {
      const autoEnd = calculateAutoEndDate(startDate, newId);
      if (autoEnd) {
        setEndDate(autoEnd);
      }
    }
  }

  function handleStartDateChange(val: string) {
    let cleanVal = val;
    if (cleanVal) {
      const parts = cleanVal.split("-");
      if (parts[0] && parts[0].length > 4) {
        parts[0] = parts[0].slice(0, 4);
        cleanVal = parts.join("-");
      }
    }
    setStartDate(cleanVal);
    if (cleanVal && courseId) {
      const autoEnd = calculateAutoEndDate(cleanVal, courseId);
      if (autoEnd) {
        setEndDate(autoEnd);
      }
    }
  }

  // Clamp date input to prevent runaway >4-digit years (e.g. 378879)
  function handleDateInput(
    val: string,
    setter: React.Dispatch<React.SetStateAction<string>>
  ) {
    if (!val) {
      setter("");
      return;
    }
    const parts = val.split("-");
    if (parts[0] && parts[0].length > 4) {
      parts[0] = parts[0].slice(0, 4);
      setter(parts.join("-"));
      return;
    }
    setter(val);
  }

  function validate() {
    const errs: Record<string, string> = {};

    if (!courseId) {
      errs.courseId = "Please select a training course.";
    }

    if (!batchName.trim()) {
      errs.batchName = "Batch name is required.";
    } else if (batchName.trim().length < 3) {
      errs.batchName = "Batch name must be at least 3 characters.";
    }

    if (!batchType) {
      errs.batchType = "Batch type is required.";
    }

    if (!capacity || Number(capacity) < 1) {
      errs.capacity = "Intake capacity must be at least 1 student.";
    }

    const todayStr = getLocalTodayString();

    if (startDate) {
      const start = new Date(startDate);
      const year = start.getFullYear();
      if (isNaN(start.getTime()) || isNaN(year) || year < 1970 || year > 2099) {
        errs.startDate = "Start date must have a valid 4-digit year (1970 – 2099).";
      } else if (startDate.slice(0, 10) < todayStr) {
        errs.startDate = "Start date cannot be in the past.";
      }
    }

    if (endDate) {
      const end = new Date(endDate);
      const year = end.getFullYear();
      if (isNaN(end.getTime()) || isNaN(year) || year < 1970 || year > 2099) {
        errs.endDate = "End date must have a valid 4-digit year (1970 – 2099).";
      } else if (endDate.slice(0, 10) < todayStr) {
        errs.endDate = "End date cannot be in the past.";
      }
    }

    if (startDate && endDate && !errs.startDate && !errs.endDate) {
      const startDay = startDate.slice(0, 10);
      const endDay = endDate.slice(0, 10);
      if (endDay === startDay) {
        errs.endDate = "End date cannot be the same as start date.";
      } else if (endDay < startDay) {
        errs.endDate = "End date cannot be earlier than start date.";
      }
    }

    if (whatsappGroupUrl.trim() && !WHATSAPP_LINK.test(whatsappGroupUrl.trim())) {
      errs.whatsappGroupUrl = "Enter the invite link, e.g. https://chat.whatsapp.com/…";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setConfirmCreateOpen(true);
  }

  async function executeCreate() {
    setConfirmCreateOpen(false);
    setIsSubmitting(true);
    try {
      await onSubmit({
        courseId: Number(courseId),
        batchName: batchName.trim(),
        batchType: batchType as BatchType,
        capacity: Number(capacity),
        startDate: startDate ? new Date(startDate).toISOString() : null,
        endDate: endDate ? new Date(endDate).toISOString() : null,
        accessStatus,
        status,
        whatsappGroupUrl: whatsappGroupUrl.trim() || undefined,
        scheduleLabel: scheduleLabel.trim() || undefined,
        scheduleDetails: scheduleDetails.trim() || undefined,
      });

      // Reset form
      setCourseId("");
      setBatchName("");
      setBatchType("");
      setCapacity(30);
      setStartDate("");
      setEndDate("");
      setAccessStatus("OPEN");
      setStatus("ACTIVE");
      setWhatsappGroupUrl("");
      setErrors({});
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to create batch. Please check inputs.";
      setErrors({ form: message });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleFormKeyDown(e: React.KeyboardEvent<HTMLFormElement>) {
    if (e.key === "Enter") {
      const target = e.target as HTMLElement;
      if (target.tagName === "TEXTAREA") return;
      e.preventDefault();
      if (validate()) {
        setConfirmCreateOpen(true);
      }
    }
  }

  const todayStr = getLocalTodayString();
  const minEndDate = startDate ? getNextDayString(startDate) : todayStr;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create Batch"
      subtitle="Configure a new student batch for a program"
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} onKeyDown={handleFormKeyDown} className="flex flex-col gap-4">
        {errors.form && (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 rounded-lg text-xs">
            {errors.form}
          </div>
        )}

        {/* Course Dropdown */}
        <Select
          label="Training Course"
          required
          value={courseId}
          onChange={(e) => handleCourseChange(Number(e.target.value))}
          error={errors.courseId}
        >
          <option value="" disabled>
            Select parent course...
          </option>
          {courses.map((course) => (
            <option key={course.courseId} value={course.courseId}>
              {course.courseName}
            </option>
          ))}
        </Select>

        {/* Batch Name */}
        <Input
          label="Batch Name"
          required
          placeholder="e.g. PF-JAN-B01"
          value={batchName}
          onChange={(e) => {
            setBatchName(e.target.value);
            setNameEdited(true);
          }}
          error={errors.batchName}
          helperText="Filled in from the course reference and start month (e.g. PF-JAN-B01). You can change it."
        />

        {/* Batch Type */}
        <Select
          label="Batch Type"
          required
          value={batchType}
          onChange={(e) => setBatchType(e.target.value as BatchType)}
          error={errors.batchType}
          helperText="Select curriculum delivery model."
        >
          <option value="" disabled>
            Select batch type...
          </option>
          <option value="CORE_THEORY">Core Theory</option>
          <option value="RAPID_REVISION">Rapid Revision</option>
        </Select>

        {/* Capacity & Access Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            type="number"
            min={1}
            label="Capacity"
            required
            placeholder="30"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value ? Number(e.target.value) : "")}
            error={errors.capacity}
          />

          <Select
            label="Access Status"
            value={accessStatus}
            onChange={(e) => setAccessStatus(e.target.value as AccessStatus)}
            helperText="Open allows admissions; Closed halts new assignments."
          >
            <option value="OPEN">Open (Accepting Enrollments)</option>
            <option value="CLOSED">Closed (Registration Locked)</option>
          </Select>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            type="date"
            label="Start Date"
            min={todayStr}
            max="2099-12-31"
            value={startDate}
            onChange={(e) => handleStartDateChange(e.target.value)}
            error={errors.startDate}
          />

          <Input
            type="date"
            label="End Date"
            min={minEndDate}
            max="2099-12-31"
            value={endDate}
            onChange={(e) => handleDateInput(e.target.value, setEndDate)}
            error={errors.endDate}
          />
        </div>

        {/* Lifecycle Status */}
        <Select
          label="Batch Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as BatchStatus)}
        >
          <option value="ACTIVE">Active (In Session / Scheduled)</option>
          <option value="INACTIVE">Inactive (Draft / Suspended)</option>
          <option value="COMPLETED">Completed (Archived)</option>
        </Select>

        <ScheduleFields
          label={scheduleLabel}
          details={scheduleDetails}
          onLabel={setScheduleLabel}
          onDetails={setScheduleDetails}
        />

        <Input
          label="WhatsApp group link"
          type="url"
          placeholder="https://chat.whatsapp.com/…"
          value={whatsappGroupUrl}
          onChange={(e) => setWhatsappGroupUrl(e.target.value)}
          error={errors.whatsappGroupUrl}
          maxLength={300}
          helperText="Optional. Students added to this batch get the link in their welcome email, so they can join the group."
        />

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Create Batch
          </Button>
        </div>
      </form>

      <ConfirmationModal
        isOpen={confirmCreateOpen}
        onClose={() => setConfirmCreateOpen(false)}
        onConfirm={executeCreate}
        title="Create Batch?"
        message={`Are you sure you want to create the batch "${batchName.trim()}"?`}
        confirmText="Yes, Create Batch"
        variant="primary"
        isLoading={isSubmitting}
      />
    </Modal>
  );
}
