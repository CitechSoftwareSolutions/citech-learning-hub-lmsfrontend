import React, { useMemo } from "react";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Badge } from "../ui/Badge";

export interface ScheduleBuilderValues {
  startDate: string;
  academicWeeks: number;
  recurringDay: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  startTime: string;
  endTime: string;
  timezone: string;
  liveUrl?: string;
}

interface CourseScheduleBuilderProps {
  values: ScheduleBuilderValues;
  onChange: (updated: Partial<ScheduleBuilderValues>) => void;
  errors?: Record<string, string>;
}

const WEEKDAYS = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

const TIMEZONES = [
  { value: "Europe/London", label: "Europe/London (GMT/BST)" },
  { value: "Asia/Colombo", label: "Asia/Colombo (IST +5:30)" },
  { value: "Asia/Dubai", label: "Asia/Dubai (GST +4:00)" },
  { value: "UTC", label: "UTC" },
  { value: "America/New_York", label: "America/New_York (EST/EDT)" },
];

export function CourseScheduleBuilder({
  values,
  onChange,
  errors = {},
}: CourseScheduleBuilderProps) {
  // Calendar-aware deterministic preview generation
  const previewSessions = useMemo(() => {
    if (!values.startDate || !values.academicWeeks || values.academicWeeks < 1) {
      return [];
    }

    const base = new Date(values.startDate);
    if (isNaN(base.getTime())) return [];

    const sessions = [];
    const targetDay = Number(values.recurringDay);

    for (let w = 0; w < values.academicWeeks; w++) {
      const d = new Date(base.getTime());
      d.setDate(d.getDate() + w * 7);

      const curDay = d.getDay();
      const diff = (targetDay - curDay + 7) % 7;
      d.setDate(d.getDate() + diff);

      const dateStr = d.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      sessions.push({
        week: w + 1,
        date: dateStr,
        time: `${values.startTime || "18:00"} – ${values.endTime || "20:00"}`,
        status: "Scheduled",
      });
    }

    return sessions;
  }, [values.startDate, values.academicWeeks, values.recurringDay, values.startTime, values.endTime]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <Input
          label="Start Date"
          type="date"
          required
          value={values.startDate}
          onChange={(e) => onChange({ startDate: e.target.value })}
          error={errors.startDate}
          helperText="Cohort commencement date."
        />

        <Select
          label="Recurring Weekday"
          value={values.recurringDay}
          onChange={(e) => onChange({ recurringDay: parseInt(e.target.value, 10) })}
          helperText="Scheduled live classroom day."
        >
          {WEEKDAYS.map((w) => (
            <option key={w.value} value={w.value}>
              {w.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Input
          label="Start Time"
          type="time"
          required
          value={values.startTime}
          onChange={(e) => onChange({ startTime: e.target.value })}
          error={errors.startTime}
        />

        <Input
          label="End Time"
          type="time"
          required
          value={values.endTime}
          onChange={(e) => onChange({ endTime: e.target.value })}
          error={errors.endTime}
        />

        <Select
          label="Timezone"
          value={values.timezone}
          onChange={(e) => onChange({ timezone: e.target.value })}
        >
          {TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </Select>
      </div>

      <p className="rounded-lg border border-brand-100 bg-brand-50/60 px-3 py-2 text-[11px] text-brand-800 dark:border-brand-900 dark:bg-brand-950/40 dark:text-brand-300">
        Every session is held in the CITECH live classroom; no meeting link is needed. Lecturers start each class
        from their portal, and students join from Live Classes.
      </p>

      {/* Live Generated Sessions Preview */}
      <div className="flex flex-col gap-2 pt-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Generated Session Schedule Preview ({previewSessions.length} sessions)
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Based on {values.academicWeeks} academic weeks
          </span>
        </div>

        {previewSessions.length === 0 ? (
          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-lg text-xs text-slate-500 dark:text-slate-400 text-center">
            Enter a valid Start Date to preview automatically generated session dates.
          </div>
        ) : (
          <div className="max-h-52 overflow-y-auto border border-slate-200/90 dark:border-slate-800 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900">
            <div className="grid grid-cols-12 px-3 py-2 bg-slate-50 dark:bg-slate-800 text-[11px] font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider sticky top-0">
              <span className="col-span-2">Week</span>
              <span className="col-span-5">Date</span>
              <span className="col-span-3">Time</span>
              <span className="col-span-2 text-right">Status</span>
            </div>
            {previewSessions.map((s) => (
              <div
                key={s.week}
                className="grid grid-cols-12 px-3 py-2 text-xs text-slate-700 dark:text-slate-300 items-center hover:bg-slate-50/70 dark:hover:bg-slate-800/60 transition-colors"
              >
                <span className="col-span-2 font-semibold text-brand-700 dark:text-brand-400">
                  Week {s.week}
                </span>
                <span className="col-span-5 text-slate-800 dark:text-slate-200">{s.date}</span>
                <span className="col-span-3 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                  {s.time}
                </span>
                <span className="col-span-2 text-right">
                  <Badge variant="success" size="sm">
                    {s.status}
                  </Badge>
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
