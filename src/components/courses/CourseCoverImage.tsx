"use client";

import React, { useState } from "react";
import { ImageIcon } from "lucide-react";

interface CourseCoverImageProps {
  /** Image URL; nothing (or a failed load) shows the placeholder */
  src: string | null | undefined;
  alt?: string;
  /** Size and shape of the frame, e.g. "w-full aspect-[16/6] rounded-2xl" */
  className?: string;
  /** Hide the placeholder icon (for very small thumbnails) */
  compact?: boolean;
}

/**
 * A course cover shown whole, never cropped: the image is fitted inside the frame and a
 * blurred copy of it fills the remaining space, so any aspect ratio looks intentional.
 * If the image cannot be loaded, a neutral placeholder is shown instead of a broken icon.
 */
export function CourseCoverImage({ src, alt = "", className = "", compact = false }: CourseCoverImageProps) {
  // Remember which URL failed, so a new URL (e.g. after replacing the cover) is tried again
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 ${className}`}
    >
      {showImage ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- covers redirect to short-lived signed URLs */}
          <img
            src={src as string}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src as string}
            alt={alt}
            loading="lazy"
            className="relative h-full w-full object-contain"
            onError={() => setFailedSrc(src as string)}
          />
        </>
      ) : (
        !compact && (
          <div className="absolute inset-0 flex items-center justify-center">
            <ImageIcon className="h-7 w-7 text-slate-300 dark:text-slate-600" aria-hidden="true" />
          </div>
        )
      )}
    </div>
  );
}
