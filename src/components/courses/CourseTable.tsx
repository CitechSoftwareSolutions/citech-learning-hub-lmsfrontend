import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Course } from "../../types/course.types";
import { CourseStatusBadge } from "../ui/Badge";
import { stripCourseMetadata, getCourseCoverUrl } from "@/utils/course";
import { CoursePriceSummary } from "./CoursePriceSummary";
import { CoursePromotionBadges } from "./CoursePromotionBadges";
import { CourseCoverImage } from "./CourseCoverImage";
import { LearningLoader } from "@/components/common/LearningLoader";
import { courseCategoryLabel } from "./courseCategory";
import {
  Eye,
  Edit,
  Trash2,
  Settings,
  BarChart2,
  Clock,
  BookOpen,
  MoreVertical,
  Layers,
  Star,
  Tag,
} from "lucide-react";

interface CourseTableProps {
  courses: Course[];
  isLoading: boolean;
  onViewDetails: (course: Course) => void;
  onEditClick: (course: Course) => void;
  onDeleteClick: (course: Course) => void;
  onCreateClick: () => void;
  isFiltering: boolean;
  /** Feature / unfeature on the website (the star button) */
  onToggleFeatured?: (course: Course) => void;
  /** Open the limited-time offer manager */
  onManageOffer?: (course: Course) => void;
  /** Course whose featured flag is being saved, to disable its star meanwhile */
  featuringCourseId?: number | null;
  /**
   * Selection is optional: when these are omitted the table renders exactly as
   * it did before bulk actions existed, with no checkbox column.
   */
  selectable?: boolean;
  isSelected?: (courseId: number) => boolean;
  onToggleSelect?: (courseId: number) => void;
  onToggleSelectAll?: () => void;
  isAllSelected?: boolean;
  isSomeSelected?: boolean;
}

export function CourseTable({
  courses,
  isLoading,
  onViewDetails,
  onEditClick,
  onDeleteClick,
  onCreateClick,
  isFiltering,
  onToggleFeatured,
  onManageOffer,
  featuringCourseId = null,
  selectable = false,
  isSelected,
  onToggleSelect,
  onToggleSelectAll,
  isAllSelected = false,
  isSomeSelected = false,
}: CourseTableProps) {
  const [openMenuCourseId, setOpenMenuCourseId] = useState<number | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Close overflow menu on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuCourseId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden p-14 flex items-center justify-center">
        <LearningLoader
          size={52}
          speed={2.2}
          text="Loading Course Curricula..."
        />
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-14 text-center flex flex-col items-center justify-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mb-3">
          <BookOpen className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-bold text-slate-800 dark:text-white">
          {isFiltering ? "No matching courses found" : "No courses created yet"}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1 mb-4 leading-relaxed">
          {isFiltering
            ? "We couldn't find any courses matching your search criteria. Try adjusting or clearing filters."
            : "Get started by creating your first course to configure curricula and batches."}
        </p>
        {!isFiltering && (
          <button
            type="button"
            onClick={onCreateClick}
            className="px-4 py-2 bg-primary hover:opacity-90 text-on-primary rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
          >
            + Create First Course
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
      <div className="overflow-x-auto w-full">
        <table className="w-full min-w-[1000px] text-left text-xs border-collapse">
          <thead className="bg-slate-50/80 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
            <tr>
              {selectable && (
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isSomeSelected;
                    }}
                    onChange={() => onToggleSelectAll?.()}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary focus:ring-primary cursor-pointer accent-primary"
                    aria-label="Select all courses"
                  />
                </th>
              )}
              <th className="py-3 px-3.5 w-24 whitespace-nowrap">Course ID</th>
              <th className="py-3 px-3.5 min-w-[220px]">Course & Curriculum</th>
              <th className="py-3 px-3.5 min-w-[140px] whitespace-nowrap">Academic Weeks</th>
              <th className="py-3 px-3.5 min-w-[160px] whitespace-nowrap">Tuition Price</th>
              <th className="py-3 px-3.5 min-w-[150px] whitespace-nowrap">Promotion</th>
              <th className="py-3 px-3.5 w-28 whitespace-nowrap">Status</th>
              <th className="py-3 px-4 w-36 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {courses.map((course) => {
              const coverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);

              const isMenuOpen = openMenuCourseId === course.courseId;
              const rowSelected = selectable && Boolean(isSelected?.(course.courseId));

              return (
                <tr
                  key={course.courseId}
                  className={`transition-colors group cursor-pointer ${
                    rowSelected
                      ? "bg-primary/10 dark:bg-primary/20"
                      : "hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                  }`}
                  onClick={() => onViewDetails(course)}
                >
                  {/* Selection checkbox — stops propagation so ticking a row
                      does not also open the detail drawer. */}
                  {selectable && (
                    <td
                      className="py-3 px-3 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={rowSelected}
                        onChange={() => onToggleSelect?.(course.courseId)}
                        className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-primary focus:ring-primary cursor-pointer accent-primary"
                        aria-label={`Select course ${course.courseName}`}
                      />
                    </td>
                  )}

                  {/* Course ID */}
                  <td className="py-3 px-3.5 font-mono font-bold text-primary whitespace-nowrap">
                    #{course.courseId}
                  </td>

                  {/* Course Title & Curriculum */}
                  <td className="py-3 px-3.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                    {coverUrl && (
                      <CourseCoverImage
                        src={coverUrl}
                        compact
                        className="w-14 h-9 rounded-md border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 dark:text-white group-hover:text-primary transition-colors block truncate max-w-[260px]">
                        {course.courseName}
                      </span>
                      <span className={`text-[11px] font-semibold ${course.category ? "text-primary" : "text-amber-600"}`}>
                        {courseCategoryLabel(course.category)}
                      </span>
                      {stripCourseMetadata(course.description) && (
                        <p
                          className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 truncate max-w-[260px]"
                          title={stripCourseMetadata(course.description)}
                        >
                          {stripCourseMetadata(course.description)}
                        </p>
                      )}
                    </div>
                    </div>
                  </td>

                  {/* Duration */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 font-medium">
                      <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                      <span>{course.durationWeeks} {course.durationWeeks === 1 ? "week" : "weeks"}</span>
                    </div>
                  </td>

                  {/* Tuition Price */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <CoursePriceSummary course={course} />
                  </td>

                  {/* Promotion: featured + limited-time offer */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <CoursePromotionBadges course={course} />
                  </td>

                  {/* Status */}
                  <td className="py-3 px-3.5 whitespace-nowrap">
                    <CourseStatusBadge status={course.status} />
                  </td>

                  {/* Actions */}
                  <td
                    className="py-3 px-4 text-right whitespace-nowrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {/* Featured on the website */}
                      {onToggleFeatured && (
                        <button
                          type="button"
                          onClick={() => onToggleFeatured(course)}
                          disabled={featuringCourseId === course.courseId}
                          title={course.isFeatured ? "Remove from featured" : "Feature on the website"}
                          aria-label={course.isFeatured ? "Remove from featured" : "Feature on the website"}
                          aria-pressed={Boolean(course.isFeatured)}
                          className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-wait"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              course.isFeatured ? "fill-amber-400 text-amber-500" : "text-slate-400 hover:text-amber-500"
                            }`}
                          />
                        </button>
                      )}

                      {/* View Details */}
                      <button
                        type="button"
                        onClick={() => onViewDetails(course)}
                        title="View Details"
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        aria-label="View Course Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Edit Course */}
                      <button
                        type="button"
                        onClick={() => onEditClick(course)}
                        title="Edit Course"
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        aria-label="Edit Course"
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      {/* Cutoff Settings */}
                      <Link
                        href={`/admin/courses/${course.courseId}`}
                        title="Cutoff Settings"
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center justify-center"
                        aria-label="Cutoff Settings"
                      >
                        <Settings className="w-4 h-4" />
                      </Link>

                      {/* Cohort Analytics */}
                      <Link
                        href={`/admin/courses/${course.courseId}/analytics`}
                        title="Cohort Analytics"
                        className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center justify-center"
                        aria-label="Cohort Analytics"
                      >
                        <BarChart2 className="w-4 h-4" />
                      </Link>

                      {/* More Menu (Delete & Options) */}
                      <div className="relative inline-block text-left" ref={isMenuOpen ? menuRef : undefined}>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuCourseId(isMenuOpen ? null : course.courseId)
                          }
                          className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          aria-label="Course Options"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>

                        {isMenuOpen && (
                          <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white dark:bg-slate-800 shadow-xl border border-slate-200 dark:border-slate-700 py-1 z-30 text-left animate-in fade-in zoom-in-95 duration-100">
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuCourseId(null);
                                onViewDetails(course);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-2 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400" />
                              View Details
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuCourseId(null);
                                onEditClick(course);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-2 cursor-pointer"
                            >
                              <Edit className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400" />
                              Edit Course
                            </button>
                            <Link
                              href={`/admin/courses/${course.courseId}`}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-2 cursor-pointer"
                            >
                              <Settings className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400" />
                              Cutoff Settings
                            </Link>
                            <Link
                              href={`/admin/courses/${course.courseId}/analytics`}
                              className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-2 cursor-pointer"
                            >
                              <BarChart2 className="w-3.5 h-3.5 text-slate-400 dark:text-slate-400" />
                              Cohort Analytics
                            </Link>
                            {onManageOffer && !course.isFree && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuCourseId(null);
                                  onManageOffer(course);
                                }}
                                className="w-full text-left px-3.5 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700/60 flex items-center gap-2 cursor-pointer"
                              >
                                <Tag className="w-3.5 h-3.5 text-rose-500" />
                                Manage Offer
                              </button>
                            )}
                            <div className="border-t border-slate-100 dark:border-slate-700 my-1"></div>
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuCourseId(null);
                                onDeleteClick(course);
                              }}
                              className="w-full text-left px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete Course
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
