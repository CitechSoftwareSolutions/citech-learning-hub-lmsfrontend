'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, CheckCircleIcon, RefreshCwIcon } from '@/components/ui/Icons';
import { fetchCourseOptions, fetchYouTubeDetails, type RecordingItem, type RecordingPayload } from '@/lib/recordings-api';
import { getBatches } from '@/services/batch.service';
import { getModulesByCourseId } from '@/services/course.service';
import { fetchVimeoDetails, formatDuration } from '@/lib/vimeo';
import { BAD_LINK_MESSAGE, ZOOM_MEETING_MESSAGE, readVideoLink } from '@/lib/video-links';
import { useSystemDateFormat } from '@/lib/date-utils';
import { useKeyedLoad } from './useKeyedLoad';
import { VimeoPreview } from './VimeoPreview';
import { YouTubePreview } from './YouTubePreview';
import { RecordingUploader, type VideoUpload } from './RecordingUploader';
import { RecordingPreview, SOURCE_LABEL } from './RecordingPreview';

const TEXTAREA_CLASSES =
  'w-full text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg px-3 py-2 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-y placeholder:text-slate-400 dark:placeholder:text-slate-500';

function Card({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200/90 dark:border-slate-800 shadow-2xs p-5">
      <h2 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h2>
      {description && <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export interface RecordingFormProps {
  mode: 'create' | 'edit';
  /** The recording being edited (edit mode) */
  recording?: RecordingItem;
  isSubmitting: boolean;
  /** An error from saving, shown at the top of the form */
  submitError?: string | null;
  onSubmit: (payload: RecordingPayload) => void;
  onCancel: () => void;
}

export function RecordingForm({ mode, recording, isSubmitting, submitError, onSubmit, onCancel }: RecordingFormProps) {
  const isEdit = mode === 'edit';
  const { formatDate } = useSystemDateFormat();

  const [title, setTitle] = useState(recording?.title ?? '');
  const [description, setDescription] = useState(recording?.description ?? '');
  const [courseId, setCourseId] = useState(recording ? String(recording.course_id) : '');
  const [batchId, setBatchId] = useState(recording ? String(recording.batch_id) : '');
  const [moduleId, setModuleId] = useState(recording ? String(recording.module_id) : '');
  const [videoFrom, setVideoFrom] = useState<'file' | 'link'>(recording && recording.source !== 'FILE' ? 'link' : 'file');
  const [videoLink, setVideoLink] = useState('');
  const [upload, setUpload] = useState<VideoUpload | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState(recording?.thumbnail_url ?? '');
  const [thumbnailTouched, setThumbnailTouched] = useState(false);
  const [durationFor, setDurationFor] = useState<{ id: string; secs: number | null } | null>(null);
  const [visible, setVisible] = useState(recording ? recording.visibility === 'VISIBLE' : true);
  const [deadline, setDeadline] = useState(recording?.deadline_at ? recording.deadline_at.split('T')[0] : '');
  const [error, setError] = useState<string | null>(null);

  // Everything the dropdowns offer comes from the database; batches and modules follow the chosen course
  const courses = useKeyedLoad('courses', fetchCourseOptions);
  const batches = useKeyedLoad(courseId ? `batches:${courseId}` : null, () => getBatches({ courseId }));
  const modules = useKeyedLoad(courseId ? `modules:${courseId}` : null, () => getModulesByCourseId(Number(courseId)));

  const link = videoFrom === 'link' ? readVideoLink(videoLink) : null;
  const vimeoId = link?.kind === 'VIMEO' ? link.id : null;
  const youtubeId = link?.kind === 'YOUTUBE' ? link.id : null;
  /** The video a Vimeo or YouTube link names; these play inside the LMS */
  const embedId = vimeoId ?? youtubeId;
  const site = youtubeId ? 'YouTube' : 'Vimeo';
  const linkError = !videoLink.trim() ? undefined : !link ? BAD_LINK_MESSAGE : link.kind === 'ZOOM_MEETING' ? ZOOM_MEETING_MESSAGE : undefined;
  const videoDetails = useKeyedLoad(embedId ? `${site}:${embedId}` : null, async () =>
    youtubeId ? fetchYouTubeDetails(`https://youtu.be/${youtubeId}`) : { ...(await fetchVimeoDetails(vimeoId as string)), playable: true }
  );
  const details = embedId ? videoDetails.value : null;

  // A thumbnail typed by hand wins; otherwise the one the site publishes for a newly pasted video; otherwise the saved one
  const shownThumbnail = thumbnailTouched ? thumbnailUrl : details?.thumbnailUrl ?? thumbnailUrl;
  // undefined = still being read; null = the site would not say
  const detectedDuration = embedId && durationFor?.id === embedId ? durationFor.secs : undefined;

  const batchOptions = batches.value ?? [];
  const moduleOptions = modules.value ?? [];

  const handleCourseChange = (value: string) => {
    setCourseId(value);
    setBatchId('');
    setModuleId('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) return setError('Please enter a recording title.');
    if (!courseId) return setError('Please select a course.');
    if (!batchId || !batchOptions.some((b) => String(b.batchId) === batchId)) return setError('Please select a batch.');
    if (!moduleId || !moduleOptions.some((m) => String(m.moduleId) === moduleId)) return setError('Please select a module.');
    if (videoFrom === 'file' && upload && !upload.video) return setError('The video is still uploading. Wait until it reaches 100%.');
    if (videoFrom === 'link' && linkError) return setError(linkError);
    const hasNewVideo = videoFrom === 'file' ? Boolean(upload?.video) : Boolean(link);
    if (!isEdit && !hasNewVideo) return setError(videoFrom === 'file' ? 'Please choose the video file.' : 'Please paste the video link.');

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      batch_id: Number(batchId),
      module_id: Number(moduleId),
      // A new video brings its own length; an unchanged video leaves both alone
      ...(videoFrom === 'file' ? upload?.video ?? {} : link ? { video_link_url: videoLink.trim(), duration_secs: detectedDuration ?? null } : {}),
      thumbnail_url: shownThumbnail.trim() || null,
      visibility: visible ? 'VISIBLE' : 'HIDDEN',
      deadline_at: deadline || null,
    });
  };

  const bannerMessage = error ?? submitError ?? null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {bannerMessage && (
        <div className="bg-rose-50 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300" role="alert">
          <AlertCircleIcon className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{bannerMessage}</span>
        </div>
      )}

      {courses.error && (
        <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-300">
          <AlertCircleIcon className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold block">Could not load the courses</span>
            <span>{courses.error}</span>
          </div>
          <Button variant="outline" size="sm" onClick={courses.reload} leftIcon={<RefreshCwIcon className="w-3.5 h-3.5" />} className="cursor-pointer">
            Retry
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: what the recording is and where it belongs */}
        <div className="lg:col-span-7 space-y-6">
          <Card title="Recording details" description="Students find the recording under this course, batch and module.">
            <div>
              <Input
                label="Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Week 3: Descriptive Statistics"
              />
              {details?.title && !title.trim() && (
                <button
                  type="button"
                  onClick={() => setTitle(details.title as string)}
                  className="mt-1.5 text-xs font-medium text-primary dark:text-brand-400 hover:underline cursor-pointer text-left"
                >
                  Use the title from {site}: &ldquo;{details.title}&rdquo;
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Course"
                required
                value={courseId}
                onChange={(e) => handleCourseChange(e.target.value)}
                disabled={courses.loading}
                placeholder={courses.loading ? 'Loading courses...' : 'Select a course'}
                options={(courses.value ?? []).map((c) => ({ value: String(c.courseId), label: c.courseName }))}
                helperText={!courses.loading && !courses.error && (courses.value ?? []).length === 0 ? 'No courses yet. Create a course first.' : undefined}
              />
              <Select
                label="Batch"
                required
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                disabled={!courseId || batches.loading}
                placeholder={!courseId ? 'Select a course first' : batches.loading ? 'Loading batches...' : 'Select a batch'}
                options={batchOptions.map((b) => ({ value: String(b.batchId), label: b.batchName }))}
                error={batches.error ?? undefined}
                helperText={courseId && !batches.loading && !batches.error && batchOptions.length === 0 ? 'This course has no batches yet.' : undefined}
              />
            </div>

            <Select
              label="Module"
              required
              value={moduleId}
              onChange={(e) => setModuleId(e.target.value)}
              disabled={!courseId || modules.loading}
              placeholder={!courseId ? 'Select a course first' : modules.loading ? 'Loading modules...' : 'Select a module'}
              options={moduleOptions.map((m) => ({ value: String(m.moduleId), label: m.moduleName }))}
              error={modules.error ?? undefined}
              helperText={courseId && !modules.loading && !modules.error && moduleOptions.length === 0 ? 'This course has no modules yet.' : undefined}
            />

            <div className="flex flex-col gap-1.5">
              <label htmlFor="recording-description" className="text-xs font-semibold text-slate-700 dark:text-slate-300 tracking-tight">
                Description
              </label>
              <textarea
                id="recording-description"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A brief overview of the topics covered in this recording..."
                className={TEXTAREA_CLASSES}
              />
            </div>
          </Card>
        </div>

        {/* Right: the video, and who can see it */}
        <div className="lg:col-span-5 space-y-6">
          <Card title="Video" description="Upload the video file, or paste a link from YouTube, Vimeo or Zoom.">
            <div className="flex gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs dark:border-slate-700 dark:bg-slate-800">
              {(
                [
                  ['file', 'Upload a video file'],
                  ['link', 'Paste a link'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={videoFrom === key}
                  // Switching away would throw the upload out; remove it first
                  disabled={isSubmitting || (key === 'link' && Boolean(upload))}
                  onClick={() => setVideoFrom(key)}
                  className={`flex-1 cursor-pointer rounded-md px-3 py-1.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    videoFrom === key ? 'bg-white text-primary shadow-sm dark:bg-slate-900' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {videoFrom === 'file' ? (
              <>
                <RecordingUploader value={upload} onChange={setUpload} saving={isSubmitting} />
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  The video is encrypted before it leaves this computer. Students can watch it in the LMS, but download tools cannot save it.
                </p>
              </>
            ) : (
              <>
                <Input
                  label="Video link"
                  required={!isEdit}
                  type="text"
                  inputMode="url"
                  autoComplete="off"
                  value={videoLink}
                  onChange={(e) => setVideoLink(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=…"
                  error={linkError}
                  helperText={
                    link
                      ? undefined
                      : isEdit
                        ? 'Leave empty to keep the current video. Paste a new link to replace it.'
                        : 'YouTube and Vimeo videos play inside the LMS. Zoom recordings open on Zoom.'
                  }
                />
                {embedId && (
                  <>
                    <p className="text-xs text-primary dark:text-brand-400 flex items-center gap-1">
                      <CheckCircleIcon className="w-3.5 h-3.5" />
                      <span>{site} video found. Students watch it inside the LMS.</span>
                    </p>
                    <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                      {youtubeId ? (
                        <YouTubePreview videoId={youtubeId} onDuration={(secs) => setDurationFor({ id: youtubeId, secs })} />
                      ) : (
                        <VimeoPreview videoId={embedId} onDuration={(secs) => setDurationFor({ id: embedId, secs })} />
                      )}
                    </div>
                    {details && !details.playable && (
                      <p className="text-xs text-amber-700 dark:text-amber-400" role="alert">
                        YouTube will not play this video in the LMS. It may be private, removed, or have embedding turned off. Set it to
                        Unlisted and allow embedding on YouTube.
                      </p>
                    )}
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      {detectedDuration === undefined ? (
                        `Reading the length from ${site}...`
                      ) : detectedDuration === null ? (
                        `${site} did not report the length, so it will show as unknown.`
                      ) : (
                        <>
                          <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span> {formatDuration(detectedDuration)}
                        </>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      If the preview above does not play, students will not be able to play it either.
                      {youtubeId && ' An Unlisted video can be opened on YouTube by anyone who gets its link.'}
                    </p>
                  </>
                )}
                {(link?.kind === 'ZOOM' || link?.kind === 'LINK') && (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    {link.kind === 'ZOOM'
                      ? 'Zoom recording found. It opens on Zoom, so the LMS cannot protect it or track how much was watched. To protect it, download it from Zoom and upload the file here.'
                      : 'This link opens on its own site, so the LMS cannot protect it or track how much was watched.'}
                  </p>
                )}
              </>
            )}

            {isEdit && recording && !upload && !link && (
              <div className="space-y-2">
                <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                  <RecordingPreview recording={recording} />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Current video:</span>{' '}
                  {recording.source ? SOURCE_LABEL[recording.source] : 'None'} · {formatDuration(recording.duration_secs)}
                </p>
              </div>
            )}

            <div>
              <Input
                label="Thumbnail URL"
                type="text"
                inputMode="url"
                autoComplete="off"
                value={shownThumbnail}
                onChange={(e) => {
                  setThumbnailUrl(e.target.value);
                  setThumbnailTouched(true);
                }}
                placeholder="https://..."
                helperText="Optional. Filled in from YouTube or Vimeo automatically when it is available."
              />
              {shownThumbnail.trim() && (
                <div className="mt-2 w-40 aspect-video rounded-md overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shownThumbnail} alt="Thumbnail preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>
          </Card>

          <Card title="Access">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">Visible to students</div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Students of this batch can watch it while this is on.</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer shrink-0">
                <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="sr-only peer" aria-label="Visible to students" />
                <div className="w-9 h-5 bg-slate-300 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            <Input
              label="Access Deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              helperText="Students can watch until the end of this day. Leave empty for no deadline."
            />
          </Card>

          {isEdit && recording && (
            <Card title="Version info">
              <dl className="text-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Version</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">v{recording.version}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Uploaded by</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{recording.uploaded_by_name}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500 dark:text-slate-400">Uploaded at</dt>
                  <dd className="font-semibold text-slate-900 dark:text-white">{formatDate(recording.uploaded_at)}</dd>
                </div>
              </dl>
            </Card>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={isSubmitting} className="cursor-pointer">
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isSubmitting} className="cursor-pointer">
          {isEdit ? 'Save Changes' : 'Add Recording'}
        </Button>
      </div>
    </form>
  );
}
