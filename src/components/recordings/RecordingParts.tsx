import React from 'react';
import type { RecordingItem } from '@/lib/recordings-api';
import { Badge } from '@/components/ui/Badge';
import { VideoIcon } from '@/components/ui/Icons';

export function isDeadlinePassed(recording: RecordingItem): boolean {
  return recording.deadline_at ? new Date(recording.deadline_at) < new Date() : false;
}

/** What students can currently do with a recording */
export function recordingState(recording: RecordingItem): 'archived' | 'expired' | 'visible' | 'hidden' {
  if (recording.status !== 'ACTIVE') return 'archived';
  if (isDeadlinePassed(recording)) return 'expired';
  return recording.visibility === 'VISIBLE' ? 'visible' : 'hidden';
}

export function RecordingStateBadge({ recording }: { recording: RecordingItem }) {
  switch (recordingState(recording)) {
    case 'archived':
      return <Badge variant="neutral" size="sm">Archived</Badge>;
    case 'expired':
      return <Badge variant="warning" size="sm">Expired (Hidden)</Badge>;
    case 'visible':
      return <Badge variant="success" size="sm" dot>Visible</Badge>;
    default:
      return <Badge variant="neutral" size="sm">Hidden</Badge>;
  }
}

/** The recording's thumbnail, or a plain placeholder when it has none (nothing is invented) */
export function RecordingThumb({ recording, className = 'w-16 h-10' }: { recording: RecordingItem; className?: string }) {
  return (
    <div className={`${className} shrink-0 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 flex items-center justify-center text-slate-400 dark:text-slate-500`}>
      {recording.thumbnail_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={recording.thumbnail_url} alt="" className="w-full h-full object-cover" />
      ) : (
        <VideoIcon className="w-4 h-4" />
      )}
    </div>
  );
}
