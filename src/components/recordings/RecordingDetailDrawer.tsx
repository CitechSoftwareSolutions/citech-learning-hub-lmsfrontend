import React from 'react';
import type { RecordingItem } from '@/lib/recordings-api';
import { formatDuration } from '@/lib/vimeo';
import { useSystemDateFormat } from '@/lib/date-utils';
import { Drawer } from '@/components/ui/Drawer';
import { Button } from '@/components/ui/Button';
import { EditIcon, EyeIcon, EyeOffIcon, Trash2Icon, VideoIcon } from '@/components/ui/Icons';
import { RecordingStateBadge, recordingState } from './RecordingParts';
import { VimeoPreview } from './VimeoPreview';
import { ProtectedVideo } from './ProtectedVideo';

interface RecordingDetailDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  recording: RecordingItem | null;
  onEditClick: (recording: RecordingItem) => void;
  onDeleteClick: (recording: RecordingItem) => void;
  onToggleVisibility: (recording: RecordingItem) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider">{label}</dt>
      <dd className="text-xs text-slate-800 dark:text-slate-200 font-medium mt-0.5 break-words">{children}</dd>
    </div>
  );
}

export function RecordingDetailDrawer({
  isOpen,
  onClose,
  recording,
  onEditClick,
  onDeleteClick,
  onToggleVisibility,
}: RecordingDetailDrawerProps) {
  const { formatDate } = useSystemDateFormat();
  if (!recording) return null;

  const canToggle = ['visible', 'hidden'].includes(recordingState(recording));
  const isVisible = recording.visibility === 'VISIBLE';

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={recording.title}
      subtitle={`${recording.course_name} · ${recording.batch_name}`}
      width="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button
            variant="danger"
            size="sm"
            onClick={() => onDeleteClick(recording)}
            leftIcon={<Trash2Icon className="w-4 h-4" />}
            className="cursor-pointer"
          >
            Delete
          </Button>
          <div className="flex items-center gap-2">
            {canToggle && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onToggleVisibility(recording)}
                leftIcon={isVisible ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
                className="cursor-pointer"
              >
                {isVisible ? 'Hide from Students' : 'Make Visible'}
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              onClick={() => onEditClick(recording)}
              leftIcon={<EditIcon className="w-4 h-4" />}
              className="cursor-pointer"
            >
              Edit
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
          {recording.stream_status === 'READY' && recording.stream_url ? (
            <ProtectedVideo streamUrl={recording.stream_url} className="w-full h-full" />
          ) : recording.stream_status ? (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-4 text-center text-slate-300">
              <VideoIcon className="w-8 h-8" />
              <span className="text-xs">
                {recording.stream_status === 'FAILED'
                  ? `Processing failed: ${recording.stream_error || 'unknown error'}`
                  : 'The video is being secured for streaming…'}
              </span>
            </div>
          ) : recording.youtube_video_id ? (
            <iframe
              className="w-full h-full border-0"
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(recording.youtube_video_id)}?rel=0`}
              title={recording.title}
              allow="encrypted-media; fullscreen"
              allowFullScreen
            />
          ) : recording.video_link_url ? (
            <div className="w-full h-full flex items-center justify-center p-4">
              <a href={recording.video_link_url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-white underline">
                Open the linked video
              </a>
            </div>
          ) : recording.vimeo_video_id ? (
            <VimeoPreview videoId={recording.vimeo_video_id} title={recording.title} />
          ) : recording.file_url ? (
            <video src={recording.file_url} controls className="w-full h-full object-contain" />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-400">
              <VideoIcon className="w-8 h-8" />
              <span className="text-xs">No video linked to this recording</span>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
          <Field label="Course">{recording.course_name}</Field>
          <Field label="Batch">{recording.batch_name}</Field>
          <Field label="Module">{recording.module_name}</Field>
          <Field label="Duration">{formatDuration(recording.duration_secs)}</Field>
          <Field label="Visibility">
            <RecordingStateBadge recording={recording} />
          </Field>
          <Field label="Version">v{recording.version}</Field>
          <Field label="Uploaded">{formatDate(recording.uploaded_at)}</Field>
          <Field label="Uploaded by">{recording.uploaded_by_name}</Field>
          <Field label="Access deadline">{recording.deadline_at ? formatDate(recording.deadline_at) : 'No deadline'}</Field>
          <Field label="Source">
            {recording.stream_status ? (
              'Uploaded video (encrypted streaming)'
            ) : recording.video_link_url ? (
              <span className="break-all">{recording.video_link_url}</span>
            ) : recording.vimeo_video_id ? (
              <span className="font-mono">Vimeo {recording.vimeo_video_id}</span>
            ) : recording.file_url ? (
              'Uploaded file (older recording)'
            ) : (
              '—'
            )}
          </Field>
        </dl>

        {recording.description && (
          <div>
            <div className="text-[11px] font-bold text-slate-400 dark:text-slate-400 uppercase tracking-wider mb-1">Description</div>
            <p className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-800 rounded-lg p-3 leading-relaxed whitespace-pre-line">
              {recording.description}
            </p>
          </div>
        )}
      </div>
    </Drawer>
  );
}
