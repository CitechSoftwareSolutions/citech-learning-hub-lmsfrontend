import React from 'react';
import type { RecordingItem } from '@/lib/recordings-api';
import { formatDuration } from '@/lib/vimeo';
import { useSystemDateFormat } from '@/lib/date-utils';
import { BookOpenIcon, ClockIcon, EditIcon, EyeIcon, GraduationCapIcon, LayersIcon, Trash2Icon } from '@/components/ui/Icons';
import { RecordingStateBadge, RecordingThumb, recordingState } from './RecordingParts';

interface RecordingCardsMobileProps {
  recordings: RecordingItem[];
  isLoading: boolean;
  onViewDetails: (recording: RecordingItem) => void;
  onEditClick: (recording: RecordingItem) => void;
  onDeleteClick: (recording: RecordingItem) => void;
  onToggleVisibility: (recording: RecordingItem) => void;
}

export function RecordingCardsMobile({
  recordings,
  isLoading,
  onViewDetails,
  onEditClick,
  onDeleteClick,
  onToggleVisibility,
}: RecordingCardsMobileProps) {
  const { formatDate } = useSystemDateFormat();

  if (isLoading) {
    return (
      <div className="lg:hidden space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
            <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
            <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2"></div>
            <div className="flex gap-2">
              <div className="h-5 w-14 bg-slate-100 dark:bg-slate-800 rounded"></div>
              <div className="h-5 w-14 bg-slate-100 dark:bg-slate-800 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (recordings.length === 0) return null; // The empty state is shown by the table component

  return (
    <div className="lg:hidden space-y-3">
      {recordings.map((rec) => {
        const state = recordingState(rec);
        return (
          <div key={rec.material_id} className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs space-y-3">
            <div className="flex items-start gap-3">
              <RecordingThumb recording={rec} />
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onViewDetails(rec)}
                  className="text-sm font-semibold text-slate-900 dark:text-white hover:text-primary dark:hover:text-brand-400 text-left line-clamp-2"
                >
                  {rec.title}
                </button>
                <div className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <ClockIcon className="w-3 h-3" />
                  {formatDuration(rec.duration_secs)} · {formatDate(rec.uploaded_at)}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 dark:text-slate-400 space-y-1 pt-1 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                <GraduationCapIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{rec.course_name}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <LayersIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{rec.batch_name}</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <BookOpenIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                <span>{rec.module_name}</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              {state === 'visible' || state === 'hidden' ? (
                <button
                  type="button"
                  onClick={() => onToggleVisibility(rec)}
                  className="cursor-pointer transition-transform active:scale-95 text-left"
                  title="Click to toggle visibility"
                >
                  <RecordingStateBadge recording={rec} />
                </button>
              ) : (
                <RecordingStateBadge recording={rec} />
              )}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onViewDetails(rec)}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="View details"
                >
                  <EyeIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onEditClick(rec)}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-primary dark:hover:text-brand-400 hover:bg-primary/10 dark:hover:bg-primary/20 transition-colors cursor-pointer"
                  title="Edit recording"
                >
                  <EditIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteClick(rec)}
                  className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title="Delete recording"
                >
                  <Trash2Icon className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
