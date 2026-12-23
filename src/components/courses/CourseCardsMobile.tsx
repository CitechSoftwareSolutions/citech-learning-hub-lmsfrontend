import React from "react";
import Link from "next/link";
import { Course } from "../../types/course.types";
import { CourseStatusBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { stripCourseMetadata, getCourseCoverUrl } from "@/utils/course";
import { CoursePriceSummary } from "./CoursePriceSummary";
import { CoursePromotionBadges } from "./CoursePromotionBadges";
import { CourseCoverImage } from "./CourseCoverImage";
import { Star, Tag } from "lucide-react";
import { courseCategoryLabel } from "./courseCategory";
import {
  ClockIcon,
  EditIcon,
  Trash2Icon,
  SettingsIcon,
  BarChartIcon,
} from "../ui/Icons";

interface CourseCardsMobileProps {
  courses: Course[];
  onViewDetails: (course: Course) => void;
  onEditClick: (course: Course) => void;
  onDeleteClick: (course: Course) => void;
  onToggleFeatured?: (course: Course) => void;
  onManageOffer?: (course: Course) => void;
  featuringCourseId?: number | null;
  /** Optional: omitting these renders the cards exactly as before. */
  selectable?: boolean;
  isSelected?: (courseId: number) => boolean;
  onToggleSelect?: (courseId: number) => void;
}

export function CourseCardsMobile({
  courses,
  onViewDetails,
  onEditClick,
  onDeleteClick,
  onToggleFeatured,
  onManageOffer,
  featuringCourseId = null,
  selectable = false,
  isSelected,
  onToggleSelect,
}: CourseCardsMobileProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:hidden">
      {courses.map((course) => {
        const coverUrl = getCourseCoverUrl(course.courseId, course.coverImageKey);

        const cardSelected = selectable && Boolean(isSelected?.(course.courseId));

        return (
          <div
            key={course.courseId}
            onClick={() => onViewDetails(course)}
            className={`bg-white rounded-xl border shadow-2xs p-4 flex flex-col gap-3 transition-colors cursor-pointer ${
              cardSelected
                ? "border-primary bg-primary/5"
                : "border-slate-200/90 hover:border-brand-300"
            }`}
          >
            {coverUrl && (
              <CourseCoverImage src={coverUrl} className="w-full aspect-[16/7] rounded-lg border border-slate-200" />
            )}

            {/* Header: Title & Badge */}
            <div className="flex items-start justify-between gap-2">
              {selectable && (
                <span
                  className="pt-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={cardSelected}
                    onChange={() => onToggleSelect?.(course.courseId)}
                    className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer accent-primary"
                    aria-label={`Select course ${course.courseName}`}
                  />
                </span>
              )}
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug truncate">
                    {course.courseName}
                  </h3>
                </div>
                <span className="text-xs text-slate-400">
                  Course ID: #{course.courseId} · {courseCategoryLabel(course.category)}
                </span>
              </div>
              <CourseStatusBadge status={course.status} />
            </div>

            {/* Description Snippet */}
            {stripCourseMetadata(course.description) && (
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                {stripCourseMetadata(course.description)}
              </p>
            )}

            {/* Timeline and Tuition */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block">Academic Weeks</span>
                <span className="text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                  <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                  {course.durationWeeks} {course.durationWeeks === 1 ? "week" : "weeks"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Tuition Price</span>
                <span className="mt-0.5 block">
                  <CoursePriceSummary course={course} />
                </span>
              </div>
              {(course.isFeatured || (course.offers?.length ?? 0) > 0) && (
                <div className="col-span-2">
                  <CoursePromotionBadges course={course} />
                </div>
              )}
            </div>

            {/* Teammate Links & Actions */}
            <div
              className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-1">
                <Link
                  href={`/admin/courses/${course.courseId}`}
                  className="p-1.5 text-slate-500 hover:text-brand-700 hover:bg-brand-50 rounded-md transition-colors"
                  title="Cutoff Settings"
                >
                  <SettingsIcon className="w-4 h-4" />
                </Link>
                <Link
                  href={`/admin/courses/${course.courseId}/analytics`}
                  className="p-1.5 text-slate-500 hover:text-brand-700 hover:bg-brand-50 rounded-md transition-colors"
                  title="Cohort Analytics"
                >
                  <BarChartIcon className="w-4 h-4" />
                </Link>
                {onToggleFeatured && (
                  <button
                    type="button"
                    onClick={() => onToggleFeatured(course)}
                    disabled={featuringCourseId === course.courseId}
                    className="p-1.5 rounded-md hover:bg-amber-50 transition-colors disabled:opacity-50"
                    title={course.isFeatured ? "Remove from featured" : "Feature on the website"}
                    aria-label={course.isFeatured ? "Remove from featured" : "Feature on the website"}
                    aria-pressed={Boolean(course.isFeatured)}
                  >
                    <Star className={`w-4 h-4 ${course.isFeatured ? "fill-amber-400 text-amber-500" : "text-slate-500"}`} />
                  </button>
                )}
                {onManageOffer && !course.isFree && (
                  <button
                    type="button"
                    onClick={() => onManageOffer(course)}
                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                    title="Manage Offer"
                    aria-label="Manage Offer"
                  >
                    <Tag className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onEditClick(course)}
                  leftIcon={<EditIcon className="w-3.5 h-3.5" />}
                >
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onDeleteClick(course)}
                  className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                  aria-label="Delete Course"
                >
                  <Trash2Icon className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
