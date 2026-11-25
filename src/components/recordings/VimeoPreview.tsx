'use client';

import React, { useEffect, useRef } from 'react';
import { vimeoEmbedUrl } from '@/lib/vimeo';

interface VimeoPreviewProps {
  videoId: string;
  title?: string;
  /**
   * When given, the video's length is read from Vimeo once it is ready and reported here in seconds
   * (null when Vimeo would not say, e.g. a private video). The length is never guessed.
   */
  onDuration?: (seconds: number | null) => void;
}

/** The video as Vimeo's own player, with Vimeo's controls, for admins to check a recording */
export function VimeoPreview({ videoId, title = 'Vimeo video preview', onDuration }: VimeoPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const onDurationRef = useRef(onDuration);
  useEffect(() => {
    onDurationRef.current = onDuration;
  });

  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !onDurationRef.current) return;
    let cancelled = false;
    const report = (seconds: number | null) => {
      if (!cancelled) onDurationRef.current?.(seconds);
    };

    import('@vimeo/player')
      .then(({ default: Player }) => {
        if (cancelled) return;
        const player = new Player(iframe);
        player
          .ready()
          .then(() => player.getDuration())
          .then((secs) => report(secs > 0 ? Math.round(secs) : null))
          .catch(() => report(null));
      })
      .catch(() => report(null));

    return () => {
      cancelled = true;
    };
  }, [videoId]);

  return (
    <iframe
      key={videoId}
      ref={iframeRef}
      src={vimeoEmbedUrl(videoId, { controls: true })}
      title={title}
      allow="fullscreen; picture-in-picture"
      referrerPolicy="strict-origin-when-cross-origin"
      className="w-full h-full border-0"
    />
  );
}
