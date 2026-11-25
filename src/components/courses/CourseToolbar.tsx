import React from "react";
import { CourseFilters, CourseStatus } from "../../types/course.types";
import { UISelect } from "@/components/common/UISelect";
import { Search, X, Filter } from "lucide-react";

interface CourseToolbarProps {
  filters: CourseFilters;
  onFilterChange: (newFilters: CourseFilters) => void;
  onResetFilters: () => void;
}

export function CourseToolbar({
  filters,
  onFilterChange,
  onResetFilters,
}: CourseToolbarProps) {
  const hasActiveFilters = Boolean(
    (filters.search && filters.search.trim().length > 0) ||
      filters.status ||
      (filters.sortBy && filters.sortBy !== "createdAt") ||
      (filters.sortOrder && filters.sortOrder !== "desc")
  );

  const sortValue = `${filters.sortBy || "createdAt"}:${filters.sortOrder || "desc"}`;

  const handleSortChange = (value: string) => {
    const [field, order] = value.split(":");
    onFilterChange({
      ...filters,
      sortBy: field as "createdAt" | "courseName" | "price" | "durationWeeks",
      sortOrder: order as "asc" | "desc",
    });
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs space-y-3 transition-colors">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Search Input */}
        <div className="lg:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search courses by title or description..."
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

        {/* Status Filter */}
        <div className="lg:col-span-3">
          <UISelect
            value={filters.status || ""}
            placeholder="Select Status"
            onChange={(e) =>
              onFilterChange({ ...filters, status: (e.target.value as CourseStatus) || undefined })
            }
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="DRAFT">Draft</option>
          </UISelect>
        </div>

        {/* Sort Select */}
        <div className="lg:col-span-3">
          <UISelect
            value={sortValue}
            placeholder="Sort Courses"
            onChange={(e) => handleSortChange(e.target.value)}
          >
            <option value="createdAt:desc">Sort: Newest First</option>
            <option value="createdAt:asc">Sort: Oldest First</option>
            <option value="courseName:asc">Name (A to Z)</option>
            <option value="courseName:desc">Name (Z to A)</option>
            <option value="price:asc">Price (Low to High)</option>
            <option value="price:desc">Price (High to Low)</option>
            <option value="durationWeeks:desc">Duration (Longest)</option>
            <option value="durationWeeks:asc">Duration (Shortest)</option>
          </UISelect>
        </div>
      </div>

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
                  onClick={() => onFilterChange({ ...filters, search: "" })}
                  className="hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {filters.status && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-medium border border-primary/20">
                Status: {filters.status}
                <button
                  onClick={() => onFilterChange({ ...filters, status: undefined })}
                  className="hover:text-rose-600 dark:hover:text-rose-400"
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
