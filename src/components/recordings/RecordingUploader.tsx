"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, Film, UploadCloud, X } from "lucide-react";
import { VIDEO_FILE_TYPES, cancelRecordingUpload, isVideoFile, uploadRecording, type UploadedVideo } from "@/lib/recording-upload";

export interface VideoUpload {
  file: File;
  /** Set once the whole video has arrived */
  video: UploadedVideo | null;
}

interface Props {
  value: VideoUpload | null;
  onChange: (value: VideoUpload | null) => void;
  /** The recording is being saved: the video must be left alone */
  saving?: boolean;
}

const formatBytes = (n: number) => (n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GB` : `${Math.max(1, Math.round(n / 1024 ** 2))} MB`);

/**
 * Drag a video in (or choose it) and it is encrypted and sent straight away, while the rest of the form
 * is filled in. Students see nothing until the recording is saved.
 */
export function RecordingUploader({ value, onChange, saving = false }: Props) {
  const [dragOver, setDragOver] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<AbortController | null>(null);
  const uploading = Boolean(value && !value.video && !error);

  // Leaving the form without saving stops the upload and removes what was sent
  const leaveRef = useRef<{ token?: string; saving: boolean }>({ saving });
  useEffect(() => {
    leaveRef.current = { token: value?.video?.upload_token, saving };
  });
  useEffect(
    () => () => {
      uploadRef.current?.abort();
      const { token, saving: isSaving } = leaveRef.current;
      if (token && !isSaving) void cancelRecordingUpload(token);
    },
    []
  );
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  const clear = () => {
    uploadRef.current?.abort();
    if (value?.video) void cancelRecordingUpload(value.video.upload_token);
    setError(null);
    setProgress(0);
    onChange(null);
  };

  const start = async (file: File) => {
    clear();
    if (!isVideoFile(file)) return setError("Choose a video file (MP4, M4V, MOV, WebM or MKV).");
    const upload = new AbortController();
    uploadRef.current = upload;
    onChange({ file, video: null });
    try {
      const video = await uploadRecording(file, { onProgress: setProgress, signal: upload.signal });
      if (upload.signal.aborted) return void cancelRecordingUpload(video.upload_token);
      onChange({ file, video });
    } catch (err) {
      if (!upload.signal.aborted) setError(err instanceof Error ? err.message : "The upload failed.");
    }
  };

  const pct = Math.floor(progress * 100);

  return (
    <div className="space-y-3">
      {!value ? (
        <button
          type="button"
          aria-label="Choose or drop a video file"
          disabled={saving}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void start(file);
          }}
          className={`flex w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
            dragOver
              ? "border-brand-500 bg-brand-50 dark:bg-brand-950/40"
              : "border-slate-300 bg-slate-50 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900"
          }`}
        >
          <UploadCloud className="h-8 w-8 text-brand-600" />
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">Drag a video here, or click to choose</span>
          <span className="text-xs text-slate-500">MP4, M4V, MOV, WebM or MKV, up to 4 GB. MP4 uploads fastest.</span>
        </button>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            {value.video ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" /> : <Film className="h-5 w-5 shrink-0 text-brand-600" />}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{value.file.name}</p>
              <p className="text-xs text-slate-500">
                {formatBytes(value.file.size)}
                {uploading && ` · Encrypting and uploading… ${pct}%`}
                {value.video && " · Uploaded. Save the recording to finish."}
              </p>
            </div>
            <button
              type="button"
              onClick={clear}
              disabled={saving}
              className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
              aria-label={uploading ? "Cancel upload" : "Remove this video"}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {uploading && (
            <>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="progressbar" aria-label="Upload progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-2 text-xs text-slate-500">Keep this page open. You can fill in the rest of the form meanwhile.</p>
            </>
          )}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={VIDEO_FILE_TYPES}
        aria-label="Video file"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void start(file);
        }}
      />
      {error && (
        <div className="flex items-center gap-3 text-sm text-rose-600" role="alert">
          <span>{error}</span>
          {value && (
            <button type="button" onClick={() => void start(value.file)} className="shrink-0 cursor-pointer font-semibold text-brand-700 hover:underline dark:text-brand-400">
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  );
}
