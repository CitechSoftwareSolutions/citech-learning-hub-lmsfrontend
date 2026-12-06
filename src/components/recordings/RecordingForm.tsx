'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { AlertCircleIcon, CheckCircleIcon, RefreshCwIcon } from '@/components/ui/Icons';
import { fetchCourseOptions, type RecordingItem, type RecordingPayload } from '@/lib/recordings-api';
import { getBatches } from '@/services/batch.service';
import { getModulesByCourseId } from '@/services/course.service';
import { fetchVimeoDetails, formatDuration, parseVimeoVideoId } from '@/lib/vimeo';
import { useSystemDateFormat } from '@/lib/date-utils';
import { useKeyedLoad } from './useKeyedLoad';
import { VimeoPreview } from './VimeoPreview';
import { RecordingUploader } from './RecordingUploader';
import { ProtectedVideo } from './ProtectedVideo';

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
  /** An uploaded video finished processing (create mode): the page can return to the list */
  onUploaded?: (materialId: number) => void;
}

export function RecordingForm({ mode, recording, isSubmitting, submitError, onSubmit, onCancel, onUploaded }: RecordingFormProps) {
  const isEdit = mode === 'edit';
  const { formatDate } = useSystemDateFormat();

  const [title, setTitle] = useState(recording?.title ?? '');
  const [description, setDescription] = useState(recording?.description ?? '');
  const [courseId, setCourseId] = useState(recording ? String(recording.course_id) : '');
  const [batchId, setBatchId] = useState(recording ? String(recording.batch_id) : '');
  const [moduleId, setModuleId] = useState(recording ? String(recording.module_id) : '');
  const [vimeoLink, setVimeoLink] = useState('');
  // Where the video comes from: an upload (encrypted streaming), a Vimeo link, or another link
  const [source, setSource] = useState<'upload' | 'vimeo' | 'link'>(
    isEdit ? (recording?.video_link_url ? 'link' : recording?.vimeo_video_id ? 'vimeo' : 'upload') : 'upload'
  );
  const [otherLink, setOtherLink] = useState(recording?.video_link_url ?? '');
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

  const vimeoId = parseVimeoVideoId(vimeoLink);
  const vimeoDetails = useKeyedLoad(vimeoId ? `vimeo:${vimeoId}` : null, () => fetchVimeoDetails(vimeoId as string));
  const details = vimeoId ? vimeoDetails.value : null;

  // A thumbnail typed by hand wins; otherwise the one Vimeo publishes for a newly pasted video; otherwise the saved one
  const shownThumbnail = thumbnailTouched ? thumbnailUrl : details?.thumbnailUrl ?? thumbnailUrl;
  // undefined = still being read; null = Vimeo would not say
  const detectedDuration = vimeoId && durationFor?.id === vimeoId ? durationFor.secs : undefined;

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
    if (!isEdit && source === 'upload') return setError('Choose the video and press "Upload recording" in the Video box.');
    if (source === 'link') {
      if (!/^https:\/\/\S+$/i.test(otherLink.trim())) return setError('Paste a full link starting with https://');
      return onSubmit({
        title: title.trim(),
        description: description.trim(),
        batch_id: Number(batchId),
        module_id: Number(moduleId),
        ...(otherLink.trim() !== (recording?.video_link_url ?? '') ? { video_link_url: otherLink.trim() } : {}),
        thumbnail_url: shownThumbnail.trim() || null,
        visibility: visible ? 'VISIBLE' : 'HIDDEN',
        deadline_at: deadline || null,
      });
    }
    if (!isEdit && source === 'vimeo' && !vimeoLink.trim()) return setError("Please paste the recording's Vimeo link.");
    if (vimeoLink.trim() && !vimeoId) {
      return setError('That is not a valid Vimeo link. Paste the video link from Vimeo, e.g. https://vimeo.com/123456789');
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      batch_id: Number(batchId),
      module_id: Number(moduleId),
      // A new video brings its own length; an unchanged video leaves both fields alone
      ...(vimeoId ? { vimeo_video_id: vimeoId, duration_secs: detectedDuration ?? null } : {}),
      thumbnail_url: shownThumbnail.trim() || null,
      visibility: visible ? 'VISIBLE' : 'HIDDEN',
      deadline_at: deadline || null,
    });
  };

  const bannerMessage = error ?? submitError ?? null;
  const currentVideoId = recording?.vimeo_video_id ?? null;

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
                  Use the title from Vimeo: &ldquo;{details.title}&rdquo;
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
          <Card title="Video" description="Upload the class video (encrypted, cannot be downloaded) or add a link.">
            <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs dark:border-slate-700 dark:bg-slate-800">
              {(
                [
                  ['upload', isEdit ? 'Uploaded video' : 'Upload video'],
                  ['vimeo', 'Vimeo link'],
                  ['link', 'YouTube / other link'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSource(key)}
                  className={`flex-1 rounded-md px-3 py-1.5 font-semibold transition-colors ${
                    source === key ? 'bg-white text-primary shadow-sm dark:bg-slate-900' : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {source === 'upload' && !isEdit && (
              <RecordingUploader
                getMeta={() =>
                  !title.trim()
                    ? 'Enter the title first.'
                    : !batchId
                      ? 'Choose the course and batch first.'
                      : !moduleId
                        ? 'Choose the module first.'
                        : {
                            title: title.trim(),
                            description: description.trim() || undefined,
                            batchId: Number(batchId),
                            moduleId: Number(moduleId),
                            visibility: visible ? 'VISIBLE' : 'HIDDEN',
                          }
                }
                onDone={(materialId, status) => {
                  if (status === 'READY') onUploaded?.(materialId);
                }}
              />
            )}
            {source === 'upload' && isEdit && (
              <div className="space-y-2">
                {recording?.stream_status === 'READY' && recording.stream_url ? (
                  <ProtectedVideo streamUrl={recording.stream_url} className="aspect-video rounded-lg" />
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {recording?.stream_status === 'PROCESSING' || recording?.stream_status === 'UPLOADING'
                      ? 'The video is still being secured for streaming.'
                      : recording?.stream_status === 'FAILED'
                        ? `Processing failed: ${recording.stream_error || 'unknown error'}. Delete this recording and upload the video again.`
                        : 'This recording has no uploaded video. Choose Vimeo or another link to add one.'}
                  </p>
                )}
                <p className="text-[11px] text-slate-500">To replace an uploaded video, add a new recording and delete this one.</p>
              </div>
            )}
            {source === 'link' && (
              <Input
                label="Video link"
                type="text"
                inputMode="url"
                autoComplete="off"
                value={otherLink}
                onChange={(e) => setOtherLink(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=…"
                helperText="A YouTube video plays inside the LMS; other links open on their own site. Linked videos are not protected by the LMS."
              />
            )}

            {source === 'vimeo' && (<>
            <div>
              <Input
                label="Vimeo Link"
                required={!isEdit}
                type="text"
                inputMode="url"
                autoComplete="off"
                value={vimeoLink}
                onChange={(e) => setVimeoLink(e.target.value)}
                placeholder="https://vimeo.com/123456789?share=copy"
                error={vimeoLink.trim() && !vimeoId ? 'This is not a Vimeo video link. Paste the link from Vimeo, e.g. https://vimeo.com/123456789' : undefined}
                helperText={
                  vimeoId
                    ? undefined
                    : isEdit
                    ? 'Leave empty to keep the current video. Paste a new link to replace it.'
                    : "Paste the video's Vimeo link. Only its ID is saved, and students watch it inside the LMS player."
                }
              />
              {vimeoId && (
                <p className="mt-1.5 text-xs text-primary dark:text-brand-400 flex items-center gap-1">
                  <CheckCircleIcon className="w-3.5 h-3.5" />
                  <span>
                    Video ID <span className="font-mono font-semibold">{vimeoId}</span> found. Only this ID is saved.
                  </span>
                </p>
              )}
            </div>

            {vimeoId ? (
              <>
                <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                  <VimeoPreview
                    videoId={vimeoId}
                    onDuration={(secs) => setDurationFor({ id: vimeoId, secs })}
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {detectedDuration === undefined ? (
                    'Reading the length from Vimeo...'
                  ) : detectedDuration === null ? (
                    'Vimeo did not report the length, so it will show as unknown.'
                  ) : (
                    <>
                      <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span> {formatDuration(detectedDuration)}
                    </>
                  )}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  If Vimeo says the video is private or cannot be embedded, students will not be able to play it either.
                  Allow embedding for this site in the video&apos;s privacy settings on Vimeo.
                </p>
              </>
            ) : isEdit ? (
              <>
                <div className="w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
                  {currentVideoId ? (
                    <VimeoPreview videoId={currentVideoId} title={recording?.title} />
                  ) : recording?.file_url ? (
                    <video src={recording.file_url} controls className="w-full h-full object-contain" />
                  ) : null}
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Current video:</span>{' '}
                  {currentVideoId ? (
                    <>
                      Vimeo ID <span className="font-mono">{currentVideoId}</span>
                    </>
                  ) : recording?.file_url ? (
                    'Uploaded file (older recording). Paste a Vimeo link to replace it.'
                  ) : (
                    'No video linked. Paste a Vimeo link above.'
                  )}
                  {' · '}
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Length:</span> {formatDuration(recording?.duration_secs)}
                </p>
              </>
            ) : null}
            </>)}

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
                helperText="Optional. Filled in from Vimeo automatically when it is available."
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
        {(isEdit || source !== 'upload') && (
          <Button type="submit" variant="primary" isLoading={isSubmitting} className="cursor-pointer">
            {isEdit ? 'Save Changes' : 'Add Recording'}
          </Button>
        )}
      </div>
    </form>
  );
}
