import React from 'react';
import type { RecordingItem } from '@/lib/recordings-api';
import { formatDuration } from '@/lib/vimeo';
import { useSystemDateFormat } from '@/lib/date-utils';
import { Button } from '@/components/ui/Button';
import { BookOpenIcon, CalendarIcon, EditIcon, EyeIcon, LayersIcon, Trash2Icon, VideoIcon, GraduationCapIcon } from '@/components/ui/Icons';
import { RecordingStateBadge, RecordingThumb, recordingState } from './RecordingParts';

interface RecordingTableProps {
  recordings: RecordingItem[];
  isLoading: boolean;
  onViewDetails: (recording: RecordingItem) => void;
  onEditClick: (recording: RecordingItem) => void;
  onDeleteClick: (recording: RecordingItem) => void;
  onToggleVisibility: (recording: RecordingItem) => void;
  onCreateClick: () => void;
  isFiltering: boolean;
}

export function RecordingTable({
  recordings,
  isLoading,
  onViewDetails,
  onEditClick,
  onDeleteClick,
  onToggleVisibility,
  onCreateClick,
  isFiltering,
}: RecordingTableProps) {
  const { formatDate } = useSystemDateFormat();

  if (isLoading) {
    return (
      <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden">
        <div className="p-6 space-y-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="animate-pulse flex items-center justify-between gap-4 py-3 border-b border-slate-100 dark:border-slate-800 last:border-0">
              <div className="flex items-center gap-3 w-1/3">
                <div className="w-16 h-10 bg-slate-100 dark:bg-slate-800 rounded-md"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-3/4"></div>
                  <div className="h-3 bg-slate-100 dark:bg-slate-800 rounded w-1/2"></div>
                </div>
              </div>
              <div className="w-1/6 h-4 bg-slate-100 dark:bg-slate-800 rounded"></div>
              <div className="w-16 h-4 bg-slate-100 dark:bg-slate-800 rounded"></div>
              <div className="w-16 h-6 bg-slate-100 dark:bg-slate-800 rounded-full"></div>
              <div className="w-24 h-8 bg-slate-100 dark:bg-slate-800 rounded-lg"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (recordings.length === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 mx-auto flex items-center justify-center mb-4">
          <VideoIcon className="w-6 h-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
          {isFiltering ? 'No recordings match your filters' : 'No recordings added yet'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mb-5">
          {isFiltering
            ? 'Try broadening your search or clearing the filters to see every recording.'
            : 'Add a lecture recording from Vimeo and choose the course, batch and module it belongs to.'}
        </p>
        <Button variant="primary" size="sm" onClick={onCreateClick} className="cursor-pointer">
          Add First Recording
        </Button>
      </div>
    );
  }

  return (
    <div className="hidden lg:block bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200/90 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/60 text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              <th className="py-3 px-4">Recording</th>
              <th className="py-3 px-4">Course &amp; Batch</th>
              <th className="py-3 px-4">Duration</th>
              <th className="py-3 px-4">Visibility</th>
              <th className="py-3 px-4">Uploaded</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs text-slate-700 dark:text-slate-300">
            {recordings.map((rec) => {
              const state = recordingState(rec);
              return (
                <tr key={rec.material_id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                  {/* Recording */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <button type="button" onClick={() => onViewDetails(rec)} className="cursor-pointer" aria-label={`View ${rec.title}`}>
                        <RecordingThumb recording={rec} />
                      </button>
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onViewDetails(rec)}
                          className="font-semibold text-slate-900 dark:text-white hover:text-primary dark:hover:text-brand-400 transition-colors line-clamp-1 text-left cursor-pointer"
                          title={rec.title}
                        >
                          {rec.title}
                        </button>
                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 dark:text-slate-500">
                          <span className="font-mono bg-slate-100 dark:bg-slate-800 px-1 rounded text-slate-600 dark:text-slate-300 text-[10px]">v{rec.version}</span>
                          {rec.deadline_at && (
                            <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 px-1 rounded text-[10px]">
                              <CalendarIcon className="w-3 h-3" />
                              Until {formatDate(rec.deadline_at)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Course, batch, module */}
                  <td className="py-3.5 px-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                        <GraduationCapIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        {rec.course_name}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <LayersIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        {rec.batch_name}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <BookOpenIcon className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        {rec.module_name}
                      </span>
                    </div>
                  </td>

                  {/* Duration */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">{formatDuration(rec.duration_secs)}</td>

                  {/* Visibility */}
                  <td className="py-3.5 px-4 whitespace-nowrap">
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
                  </td>

                  {/* Uploaded */}
                  <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400">
                    <div>{formatDate(rec.uploaded_at)}</div>
                    <div className="text-[10px] text-slate-400 dark:text-slate-500">by {rec.uploaded_by_name}</div>
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1.5">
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
