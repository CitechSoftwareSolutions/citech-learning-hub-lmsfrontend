import React from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { SearchIcon, XIcon, RefreshCwIcon } from '@/components/ui/Icons';
import type { RecordingFilters } from '@/lib/recordings-api';
import type { Batch, CourseSummary } from '@/types/batch.types';

const STATUS_OPTIONS = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'archived', label: 'Archived' },
  { value: 'visible', label: 'Visible' },
  { value: 'hidden', label: 'Hidden' },
];

interface RecordingToolbarProps {
  filters: RecordingFilters;
  /** Straight from the database */
  courses: CourseSummary[];
  /** Straight from the database; the batches of the chosen course, or all of them */
  batches: Batch[];
  onFilterChange: (filters: RecordingFilters) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
  isLoading?: boolean;
}

export function RecordingToolbar({
  filters,
  courses,
  batches,
  onFilterChange,
  onResetFilters,
  onRefresh,
  isLoading,
}: RecordingToolbarProps) {
  const hasActiveFilters = Boolean(filters.search.trim() || filters.courseId || filters.batchId || filters.status);
  const courseName = courses.find((c) => String(c.courseId) === filters.courseId)?.courseName;
  const batchName = batches.find((b) => String(b.batchId) === filters.batchId)?.batchName;
  const statusLabel = STATUS_OPTIONS.find((s) => s.value === filters.status)?.label;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex flex-col gap-3.5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-4">
          <Input
            placeholder="Search recordings by title..."
            value={filters.search}
            onChange={(e) => onFilterChange({ ...filters, search: e.target.value, page: 1 })}
            leftIcon={<SearchIcon className="w-4 h-4 text-slate-400" />}
            rightIcon={
              filters.search ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, search: '', page: 1 })}
                  className="hover:text-slate-600 dark:hover:text-slate-300 focus:outline-none cursor-pointer"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        <div className="lg:col-span-3">
          <Select
            aria-label="Course"
            value={filters.courseId}
            onChange={(e) => onFilterChange({ ...filters, courseId: e.target.value, batchId: '', page: 1 })}
            options={[{ value: '', label: 'All Courses' }, ...courses.map((c) => ({ value: String(c.courseId), label: c.courseName }))]}
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            aria-label="Batch"
            value={filters.batchId}
            onChange={(e) => onFilterChange({ ...filters, batchId: e.target.value, page: 1 })}
            options={[{ value: '', label: 'All Batches' }, ...batches.map((b) => ({ value: String(b.batchId), label: b.batchName }))]}
          />
        </div>

        <div className="lg:col-span-2">
          <Select
            aria-label="Status"
            value={filters.status}
            onChange={(e) => onFilterChange({ ...filters, status: e.target.value, page: 1 })}
            options={STATUS_OPTIONS}
          />
        </div>

        <div className="lg:col-span-1 flex justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2 shrink-0 cursor-pointer text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            title="Refresh list"
          >
            <RefreshCwIcon className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Filters applied:</span>
            {filters.search.trim() && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                Search: &quot;{filters.search.trim()}&quot;
              </span>
            )}
            {filters.courseId && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 dark:bg-primary/20 text-primary dark:text-brand-300 border border-primary/20 font-medium">
                Course: {courseName ?? `#${filters.courseId}`}
              </span>
            )}
            {filters.batchId && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60 font-medium">
                Batch: {batchName ?? `#${filters.batchId}`}
              </span>
            )}
            {filters.status && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-900/60 font-medium">
                Status: {statusLabel}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:underline cursor-pointer"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
