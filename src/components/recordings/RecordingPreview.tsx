'use client';

import type { RecordingItem } from '@/lib/recordings-api';
import { ProtectedVideo } from './ProtectedVideo';
import { VimeoPreview } from './VimeoPreview';
import { YouTubePreview } from './YouTubePreview';

export const SOURCE_LABEL: Record<NonNullable<RecordingItem['source']>, string> = {
  FILE: 'Uploaded video',
  VIMEO: 'Vimeo',
  YOUTUBE: 'YouTube',
  ZOOM: 'Zoom recording',
  LINK: 'Link',
};

/** A saved recording's video, whatever its source */
export function RecordingPreview({ recording }: { recording: RecordingItem }) {
  if (recording.stream_url) return <ProtectedVideo streamUrl={recording.stream_url} className="w-full h-full" />;
  if (recording.vimeo_video_id) return <VimeoPreview videoId={recording.vimeo_video_id} title={recording.title} />;
  if (recording.youtube_video_id) return <YouTubePreview videoId={recording.youtube_video_id} />;
  if (recording.video_link_url) {
    const onZoom = recording.source === 'ZOOM';
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2 px-4 text-center text-xs text-slate-300">
        <span>{onZoom ? 'This recording opens on Zoom.' : 'This recording opens on its own site.'}</span>
        <a href={recording.video_link_url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-white underline">
          {onZoom ? 'Open on Zoom' : 'Open the video'}
        </a>
      </div>
    );
  }
  if (recording.file_url) return <video src={recording.file_url} controls className="w-full h-full object-contain" />;
  return (
    <div className="w-full h-full flex items-center justify-center px-4 text-center text-xs text-slate-400">
      {recording.stream_status ? 'This video was never fully uploaded. Edit the recording to upload it again.' : 'No video linked to this recording'}
    </div>
  );
}
