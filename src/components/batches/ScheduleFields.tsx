"use client";

import React from "react";
import { Input } from "../ui/Input";

interface ScheduleFieldsProps {
  label: string;
  details: string;
  onLabel: (value: string) => void;
  onDetails: (value: string) => void;
}

/**
 * A batch's schedule. Students pick the schedule name when they register, so give batches that
 * run at the same times the same name in every course (e.g. "Weekends"): a bundle offers the
 * names all of its courses share.
 */
export function ScheduleFields({ label, details, onLabel, onDetails }: ScheduleFieldsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Input
        label="Schedule name"
        placeholder="e.g. Weekends"
        list="batch-schedule-names"
        value={label}
        onChange={(e) => onLabel(e.target.value)}
        maxLength={60}
        helperText="Optional. Students choose between the schedules of a course's open batches when they register."
      />
      <datalist id="batch-schedule-names">
        <option value="Weekends" />
        <option value="Weekday evenings" />
      </datalist>
      <Input
        label="Schedule times"
        placeholder="e.g. Saturday 9:00-12:00"
        value={details}
        onChange={(e) => onDetails(e.target.value)}
        maxLength={300}
        helperText="Shown to students next to the schedule name."
      />
    </div>
  );
}
