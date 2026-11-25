import React from "react";
import {
  MaterialFilters,
  MaterialCategory,
  MaterialType,
  MaterialStatus,
  MaterialVisibility,
  MaterialSortField,
  MaterialSortOrder,
  MATERIAL_CATEGORIES,
  MATERIAL_CATEGORY_LABELS,
  MATERIAL_TYPE_LABELS,
  formatWeekLabel,
  MAX_WEEK_NUMBER,
} from "../../types/material.types";
import { Input } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { SearchIcon, XIcon, RefreshCwIcon } from "../ui/Icons";
import { CATEGORY_PILL_STYLES, ALL_PILL_STYLE } from "./materialDisplay";

/** Minimal shapes: the toolbar only needs identity and a display name. */
export interface MaterialFilterCourseOption {
  courseId: number;
  courseName: string;
  /** Bounds the week filter; omitted courses fall back to a fixed range. */
  durationWeeks?: number;
}

export interface MaterialFilterBatchOption {
  batchId: number;
  batchName: string;
  courseId: number;
}

interface MaterialToolbarProps {
  filters: MaterialFilters;
  onFilterChange: (newFilters: MaterialFilters) => void;
  onResetFilters: () => void;
  onRefresh: () => void;
  isLoading?: boolean;
  /**
   * Course/batch filter options. Optional: when omitted the two selects are
   * not rendered and the toolbar behaves exactly as it did before.
   */
  courses?: MaterialFilterCourseOption[];
  batches?: MaterialFilterBatchOption[];
}


export function MaterialToolbar({
  filters,
  onFilterChange,
  onResetFilters,
  onRefresh,
  isLoading,
  courses,
  batches,
}: MaterialToolbarProps) {
  const hasActiveFilters = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      filters.category ||
      filters.materialType ||
      filters.status ||
      filters.visibility ||
      filters.courseId ||
      filters.batchId ||
      filters.allowDownload !== undefined ||
      (filters.sortBy && filters.sortBy !== "uploadedAt") ||
      (filters.sortOrder && filters.sortOrder !== "desc")
  );

  const showScopeFilters = Boolean(courses?.length || batches?.length);

  // Batches narrow to the chosen course; with no course chosen, all are offered.
  const availableBatches = filters.courseId
    ? (batches || []).filter((b) => Number(b.courseId) === Number(filters.courseId))
    : batches || [];

  // Changing course clears a batch that no longer belongs to it, so the two
  // selects can never describe an impossible combination.
  const handleCourseChange = (value: string) => {
    const nextCourseId = value ? Number(value) : undefined;
    const batchStillValid =
      filters.batchId !== undefined &&
      (batches || []).some(
        (b) =>
          Number(b.batchId) === Number(filters.batchId) &&
          (nextCourseId === undefined || Number(b.courseId) === nextCourseId)
      );

    onFilterChange({
      ...filters,
      courseId: nextCourseId,
      batchId: batchStillValid ? filters.batchId : undefined,
      // Week 9 of one course is not week 9 of another, so it does not carry over.
      weekNumber: undefined,
      page: 1,
    });
  };

  // Picking a batch pins its course too, so the pair always stays coherent.
  const handleBatchChange = (value: string) => {
    const nextBatchId = value ? Number(value) : undefined;
    const selected = (batches || []).find((b) => Number(b.batchId) === nextBatchId);

    onFilterChange({
      ...filters,
      batchId: nextBatchId,
      courseId: selected ? Number(selected.courseId) : filters.courseId,
      page: 1,
    });
  };

  // "none" is a real choice, not an empty one: it selects the materials filed
  // under no week at all.
  const handleWeekChange = (value: string) => {
    let nextWeek: MaterialFilters["weekNumber"];
    if (value === "none") {
      nextWeek = "none";
    } else if (value !== "") {
      nextWeek = Number(value);
    }
    onFilterChange({ ...filters, weekNumber: nextWeek, page: 1 });
  };

  // Offer the weeks of the chosen course; with no course chosen, offer the
  // longest course's range so nothing a student can see is unreachable here.
  const weekCount = (() => {
    const scoped = filters.courseId
      ? (courses || []).filter((c) => Number(c.courseId) === Number(filters.courseId))
      : courses || [];
    const longest = scoped.reduce((max, c) => Math.max(max, Number(c.durationWeeks) || 0), 0);
    return longest > 0 ? Math.min(longest, MAX_WEEK_NUMBER) : 0;
  })();

  const weekOptions = Array.from({ length: weekCount }, (_, i) => i + 1);

  const sortValue = `${filters.sortBy || "uploadedAt"}:${filters.sortOrder || "desc"}`;

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const [field, order] = e.target.value.split(":");
    onFilterChange({
      ...filters,
      sortBy: field as MaterialSortField,
      sortOrder: order as MaterialSortOrder,
      page: 1, // reset to page 1 on sort change
    });
  };

  const categoryTabs: { label: string; value: MaterialCategory | undefined }[] = [
    { label: "All Materials", value: undefined },
    ...MATERIAL_CATEGORIES.map((cat) => ({
      label: MATERIAL_CATEGORY_LABELS[cat],
      value: cat as MaterialCategory | undefined,
    })),
  ];

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-4 flex flex-col gap-3.5 transition-colors">
      {/* Category Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-slate-100 dark:border-slate-800">
        {categoryTabs.map((tab) => {
          const isSelected = filters.category === tab.value;
          const style = tab.value ? CATEGORY_PILL_STYLES[tab.value] : ALL_PILL_STYLE;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() =>
                onFilterChange({
                  ...filters,
                  category: tab.value,
                  page: 1,
                })
              }
              aria-pressed={isSelected}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isSelected ? style.active : style.inactive
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Course & Batch scope filters. Rendered only when options are supplied,
          in their own row so the existing 12-column filter grid is untouched. */}
      {showScopeFilters && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
          <div className="lg:col-span-3">
            <Select
              value={filters.courseId !== undefined ? String(filters.courseId) : ""}
              onChange={(e) => handleCourseChange(e.target.value)}
              aria-label="Filter by course"
              options={[
                { value: "", label: "All Courses" },
                ...(courses || []).map((c) => ({
                  value: String(c.courseId),
                  label: c.courseName,
                })),
              ]}
            />
          </div>

          <div className="lg:col-span-3">
            <Select
              value={filters.batchId !== undefined ? String(filters.batchId) : ""}
              onChange={(e) => handleBatchChange(e.target.value)}
              aria-label="Filter by batch"
              options={[
                {
                  value: "",
                  label: availableBatches.length === 0 ? "No batches" : "All Batches",
                },
                ...availableBatches.map((b) => ({
                  value: String(b.batchId),
                  label: b.batchName,
                })),
              ]}
            />
          </div>

          <div className="lg:col-span-3">
            <Select
              value={filters.weekNumber !== undefined ? String(filters.weekNumber) : ""}
              onChange={(e) => handleWeekChange(e.target.value)}
              aria-label="Filter by course week"
              options={[
                { value: "", label: "All Weeks" },
                ...weekOptions.map((week) => ({
                  value: String(week),
                  label: formatWeekLabel(week),
                })),
                // Finding the materials that were never filed to a week is the
                // point of this entry: they are invisible in a week-by-week view.
                { value: "none", label: formatWeekLabel(null) },
              ]}
            />
          </div>
        </div>
      )}

      {/* Main Filter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="lg:col-span-4">
          <Input
            placeholder="Search materials by title..."
            value={filters.search || ""}
            onChange={(e) =>
              onFilterChange({ ...filters, search: e.target.value, page: 1 })
            }
            leftIcon={<SearchIcon className="w-4 h-4 text-slate-400 dark:text-slate-500" />}
            rightIcon={
              filters.search ? (
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, search: "", page: 1 })}
                  className="hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none cursor-pointer"
                  aria-label="Clear search"
                >
                  <XIcon className="w-3.5 h-3.5" />
                </button>
              ) : undefined
            }
          />
        </div>

        {/* Content Type Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.materialType || ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                materialType: (e.target.value as MaterialType) || undefined,
                page: 1,
              })
            }
            options={[
              { value: "", label: "All Types" },
              ...(Object.keys(MATERIAL_TYPE_LABELS) as MaterialType[]).map((type) => ({
                value: type,
                label: MATERIAL_TYPE_LABELS[type],
              })),
            ]}
          />
        </div>

        {/* Status Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.status || ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                status: (e.target.value as MaterialStatus) || undefined,
                page: 1,
              })
            }
            options={[
              { value: "", label: "All Status" },
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
            ]}
          />
        </div>

        {/* Visibility Filter */}
        <div className="lg:col-span-2">
          <Select
            value={filters.visibility || ""}
            onChange={(e) =>
              onFilterChange({
                ...filters,
                visibility: (e.target.value as MaterialVisibility) || undefined,
                page: 1,
              })
            }
            options={[
              { value: "", label: "All Visibility" },
              { value: "VISIBLE", label: "Visible" },
              { value: "HIDDEN", label: "Hidden" },
            ]}
          />
        </div>

        {/* Sorting Dropdown */}
        <div className="lg:col-span-2 flex items-center gap-2">
          <div className="flex-1">
            <Select
              value={sortValue}
              onChange={handleSortChange}
              options={[
                { value: "uploadedAt:desc", label: "Newest First" },
                { value: "uploadedAt:asc", label: "Oldest First" },
                { value: "title:asc", label: "Title: A to Z" },
                { value: "title:desc", label: "Title: Z to A" },
                { value: "category:asc", label: "Category (A to Z)" },
                { value: "materialType:asc", label: "Type (A to Z)" },
                { value: "weekNumber:asc", label: "Week (first to last)" },
                { value: "weekNumber:desc", label: "Week (last to first)" },
              ]}
            />
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="p-2 shrink-0 cursor-pointer text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            title="Refresh list"
          >
            <RefreshCwIcon className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      {/* Download-permission quick filter */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">Downloads:</span>
        {[
          { label: "Any", value: undefined },
          { label: "Allowed", value: true },
          { label: "Blocked", value: false },
        ].map((option) => {
          const isSelected = filters.allowDownload === option.value;
          return (
            <button
              key={option.label}
              type="button"
              onClick={() =>
                onFilterChange({ ...filters, allowDownload: option.value, page: 1 })
              }
              aria-pressed={isSelected}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer border ${
                isSelected
                  ? "bg-slate-800 dark:bg-slate-700 text-white border-slate-800 dark:border-slate-600 shadow-2xs"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/80"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {/* Active Filter Indicators */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between pt-1 text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-semibold text-slate-700 dark:text-slate-300">Filters applied:</span>
            {filters.search && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium">
                Search: &quot;{filters.search}&quot;
              </span>
            )}
            {filters.category && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary/10 dark:bg-primary/20 text-primary dark:text-brand-300 border border-primary/20 dark:border-primary/40 font-medium">
                Category: {MATERIAL_CATEGORY_LABELS[filters.category]}
              </span>
            )}
            {filters.materialType && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-900/60 font-medium">
                Type: {MATERIAL_TYPE_LABELS[filters.materialType]}
              </span>
            )}
            {filters.status && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60 font-medium">
                Status: {filters.status}
              </span>
            )}
            {filters.visibility && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-900/60 font-medium">
                Visibility: {filters.visibility}
              </span>
            )}
            {filters.allowDownload !== undefined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium">
                Downloads: {filters.allowDownload ? "Allowed" : "Blocked"}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 hover:underline cursor-pointer shrink-0 ml-2"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
