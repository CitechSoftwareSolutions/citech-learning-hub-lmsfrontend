"use client";

import React, { useEffect, useRef, useState } from "react";
import { AlertCircle, FileText, ImagePlus, Info, X } from "lucide-react";
import {
  SLIP_ACCEPT,
  SLIP_NOTE_MAX_LENGTH,
  uploadPaymentSlip,
  validateSlipFile,
} from "../../lib/student-payments-api";
import { Button } from "../ui/Button";
import { PayTarget } from "./payTarget";

interface SlipUploadFormProps {
  studentId: number;
  target: PayTarget;
  /** The amount, already formatted, e.g. "Rs. 25,000.00" */
  amountLabel: string;
  onSubmitted: (message: string) => void;
  onCancel: () => void;
  /** Lets the dialog refuse to close while an upload is in flight */
  onBusyChange: (busy: boolean) => void;
}

interface PickedFile {
  file: File;
  /** Temporary in-browser URL for image previews; null for PDFs */
  previewUrl: string | null;
}

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;

export function SlipUploadForm({
  studentId,
  target,
  amountLabel,
  onSubmitted,
  onCancel,
  onBusyChange,
}: SlipUploadFormProps) {
  const [picked, setPicked] = useState<PickedFile | null>(null);
  const [note, setNote] = useState("");
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Release the preview URL when the form goes away
  useEffect(
    () => () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    },
    []
  );

  const releasePreview = () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = null;
  };

  const choose = (file: File | null | undefined) => {
    if (!file) return;
    const problem = validateSlipFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    releasePreview();
    const previewUrl = file.type.startsWith("image/") ? URL.createObjectURL(file) : null;
    previewUrlRef.current = previewUrl;
    setPicked({ file, previewUrl });
    setError(null);
  };

  const clear = () => {
    releasePreview();
    setPicked(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const submit = async () => {
    if (!picked) {
      setError("Please choose your bank slip first.");
      return;
    }
    setBusy(true);
    onBusyChange(true);
    setError(null);
    try {
      await uploadPaymentSlip(studentId, {
        ...(target.kind === "installment"
          ? { installmentId: target.installment.installmentId }
          : { enrollmentId: target.course.enrollmentId }),
        file: picked.file,
        note,
      });
      onSubmitted("Your slip was uploaded. It will be marked as paid once an administrator approves it.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "We couldn't upload your slip. Please try again.");
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 p-3.5 text-xs text-sky-900 dark:text-sky-200">
        <Info className="w-4 h-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
        <p className="leading-relaxed">
          Transfer <strong>{amountLabel}</strong> to the institute&apos;s bank account, then upload a clear photo or PDF
          of your bank slip. Your payment will show as <strong>awaiting approval</strong> until an administrator
          confirms it.
        </p>
      </div>

      {picked ? (
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-800/80 p-3 transition-colors">
          {picked.previewUrl ? (
            // A temporary in-browser preview of the chosen file; next/image cannot load it
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picked.previewUrl} alt="Preview of your bank slip" className="w-16 h-16 rounded-lg object-cover border border-slate-200 dark:border-slate-700" />
          ) : (
            <div className="w-16 h-16 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 grid place-items-center border border-slate-200 dark:border-slate-700">
              <FileText className="w-6 h-6" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate" title={picked.file.name}>
              {picked.file.name}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{formatSize(picked.file.size)}</p>
          </div>
          <button
            type="button"
            onClick={clear}
            disabled={busy}
            aria-label="Remove the chosen file"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            choose(e.dataTransfer.files[0]);
          }}
          className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center cursor-pointer transition-colors focus-within:ring-2 focus-within:ring-brand-500/40 ${
            dragging
              ? "border-brand-500 bg-brand-50 dark:bg-brand-950/30"
              : "border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 bg-slate-50/60 dark:bg-slate-800/40"
          }`}
        >
          <ImagePlus className="w-7 h-7 text-slate-400 dark:text-slate-500" aria-hidden="true" />
          <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Choose your bank slip</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">or drag it here · JPG, PNG, WEBP or PDF · up to 8 MB</span>
          <input
            ref={inputRef}
            type="file"
            accept={SLIP_ACCEPT}
            className="sr-only"
            onChange={(e) => choose(e.target.files?.[0])}
          />
        </label>
      )}

      <div className="space-y-1.5">
        <label htmlFor="slip-note" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Note for the administrator <span className="font-normal text-slate-400 dark:text-slate-500">(optional)</span>
        </label>
        <textarea
          id="slip-note"
          value={note}
          maxLength={SLIP_NOTE_MAX_LENGTH}
          rows={2}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Paid at Commercial Bank on 20 Sep, reference 88213"
          className="w-full text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 disabled:bg-slate-50 dark:disabled:bg-slate-800 transition-colors"
        />
        <div className="text-[11px] text-slate-400 dark:text-slate-500 text-right tabular-nums">
          {note.length}/{SLIP_NOTE_MAX_LENGTH}
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 dark:border-rose-900 bg-red-50 dark:bg-rose-950/40 p-3.5 text-xs text-red-800 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-rose-400" aria-hidden="true" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-1">
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant="primary" onClick={submit} isLoading={busy} disabled={!picked}>
          Upload slip
        </Button>
      </div>
    </div>
  );
}
