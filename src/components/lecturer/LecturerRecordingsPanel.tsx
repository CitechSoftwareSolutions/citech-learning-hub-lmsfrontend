"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Film, Plus, Trash2 } from "lucide-react";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { RecordingUploader, type VideoUpload } from "@/components/recordings/RecordingUploader";
import { SOURCE_LABEL } from "@/components/recordings/RecordingPreview";
import { BAD_LINK_MESSAGE, ZOOM_MEETING_MESSAGE, readVideoLink } from "@/lib/video-links";
import { createRecordingApi, deleteRecordingApi, fetchRecordingsApi, fetchYouTubeDetails, type RecordingItem } from "@/lib/recordings-api";

const input =
  "mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white";

/** A lecturer's class recordings for one batch: list, add (video file, YouTube, Vimeo or Zoom link), remove */
export function LecturerRecordingsPanel({
  batchId,
  modules,
}: {
  batchId: number;
  modules: { moduleId: number; moduleName: string }[];
}) {
  const [items, setItems] = useState<RecordingItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [removing, setRemoving] = useState<RecordingItem | null>(null);

  const load = useCallback(
    () =>
      fetchRecordingsApi({ search: "", courseId: "", batchId: String(batchId), status: "", page: 1, limit: 100 }).then(
        (res) => setItems(res.recordings),
        (err) => setError(err instanceof Error ? err.message : "Could not load recordings.")
      ),
    [batchId]
  );
  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4">
      {error && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" /> Add recording
        </button>
      </div>
      {showForm && (
        <RecordingForm
          batchId={batchId}
          modules={modules}
          onDone={() => {
            setShowForm(false);
            load();
          }}
        />
      )}
      {!items ? (
        <p className="text-sm text-slate-500">Loading recordings…</p>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">
          No recordings for this batch yet. Students watch them in Lectures &amp; Recordings.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
          {items.map((r) => (
            <li key={r.material_id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <Film className="h-5 w-5 shrink-0 text-brand-600" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800 dark:text-slate-100">{r.title}</p>
                <p className="truncate text-xs text-slate-500">
                  {r.module_name} ·{" "}
                  {r.source ? SOURCE_LABEL[r.source] : "No video"}
                  {r.duration_label ? ` · ${r.duration_label}` : ""} ·{" "}
                  {new Date(r.uploaded_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}
                  {r.visibility === "HIDDEN" && " · hidden"}
                  {r.deadline_at
                    ? ` · watchable until ${new Date(r.deadline_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRemoving(r)}
                aria-label="Delete recording"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmationModal
        isOpen={Boolean(removing)}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await deleteRecordingApi(removing.material_id);
            await load();
          } catch (err) {
            setError(err instanceof Error ? err.message : "Could not delete the recording.");
          } finally {
            setRemoving(null);
          }
        }}
        title="Delete this recording?"
        message={`"${removing?.title ?? ""}" will be removed and students will no longer see it.`}
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}

function RecordingForm({
  batchId,
  modules,
  onDone,
}: {
  batchId: number;
  modules: { moduleId: number; moduleName: string }[];
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [moduleId, setModuleId] = useState<number | "">(modules[0]?.moduleId ?? "");
  const [source, setSource] = useState<"upload" | "link">("upload");
  const [link, setLink] = useState("");
  const [upload, setUpload] = useState<VideoUpload | null>(null);
  const found = readVideoLink(link);
  const [availableUntil, setAvailableUntil] = useState("");
  // The end of the chosen day, in the lecturer's time zone
  const deadlineAt = availableUntil ? new Date(`${availableUntil}T23:59:59`).toISOString() : undefined;
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) return setError("Enter a title.");
    if (!moduleId) return setError("Choose a module.");
    if (source === "upload") {
      if (!upload) return setError("Choose the video file.");
      if (!upload.video) return setError("The video is still uploading. Wait until it reaches 100%.");
    } else if (!found) return setError(BAD_LINK_MESSAGE);
    else if (found.kind === "ZOOM_MEETING") return setError(ZOOM_MEETING_MESSAGE);
    setSaving(true);
    try {
      const details = source === "link" && found?.kind === "YOUTUBE" ? await fetchYouTubeDetails(link.trim()) : null;
      if (details && !details.playable) {
        setSaving(false);
        return setError("YouTube will not play this video in the LMS. Set it to Unlisted and allow embedding on YouTube, then try again.");
      }
      await createRecordingApi({
        title: title.trim(),
        description: description.trim() || undefined,
        batch_id: batchId,
        module_id: moduleId,
        ...(source === "upload" ? upload?.video ?? {} : { video_link_url: link.trim(), thumbnail_url: details?.thumbnailUrl ?? null }),
        deadline_at: deadlineAt ?? null,
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the recording.");
      setSaving(false);
    }
  };

  if (modules.length === 0) {
    return (
      <p className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
        This course has no modules yet. Ask the administrator to add one, then add recordings under it.
      </p>
    );
  }

  return (
    <form onSubmit={save} className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900">
      <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
        Title
        <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} required placeholder="e.g. Week 3 class recording" />
      </label>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Module
        <select className={input} value={moduleId} onChange={(e) => setModuleId(Number(e.target.value))}>
          {modules.map((m) => (
            <option key={m.moduleId} value={m.moduleId}>
              {m.moduleName}
            </option>
          ))}
        </select>
      </label>
      <fieldset className="text-sm font-medium text-slate-700 dark:text-slate-200">
        <legend>Video</legend>
        <div className="mt-2 flex gap-4">
          <label className="flex items-center gap-1.5 font-normal">
            <input type="radio" checked={source === "upload"} onChange={() => setSource("upload")} /> Upload a video
          </label>
          <label className="flex items-center gap-1.5 font-normal">
            <input type="radio" checked={source === "link"} disabled={Boolean(upload)} onChange={() => setSource("link")} /> Paste a link
          </label>
        </div>
      </fieldset>
      <label className="text-sm font-medium text-slate-700 dark:text-slate-200">
        Available until (optional)
        <input className={input} type="date" value={availableUntil} onChange={(e) => setAvailableUntil(e.target.value)} />
        <span className="mt-1 block text-xs font-normal text-slate-500">
          {availableUntil ? "Students cannot watch it after this day." : "Empty: students can watch it for as long as they are enrolled."}
        </span>
      </label>
      <p className="self-center rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        Uploaded videos are watch-only: students stream them in the LMS and cannot download them.
      </p>
      <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
        Description (optional)
        <textarea className={input} rows={2} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
      </label>
      {source === "upload" ? (
        <div className="sm:col-span-2">
          <RecordingUploader value={upload} onChange={setUpload} saving={saving} />
        </div>
      ) : (
        <label className="text-sm font-medium text-slate-700 sm:col-span-2 dark:text-slate-200">
          Link (YouTube, Vimeo or a Zoom recording)
          <input className={input} placeholder="https://www.youtube.com/watch?v=…" value={link} onChange={(e) => setLink(e.target.value)} />
          <span className="mt-1 block text-xs font-normal text-slate-500">
            YouTube and Vimeo videos play inside the LMS. Zoom recordings open on Zoom, where the LMS cannot protect them.
          </span>
        </label>
      )}
      {error && (
        <p className="text-sm text-red-600 sm:col-span-2" role="alert">
          {error}
        </p>
      )}
      <div className="flex justify-end sm:col-span-2">
        <button type="submit" disabled={saving} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {saving ? "Saving…" : "Add recording"}
        </button>
      </div>
    </form>
  );
}
