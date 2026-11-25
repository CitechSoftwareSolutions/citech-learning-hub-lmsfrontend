import React from "react";
import { FilterOption } from "../../types/payment.types";
import { SlipCounts, SlipStatusFilter } from "../../types/paymentSlip.types";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { SearchIcon, XIcon } from "../ui/Icons";

interface SlipsToolbarProps {
  status: SlipStatusFilter;
  counts: SlipCounts | null;
  onStatusChange: (status: SlipStatusFilter) => void;
  search: string;
  onSearchChange: (value: string) => void;
  course: string;
  batch: string;
  courseOptions: FilterOption[];
  batchOptions: FilterOption[];
  optionsLoading: boolean;
  onCourseChange: (value: string) => void;
  onBatchChange: (value: string) => void;
}

const TABS: { value: SlipStatusFilter; label: string; active: string; inactive: string }[] = [
  {
    value: "PENDING",
    label: "Awaiting approval",
    active: "bg-amber-700 hover:bg-amber-800 text-white shadow-xs border border-amber-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-700 dark:hover:text-amber-300",
  },
  {
    value: "APPROVED",
    label: "Approved",
    active: "bg-green-700 hover:bg-green-800 text-white shadow-xs border border-green-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-green-50 dark:hover:bg-green-950/40 hover:text-green-700 dark:hover:text-green-300",
  },
  {
    value: "REJECTED",
    label: "Rejected",
    active: "bg-rose-700 hover:bg-rose-800 text-white shadow-xs border border-rose-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-700 dark:hover:text-rose-300",
  },
  {
    value: "ALL",
    label: "All slips",
    active: "bg-brand-700 hover:bg-brand-800 text-white shadow-xs border border-brand-800/20",
    inactive: "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white",
  },
];

export function SlipsToolbar({
  status,
  counts,
  onStatusChange,
  search,
  onSearchChange,
  course,
  batch,
  courseOptions,
  batchOptions,
  optionsLoading,
  onCourseChange,
  onBatchChange,
}: SlipsToolbarProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex flex-col gap-3.5">
      <div role="group" aria-label="Slip status" className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100 dark:border-slate-800">
        {TABS.map((tab) => {
          const isSelected = status === tab.value;
          const count = counts ? counts[tab.value] : null;
          return (
            <button
              key={tab.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onStatusChange(tab.value)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected ? tab.active : tab.inactive
              }`}
            >
              {tab.label}
              {count !== null && (
                <span
                  className={`px-1.5 rounded-full text-[10px] tabular-nums ${
                    isSelected ? "bg-white/20 text-white" : "bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {count.toLocaleString("en-US")}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-5">
          <Input
            placeholder="Search by student name, code, email or reference..."
            aria-label="Search slips"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            rightIcon={
              search ? (
                <button
                  type="button"
                  onClick={() => onSearchChange("")}
                  className="hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none cursor-pointer"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>
        <div className="lg:col-span-4">
          <Select
            aria-label="Course"
            value={course}
            disabled={optionsLoading}
            onChange={(e) => onCourseChange(e.target.value)}
            options={[{ value: "", label: optionsLoading ? "Loading courses..." : "All courses" }, ...courseOptions]}
          />
        </div>
        <div className="lg:col-span-3">
          <Select
            aria-label="Batch"
            value={batch}
            disabled={optionsLoading}
            onChange={(e) => onBatchChange(e.target.value)}
            options={[{ value: "", label: optionsLoading ? "Loading batches..." : "All batches" }, ...batchOptions]}
          />
        </div>
      </div>
    </div>
  );
}
