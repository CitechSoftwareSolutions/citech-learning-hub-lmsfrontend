import React from 'react';
import { Button } from '@/components/ui/Button';
import { PlusIcon, VideoIcon } from '@/components/ui/Icons';
import type { RecordingsSummary } from '@/lib/recordings-api';

interface RecordingManagementHeaderProps {
  onCreateClick: () => void;
  summary?: RecordingsSummary | null;
}

export function RecordingManagementHeader({ onCreateClick, summary }: RecordingManagementHeaderProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-slate-800">
      <div>
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-primary text-on-primary rounded-xl shadow-xs">
            <VideoIcon className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">Recording Management</h1>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl leading-relaxed">
          Add lecture recordings from Vimeo, organise them by course, batch and module, and control what students can watch.
        </p>

        {summary && (
          <div className="flex items-center gap-2 mt-3 flex-wrap">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
              Total: {summary.total}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/10 dark:bg-primary/20 text-primary dark:text-brand-300 border border-primary/20">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              Visible: {summary.visible}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
              Hidden: {summary.hidden}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900/60">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              Active: {summary.active}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
        <Button variant="primary" onClick={onCreateClick} leftIcon={<PlusIcon className="w-4 h-4" />} className="shadow-xs cursor-pointer">
          Add Recording
        </Button>
      </div>
    </div>
  );
}
