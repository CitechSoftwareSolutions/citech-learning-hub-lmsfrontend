"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Film, Loader2, UploadCloud, X } from "lucide-react";
import { apiRequest } from "@/services/api";

const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv|avi)$/i;
const MAX_RETRIES = 4;

export interface RecordingUploadMeta {
  title: string;
  description?: string;
  batchId: number;
  moduleId: number;
  visibility?: "VISIBLE" | "HIDDEN";
  /** Students can watch until this moment (ISO); empty for no limit */
  deadlineAt?: string;
}

interface Props {
  /** Called when the upload starts; return the details to save, or a message saying what is missing */
  getMeta: () => RecordingUploadMeta | string;
  /** The video is uploaded and processed (or failed): the parent can refresh or leave */
  onDone?: (materialId: number, status: "READY" | "FAILED") => void;
  disabled?: boolean;
}

type Phase = "idle" | "uploading" | "processing" | "ready" | "failed";

interface Envelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

const formatBytes = (n: number) =>
  n >= 1024 ** 3 ? `${(n / 1024 ** 3).toFixed(2)} GB` : n >= 1024 ** 2 ? `${(n / 1024 ** 2).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Drag a video in (or choose it) and it is uploaded in pieces with a progress bar, then
 * converted on the server into encrypted streaming. Any size up to the server limit; a
 * dropped connection retries the piece. Students only see the recording once it is ready.
 */
export function RecordingUploader({ getMeta, onDone, disabled }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [phase, setPhase] = useState<Phase>("idle");
  const [sent, setSent] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const cancelled = useRef(false);
  const uploadIdRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Leaving the page mid-upload stops sending pieces
    return () => {
      cancelled.current = true;
    };
  }, []);

  const pick = (f: File | undefined | null) => {
    setError(null);
    if (!f) return;
    if (!VIDEO_EXT.test(f.name)) return setError("Choose a video file (MP4, MOV, WebM, MKV or AVI).");
    setFile(f);
  };

  const waitForProcessing = useCallback(
    async (materialId: number) => {
      for (;;) {
        if (cancelled.current) return;
        await sleep(3000);
        const res = await apiRequest<Envelope<{ stream_status: string; stream_error: string | null }>>(`/api/recordings/${materialId}`);
        if (res.data.stream_status === "READY") {
          setPhase("ready");
          onDone?.(materialId, "READY");
          return;
        }
        if (res.data.stream_status === "FAILED") {
          setPhase("failed");
          setError(res.data.stream_error || "The video could not be processed.");
          onDone?.(materialId, "FAILED");
          return;
        }
      }
    },
    [onDone]
  );

  const start = async () => {
    if (!file) return;
    const meta = getMeta();
    if (typeof meta === "string") return setError(meta);
    setError(null);
    cancelled.current = false;
    setSent(0);
    setPhase("uploading");
    try {
      const started = await apiRequest<Envelope<{ uploadId: string; materialId: number; chunkSize: number; totalChunks: number }>>(
        "/api/recordings/uploads",
        {
          method: "POST",
          body: JSON.stringify({
            title: meta.title,
            description: meta.description,
            batch_id: meta.batchId,
            module_id: meta.moduleId,
            visibility: meta.visibility,
            deadline_at: meta.deadlineAt,
            file_name: file.name,
            file_size: file.size,
            mime_type: file.type || "video/mp4",
          }),
        }
      );
      const { uploadId, materialId, chunkSize, totalChunks } = started.data;
      uploadIdRef.current = uploadId;

      for (let i = 0; i < totalChunks; i++) {
        if (cancelled.current) return;
        const piece = file.slice(i * chunkSize, Math.min((i + 1) * chunkSize, file.size));
        for (let attempt = 0; ; attempt++) {
          try {
            await apiRequest(`/api/recordings/uploads/${uploadId}/chunks/${i}`, {
              method: "PUT",
              headers: { "Content-Type": "application/octet-stream" },
              body: piece,
            });
            break;
          } catch (err) {
            if (attempt >= MAX_RETRIES || cancelled.current) throw err;
            await sleep(1000 * 2 ** attempt);
          }
        }
        setSent(Math.min((i + 1) * chunkSize, file.size));
      }

      await apiRequest(`/api/recordings/uploads/${uploadId}/complete`, { method: "POST" });
      uploadIdRef.current = null;
      setPhase("processing");
      await waitForProcessing(materialId);
    } catch (err) {
      setPhase("failed");
      setError(err instanceof Error ? err.message : "The upload failed.");
    }
  };

  const cancel = async () => {
    cancelled.current = true;
    const id = uploadIdRef.current;
    uploadIdRef.current = null;
    setPhase("idle");
    setSent(0);
    if (id) await apiRequest(`/api/recordings/uploads/${id}`, { method: "DELETE" }).catch(() => undefined);
  };

  const pct = file && file.size > 0 ? Math.round((sent / file.size) * 100) : 0;
  const busy = phase === "uploading" || phase === "processing";

  return (
    <div className="space-y-3">
      {phase === "idle" || phase === "failed" ? (
        <div
          role="button"
          tabIndex={0}
          aria-label="Choose or drop a video file"
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !disabled) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (!disabled) pick(e.dataTransfer.files?.[0]);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
            dragOver
              ? "border-brand-500 bg-brand-50 dark:bg-brand-950/40"
              : "border-slate-300 bg-slate-50 hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <UploadCloud className="h-8 w-8 text-brand-600" />
          {file ? (
            <>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{file.name}</p>
              <p className="text-xs text-slate-500">{formatBytes(file.size)} · click to choose another</p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">Drag a video here, or click to choose</p>
              <p className="text-xs text-slate-500">MP4, MOV, WebM, MKV or AVI. Long class recordings are fine.</p>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            accept="video/*,.mkv,.avi"
            className="hidden"
            onChange={(e) => {
              pick(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            {phase === "ready" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            ) : phase === "processing" ? (
              <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-600" />
            ) : (
              <Film className="h-5 w-5 shrink-0 text-brand-600" />
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{file?.name}</p>
              <p className="text-xs text-slate-500">
                {phase === "uploading" && `Uploading… ${pct}% (${formatBytes(sent)} of ${formatBytes(file?.size || 0)})`}
                {phase === "processing" && "Uploaded. Securing the video for streaming… this can take a few minutes for long recordings."}
                {phase === "ready" && "Ready. Students can now watch it."}
              </p>
            </div>
            {phase === "uploading" && (
              <button type="button" onClick={cancel} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Cancel upload">
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          {phase === "uploading" && (
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct}%` }} />
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm text-rose-600">{error}</p>}

      {(phase === "idle" || phase === "failed") && (
        <button
          type="button"
          onClick={start}
          disabled={!file || disabled || busy}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {phase === "failed" ? "Try again" : "Upload recording"}
        </button>
      )}
    </div>
  );
}
