import React from "react";
import { Batch } from "../../types/batch.types";
import { BatchStatusBadge, AccessStatusBadge, BatchTypeBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { formatBatchTimeline } from "../../utils/date";
import { UserPlusIcon, EyeIcon, Trash2Icon, CalendarIcon, BookOpenIcon, UsersIcon, EditIcon } from "../ui/Icons";

interface BatchCardsMobileProps {
  batches: Batch[];
  onViewDetails: (batch: Batch) => void;
  onAssignStudent: (batch: Batch) => void;
  onDeleteClick: (batch: Batch) => void;
  onEditClick: (batch: Batch) => void;
  /** Optional: omitting these renders the cards exactly as before. */
  selectable?: boolean;
  isSelected?: (batchId: number) => boolean;
  onToggleSelect?: (batchId: number) => void;
}

export function BatchCardsMobile({
  batches,
  onViewDetails,
  onAssignStudent,
  onDeleteClick,
  onEditClick,
  selectable = false,
  isSelected,
  onToggleSelect,
}: BatchCardsMobileProps) {
  return (
    <div className="grid grid-cols-1 gap-3 md:hidden">
      {batches.map((batch) => {
        const cardSelected = selectable && Boolean(isSelected?.(batch.batchId));

        return (
          <div
            key={batch.batchId}
            onClick={() => onViewDetails(batch)}
            className={`bg-white rounded-xl border shadow-2xs p-4 flex flex-col gap-3 transition-colors ${
              cardSelected
                ? "border-primary bg-primary/5"
                : "border-slate-200/90 hover:border-brand-300"
            }`}
          >
            {/* Header: Title & Badges */}
            <div className="flex items-start justify-between gap-2">
              {selectable && (
                <span
                  className="pt-0.5 shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={cardSelected}
                    onChange={() => onToggleSelect?.(batch.batchId)}
                    className="w-4 h-4 rounded border-slate-300 text-primary focus:ring-primary cursor-pointer accent-primary"
                    aria-label={`Select batch ${batch.batchName}`}
                  />
                </span>
              )}
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">{batch.batchName}</h3>
                  <BatchTypeBadge batchType={batch.batchType} />
                </div>
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <BookOpenIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  {batch.course?.courseName || `Course #${batch.courseId}`}
                </span>
              </div>
              <div className="flex flex-col items-end gap-1 shrink-0">
                <BatchStatusBadge status={batch.status} />
                <AccessStatusBadge status={batch.accessStatus} />
              </div>
            </div>

            {/* Timeline and Capacity */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 text-[11px] block">Timeline</span>
                <span className="text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                  <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                  {formatBatchTimeline(batch.startDate, batch.endDate)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 text-[11px] block">Students</span>
                <span className="text-slate-700 font-medium flex items-center gap-1 mt-0.5">
                  <UsersIcon className="w-3.5 h-3.5 text-slate-400" />
                  {batch._count ? `${batch._count.enrollments} / ${batch.capacity}` : `${batch.capacity} places`}
                </span>
              </div>
            </div>

            {/* Mobile Actions */}
            <div
              className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                variant="subtle"
                size="sm"
                onClick={() => onAssignStudent(batch)}
                leftIcon={<UserPlusIcon className="w-3.5 h-3.5" />}
              >
                Assign
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onViewDetails(batch)}
                leftIcon={<EyeIcon className="w-3.5 h-3.5" />}
              >
                Students
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEditClick(batch)}
                leftIcon={<EditIcon className="w-3.5 h-3.5" />}
              >
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onDeleteClick(batch)}
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50"
              >
                <Trash2Icon className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
