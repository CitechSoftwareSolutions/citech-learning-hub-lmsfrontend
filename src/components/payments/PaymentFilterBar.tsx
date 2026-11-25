import React from "react";
import { DateRange, FilterOption, RangePreset, RangeState } from "../../types/payment.types";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { AlertCircleIcon, XIcon } from "../ui/Icons";

export const RANGE_PRESETS: { id: RangePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "90d", label: "Last 90 days" },
  { id: "year", label: "This year" },
  { id: "custom", label: "Custom range" },
];

export type FilterOptionsStatus = "loading" | "ready" | "error";

interface PaymentFilterBarProps {
  range: RangeState;
  rangeError: string | null;
  onPresetChange: (preset: RangePreset) => void;
  onCustomRangeChange: (range: DateRange) => void;
  /** Selected course id as a string ("" = all courses) */
  course: string;
  /** Selected batch id as a string ("" = all batches) */
  batch: string;
  /** Selected payment method ("" = all methods) */
  method: string;
  courseOptions: FilterOption[];
  /** Batches of the chosen course, or every batch when no course is chosen */
  batchOptions: FilterOption[];
  methodOptions: FilterOption[];
  optionsStatus: FilterOptionsStatus;
  onRetryOptions: () => void;
  onCourseChange: (course: string) => void;
  onBatchChange: (batch: string) => void;
  onMethodChange: (method: string) => void;
  onReset: () => void;
  canReset: boolean;
}

/**
 * The single filter row. It scopes everything beneath it: the stat cards,
 * every chart, the batch overview, the records table and any generated report.
 */
export function PaymentFilterBar({
  range,
  rangeError,
  onPresetChange,
  onCustomRangeChange,
  course,
  batch,
  method,
  courseOptions,
  batchOptions,
  methodOptions,
  optionsStatus,
  onRetryOptions,
  onCourseChange,
  onBatchChange,
  onMethodChange,
  onReset,
  canReset,
}: PaymentFilterBarProps) {
  const isLoading = optionsStatus === "loading";

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex flex-col gap-3.5">
      {/* Date range presets */}
      <div
        role="group"
        aria-label="Date range"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100 dark:border-slate-800"
      >
        {RANGE_PRESETS.map((preset) => {
          const isSelected = range.preset === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onPresetChange(preset.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected
                  ? "bg-brand-700 hover:bg-brand-800 text-white shadow-xs border border-brand-800/20"
                  : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {range.preset === "custom" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-3">
            <Input
              type="date"
              label="From"
              value={range.from}
              max={range.to || undefined}
              onChange={(e) => onCustomRangeChange({ from: e.target.value, to: range.to })}
              className={rangeError ? "border-rose-400!" : ""}
            />
          </div>
          <div className="lg:col-span-3">
            <Input
              type="date"
              label="To"
              value={range.to}
              min={range.from || undefined}
              onChange={(e) => onCustomRangeChange({ from: range.from, to: e.target.value })}
              className={rangeError ? "border-rose-400!" : ""}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
        <div className="lg:col-span-4">
          <Select
            label="Course"
            value={course}
            disabled={isLoading}
            onChange={(e) => onCourseChange(e.target.value)}
            options={[
              { value: "", label: isLoading ? "Loading courses..." : "All courses" },
              ...courseOptions,
            ]}
          />
        </div>

        <div className="lg:col-span-3">
          <Select
            label="Batch"
            value={batch}
            disabled={isLoading}
            onChange={(e) => onBatchChange(e.target.value)}
            options={[
              { value: "", label: isLoading ? "Loading batches..." : "All batches" },
              ...batchOptions,
            ]}
          />
        </div>

        <div className="lg:col-span-3">
          <Select
            label="Payment method"
            value={method}
            disabled={isLoading}
            onChange={(e) => onMethodChange(e.target.value)}
            options={[
              { value: "", label: isLoading ? "Loading methods..." : "All methods" },
              ...methodOptions,
            ]}
          />
        </div>

        <div className="lg:col-span-2 flex lg:justify-end">
          {canReset && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onReset}
              leftIcon={<XIcon className="w-3.5 h-3.5" />}
              className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              Reset filters
            </Button>
          )}
        </div>
      </div>

      {optionsStatus === "error" && (
        <div role="alert" className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 rounded-lg px-3 py-2">
          <AlertCircleIcon className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <span className="flex-1">Some filter lists could not be loaded from the server.</span>
          <button type="button" onClick={onRetryOptions} className="font-semibold underline cursor-pointer">
            Retry
          </button>
        </div>
      )}

      {rangeError && (
        <p role="alert" className="text-xs font-medium text-rose-600 -mt-1">
          {rangeError}
        </p>
      )}
    </div>
  );
}
