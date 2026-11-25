"use client";

import React, { useEffect, useState } from "react";
import { fetchSlipFileBlob } from "../../services/paymentSlip.service";

interface SlipViewerProps {
  slipId: number;
  mimeType: string;
  fileName: string;
  /** Height of the preview area */
  className?: string;
}

interface LoadedSlip {
  slipId: number;
  url: string | null;
  error: string | null;
}

/**
 * Shows a private bank slip (image or PDF). The file is fetched with the login
 * token into a temporary in-browser URL, which is released again on close.
 */
export function SlipViewer({ slipId, mimeType, fileName, className = "h-[60vh]" }: SlipViewerProps) {
  const [loaded, setLoaded] = useState<LoadedSlip | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    fetchSlipFileBlob(slipId).then(
      (blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setLoaded({ slipId, url: objectUrl, error: null });
      },
      (err: unknown) => {
        if (cancelled) return;
        setLoaded({
          slipId,
          url: null,
          error: err instanceof Error ? err.message : "Could not load the slip file.",
        });
      }
    );

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [slipId]);

  const isCurrent = loaded !== null && loaded.slipId === slipId;

  if (!isCurrent) {
    return (
      <div
        className={`${className} rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse flex items-center justify-center text-xs text-slate-500 dark:text-slate-400`}
        aria-busy="true"
      >
        Loading slip...
      </div>
    );
  }

  if (loaded.error || !loaded.url) {
    return (
      <div
        role="alert"
        className={`${className} rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center text-center px-6 text-xs text-rose-700 dark:text-rose-300`}
      >
        {loaded.error || "Could not load the slip file."}
      </div>
    );
  }

  const isPdf = mimeType === "application/pdf";

  return (
    <div className="space-y-2">
      <div className={`${className} rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 overflow-auto`}>
        {isPdf ? (
          <iframe src={loaded.url} title={`Bank slip ${fileName}`} className="w-full h-full min-h-[24rem]" />
        ) : (
          // A temporary in-browser URL of a private file: next/image cannot optimise or fetch it
          // eslint-disable-next-line @next/next/no-img-element
          <img src={loaded.url} alt={`Bank slip ${fileName}`} className="block max-w-full mx-auto" />
        )}
      </div>
      <div className="flex items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="truncate" title={fileName}>
          {fileName}
        </span>
        <span className="flex items-center gap-3 shrink-0">
          <a href={loaded.url} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 hover:underline">
            Open in new tab
          </a>
          <a href={loaded.url} download={fileName} className="font-semibold text-brand-700 dark:text-brand-400 hover:text-brand-800 dark:hover:text-brand-300 hover:underline">
            Download
          </a>
        </span>
      </div>
    </div>
  );
}
