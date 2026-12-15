import React, { useState } from "react";
import { EditBatchModal } from "./EditBatchModal";
import { BatchStudentsPanel } from "./BatchStudentsPanel";
import { BatchScheduleManager } from "../courses/BatchScheduleManager";
import { Batch } from "../../types/batch.types";
import { updateBatchGroupLink, sendBatchGroupLink } from "../../services/batch.service";
import { WhatsAppGroupPanel } from "../common/WhatsAppGroupPanel";
import { Drawer } from "../ui/Drawer";
import { BatchStatusBadge, AccessStatusBadge, BatchTypeBadge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { formatBatchDate, calculateBatchDuration } from "../../utils/date";
import {
  CalendarIcon,
  BookOpenIcon,
  UserPlusIcon,
  Trash2Icon,
  ClockIcon,
  EditIcon,
} from "../ui/Icons";

interface BatchDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  batch: Batch | null;
  onAssignClick: (batch: Batch) => void;
  onDeleteClick: (batch: Batch) => void;
  /** The batch changed (its WhatsApp link was saved): show the saved version */
  onBatchUpdated: (batch: Batch) => void;
  /** Bump to reload the students list (after a student was assigned) */
  studentsVersion?: number;
  /** Students were removed or moved: refresh the batch list's counts */
  onStudentsChanged?: () => void;
  onToast: (type: "success" | "error", message: string, title?: string) => void;
}

export function BatchDetailDrawer({
  isOpen,
  onClose,
  batch,
  onAssignClick,
  onDeleteClick,
  onBatchUpdated,
  studentsVersion = 0,
  onStudentsChanged,
  onToast,
}: BatchDetailDrawerProps) {
  const [editing, setEditing] = useState(false);
  if (!batch) return null;

  const startDateFormatted = formatBatchDate(batch.startDate) || "Not set";
  const endDateFormatted = formatBatchDate(batch.endDate) || "Not set";
  const createdOnFormatted = formatBatchDate(batch.createdAt) || "Not set";
  const duration = calculateBatchDuration(batch.startDate, batch.endDate) || "Not set";

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={batch.batchName}
      subtitle={batch.course?.courseName || `Course #${batch.courseId}`}
      width="lg"
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onClose();
              onDeleteClick(batch);
            }}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
            className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            Delete Batch
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={onClose}>
              Close
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setEditing(true)}
              leftIcon={<EditIcon className="w-4 h-4" />}
            >
              Edit batch
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onAssignClick(batch)}
              leftIcon={<UserPlusIcon className="w-4 h-4" />}
            >
              Add Student
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-6">
        {/* Status & Key Metrics Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 p-3.5 rounded-xl">
          <div>
            <span className="text-[11px] text-slate-400 font-medium block">Status</span>
            <div className="mt-1">
              <BatchStatusBadge status={batch.status} />
            </div>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-medium block">Batch Type</span>
            <div className="mt-1">
              <BatchTypeBadge batchType={batch.batchType} />
            </div>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-medium block">Admissions</span>
            <div className="mt-1">
              <AccessStatusBadge status={batch.accessStatus} />
            </div>
          </div>
          <div>
            <span className="text-[11px] text-slate-400 font-medium block">Capacity</span>
            <span className="text-xs font-semibold text-slate-900 dark:text-white mt-1 block">
              {batch._count ? `${batch._count.enrollments} / ${batch.capacity}` : batch.capacity} Students
            </span>
          </div>
          {batch.scheduleLabel && (
            <div>
              <span className="text-[11px] text-slate-400 font-medium block">Schedule</span>
              <span className="text-xs font-semibold text-slate-900 dark:text-white mt-1 block">{batch.scheduleLabel}</span>
              {batch.scheduleDetails && <span className="text-[11px] text-slate-500 block">{batch.scheduleDetails}</span>}
            </div>
          )}
        </div>

        <BatchStudentsPanel
          batch={batch}
          version={studentsVersion}
          onAssignClick={() => onAssignClick(batch)}
          onChanged={() => onStudentsChanged?.()}
          onToast={onToast}
        />

        {/* Schedule & Academic Timeline Section */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Schedule & Academic Timeline
          </h4>
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Start Date</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-1">
                  <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                  {startDateFormatted}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">End Date</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-1">
                  <CalendarIcon className="w-3.5 h-3.5 text-slate-400" />
                  {endDateFormatted}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Duration</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 mt-1">
                  <ClockIcon className="w-3.5 h-3.5 text-slate-400" />
                  {duration}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-medium">Created On</span>
                <span className="font-medium text-slate-600 dark:text-slate-400 block mt-1">
                  {createdOnFormatted}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Course & Curriculum Details */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Training Program & Curriculum
          </h4>
          <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 space-y-3 text-xs">
            <div className="flex items-start gap-3">
              <BookOpenIcon className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-slate-900 dark:text-white block">
                  {batch.course?.courseName || `Course #${batch.courseId}`}
                </span>
                {batch.course?.durationWeeks && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    Parent Course Duration: {batch.course.durationWeeks} weeks
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Lecture schedule: start, reschedule, remove, add extra sessions, change the weekly day/time */}
        <div className="space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Lecture schedule</h4>
          <BatchScheduleManager
            key={batch.batchId}
            batchId={batch.batchId}
            batchName={batch.batchName}
            courseWeeks={batch.course?.durationWeeks || 12}
            liveBasePath="/admin/live"
          />
        </div>

        <WhatsAppGroupPanel
          key={`${batch.batchId}:${batch.whatsappGroupUrl ?? ""}`}
          url={batch.whatsappGroupUrl ?? null}
          audience="the students in this batch"
          onSave={async (url) => {
            const saved = await updateBatchGroupLink(batch.batchId, url);
            onBatchUpdated({ ...batch, ...saved, course: batch.course });
          }}
          onSend={() => sendBatchGroupLink(batch.batchId)}
          onToast={onToast}
        />
      </div>
      <EditBatchModal
        batch={editing ? batch : null}
        onClose={() => setEditing(false)}
        onSaved={(saved) => {
          setEditing(false);
          onBatchUpdated(saved);
          onToast("success", "Batch details saved", "Batch updated");
        }}
      />
    </Drawer>
  );
}
