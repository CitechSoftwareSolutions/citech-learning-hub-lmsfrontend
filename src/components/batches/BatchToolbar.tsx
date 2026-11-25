import React, { useState } from "react";
import { BatchFilters, CourseSummary, BatchStatus, AccessStatus, BatchType } from "../../types/batch.types";
import { UISelect } from "@/components/common/UISelect";
import { Search, X, Filter, Calendar, Users, SlidersHorizontal } from "lucide-react";

interface BatchToolbarProps {
  filters: BatchFilters;
  onFilterChange: (newFilters: BatchFilters) => void;
  onResetFilters: () => void;
  courses: CourseSummary[];
}

export function BatchToolbar({
  filters,
  onFilterChange,
  onResetFilters,
  courses,
}: BatchToolbarProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.courseId ||
      filters.batchType ||
      filters.status ||
      filters.accessStatus ||
      filters.minCapacity ||
      filters.maxCapacity ||
      filters.startDateFrom ||
      filters.startDateTo
  );

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs space-y-3 transition-colors">
      {/* Primary Toolbar Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search batch by name..."
            value={filters.search || ""}
            onChange={(e) => onFilterChange({ ...filters, search: e.target.value })}
            className="w-full bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-xl text-xs py-2.5 pl-9 pr-8 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-2xs transition-colors"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onFilterChange({ ...filters, search: "" })}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Course Filter */}
        <div className="lg:col-span-3">
          <UISelect
            value={filters.courseId || ""}
            placeholder="Select Course"
            onChange={(e) => onFilterChange({ ...filters, courseId: e.target.value ? Number(e.target.value) : undefined })}
          >
            <option value="">All Courses</option>
            {courses.map((course) => (
              <option key={course.courseId} value={course.courseId}>
                {course.courseName}
              </option>
            ))}
          </UISelect>
        </div>

        {/* Status Filter */}
        <div className="lg:col-span-2">
          <UISelect
            value={filters.status || ""}
            placeholder="Select Status"
            onChange={(e) =>
              onFilterChange({ ...filters, status: (e.target.value as BatchStatus) || undefined })
            }
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="COMPLETED">Completed</option>
          </UISelect>
        </div>

        {/* Access Status Filter */}
        <div className="lg:col-span-2">
          <UISelect
            value={filters.accessStatus || ""}
            placeholder="Select Access"
            onChange={(e) =>
              onFilterChange({ ...filters, accessStatus: (e.target.value as AccessStatus) || undefined })
            }
          >
            <option value="">All Access</option>
            <option value="OPEN">Open (Enrolling)</option>
            <option value="CLOSED">Closed</option>
          </UISelect>
        </div>

        {/* Filter Toggle Button */}
        <div className="lg:col-span-1 flex items-center justify-end">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            aria-label="Toggle advanced capacity and date filters"
            className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
              showAdvanced
                ? "bg-primary/10 text-primary border-primary/30 dark:bg-primary/20"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200/90 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Advanced Filter Drawer Section */}
      {showAdvanced && (
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 bg-slate-50/70 dark:bg-slate-800/40 p-3.5 rounded-xl border border-slate-200/60 dark:border-slate-800">
          <div>
            <UISelect
              label="Batch Type"
              value={filters.batchType || ""}
              placeholder="All Batch Types"
              onChange={(e) =>
                onFilterChange({ ...filters, batchType: (e.target.value as BatchType) || undefined })
              }
            >
              <option value="">All Batch Types</option>
              <option value="CORE_THEORY">Core Theory</option>
              <option value="RAPID_REVISION">Rapid Revision</option>
            </UISelect>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Min Capacity
            </label>
            <input
              type="number"
              min={1}
              placeholder="e.g. 10"
              value={filters.minCapacity || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, minCapacity: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-xl text-xs py-2.5 px-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-2xs transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Max Capacity
            </label>
            <input
              type="number"
              min={1}
              placeholder="e.g. 50"
              value={filters.maxCapacity || ""}
              onChange={(e) =>
                onFilterChange({ ...filters, maxCapacity: e.target.value ? Number(e.target.value) : undefined })
              }
              className="w-full bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-xl text-xs py-2.5 px-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-2xs transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Start Date From
            </label>
            <input
              type="date"
              min="1970-01-01"
              max="2099-12-31"
              value={filters.startDateFrom || ""}
              onChange={(e) => {
                const val = e.target.value;
                if (!val) {
                  onFilterChange({ ...filters, startDateFrom: undefined });
                  return;
                }
                const parts = val.split("-");
                if (parts[0] && parts[0].length > 4) {
                  parts[0] = parts[0].slice(0, 4);
                }
                onFilterChange({ ...filters, startDateFrom: parts.join("-") });
              }}
              className="w-full bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 rounded-xl text-xs py-2 px-3 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 shadow-2xs transition-colors"
            />
          </div>

          <div>
            <UISelect
              label="Sort Results By"
              value={`${filters.sortBy || "createdAt"}-${filters.sortOrder || "desc"}`}
              placeholder="Sort Results"
              onChange={(e) => {
                const parts = e.target.value.split("-");
                const sortBy = parts[0] as BatchFilters["sortBy"];
                const sortOrder = parts[1] as "asc" | "desc";
                onFilterChange({ ...filters, sortBy, sortOrder });
              }}
            >
              <option value="createdAt-desc">Newest Created First</option>
              <option value="createdAt-asc">Oldest Created First</option>
              <option value="batchName-asc">Batch Name (A - Z)</option>
              <option value="batchName-desc">Batch Name (Z - A)</option>
              <option value="startDate-asc">Earliest Start Date</option>
              <option value="capacity-desc">Highest Capacity</option>
            </UISelect>
          </div>
        </div>
      )}

      {/* Active Filter Chips & Reset */}
      {hasActiveFilters && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold flex items-center gap-1 text-slate-600 dark:text-slate-300">
              <Filter className="w-3.5 h-3.5" /> Active Filters:
            </span>
            {filters.search && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium border border-slate-200 dark:border-slate-700">
                Search: &quot;{filters.search}&quot;
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, search: "" })}
                  className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.courseId && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-medium border border-primary/20">
                Course: {courses.find((c) => c.courseId === Number(filters.courseId))?.courseName || filters.courseId}
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, courseId: undefined })}
                  className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.batchType && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 text-[11px] font-medium border border-purple-200 dark:border-purple-800">
                Type: {filters.batchType === "CORE_THEORY" ? "Core Theory" : "Rapid Revision"}
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, batchType: undefined })}
                  className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.status && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium border border-slate-200 dark:border-slate-700">
                Status: {filters.status}
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, status: undefined })}
                  className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.accessStatus && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-medium border border-slate-200 dark:border-slate-700">
                Access: {filters.accessStatus}
                <button
                  type="button"
                  onClick={() => onFilterChange({ ...filters, accessStatus: undefined })}
                  className="hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs text-rose-600 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-300 font-semibold cursor-pointer"
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
}
