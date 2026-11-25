import React, { useEffect, useMemo, useRef, useState } from "react";
import { ImagePlus, Trash2, Upload } from "lucide-react";
import { CourseCoverImage } from "./CourseCoverImage";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_MB = 5;

interface CourseCoverPickerProps {
  /** Newly chosen file, not yet uploaded */
  file: File | null;
  onFileChange: (file: File | null) => void;
  /** URL of the cover already saved on the course, if any */
  existingUrl?: string | null;
  /** Whether the saved cover is marked for removal */
  removeExisting?: boolean;
  onRemoveExistingChange?: (remove: boolean) => void;
}

export function CourseCoverPicker({
  file,
  onFileChange,
  existingUrl = null,
  removeExisting = false,
  onRemoveExistingChange,
}: CourseCoverPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const previewUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  /** Shared by the file dialog and drag-and-drop */
  function acceptFile(chosen: File | null | undefined) {
    if (!chosen) return;
    if (!ACCEPTED_TYPES.includes(chosen.type)) {
      setError("Please choose a JPEG, PNG or WebP image.");
      return;
    }
    if (chosen.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`The image must be ${MAX_SIZE_MB}MB or smaller.`);
      return;
    }
    setError(null);
    onFileChange(chosen);
    onRemoveExistingChange?.(false);
  }

  function handleSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0] ?? null;
    e.target.value = "";
    acceptFile(chosen);
  }

  function handleDragOver(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (!isDragging) setIsDragging(true);
  }

  function handleDragLeave(e: React.DragEvent<HTMLDivElement>) {
    // Ignore moves between child elements of the drop zone
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setIsDragging(false);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 1) {
      setError("Please drop a single image.");
      return;
    }
    acceptFile(e.dataTransfer.files[0]);
  }

  function handleRemove() {
    setError(null);
    if (file) {
      onFileChange(null);
    } else if (existingUrl) {
      onRemoveExistingChange?.(true);
    }
  }

  const shownUrl = previewUrl ?? (existingUrl && !removeExisting ? existingUrl : null);

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
        Cover Page <span className="text-slate-400 dark:text-slate-500 font-normal">(Optional)</span>
      </span>

      <div
        onDragOver={handleDragOver}
        onDragEnter={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`flex flex-col sm:flex-row gap-3 p-3 border rounded-xl transition-colors ${
          isDragging
            ? "border-brand-500 border-dashed bg-brand-50/70 dark:bg-brand-950/30 ring-2 ring-brand-500/20"
            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200/90 dark:border-slate-700"
        }`}
      >
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={shownUrl ? "Replace cover image" : "Choose a cover image"}
          className="relative w-full sm:w-48 aspect-video rounded-lg overflow-hidden border border-dashed border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 shrink-0 cursor-pointer group"
        >
          {shownUrl ? (
            <CourseCoverImage src={shownUrl} alt="Course cover preview" className="absolute inset-0" />
          ) : (
            <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-slate-400 dark:text-slate-500">
              <ImagePlus className="w-7 h-7" aria-hidden="true" />
              <span className="text-[10px] font-semibold">Drop image here</span>
            </span>
          )}
          {isDragging && (
            <span className="absolute inset-0 flex items-center justify-center bg-brand-600/80 text-xs font-bold text-white">
              Drop to upload
            </span>
          )}
        </button>

        <div className="flex flex-col justify-center gap-2 min-w-0">
          <span className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
            <strong className="font-semibold text-slate-700 dark:text-slate-300">Drag and drop an image here</strong>, or
            choose one. It is shown whole (never cropped) on course cards for admins and students, on the public page
            for free courses and on the MedInstitute website. JPEG, PNG or WebP, up to {MAX_SIZE_MB}MB. A wide 16:9 image
            fills the frame best.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-brand-500 hover:text-brand-700 dark:hover:text-brand-300 transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              {shownUrl ? "Replace Image" : "Upload Image"}
            </button>
            {shownUrl && (
              <button
                type="button"
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            )}
            {removeExisting && !file && (
              <button
                type="button"
                onClick={() => onRemoveExistingChange?.(false)}
                className="text-[11px] font-medium text-brand-700 dark:text-brand-400 underline"
              >
                Undo remove
              </button>
            )}
          </div>
          {file && <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Selected: {file.name}</span>}
          {error && <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">{error}</span>}
        </div>
      </div>

      <input ref={inputRef} type="file" accept={ACCEPTED_TYPES.join(",")} className="hidden" onChange={handleSelect} />
    </div>
  );
}
