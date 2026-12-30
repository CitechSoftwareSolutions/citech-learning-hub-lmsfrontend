'use client';

import { useEffect, useRef } from 'react';
import { YouTubePlayer } from '@/lib/youtube-player';

interface YouTubePreviewProps {
  videoId: string;
  /** The video's length in seconds once YouTube reports it, or null when it will not play here */
  onDuration?: (seconds: number | null) => void;
}

/** The video in YouTube's own player, for admins to check a recording */
export function YouTubePreview({ videoId, onDuration }: YouTubePreviewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onDurationRef = useRef(onDuration);
  useEffect(() => {
    onDurationRef.current = onDuration;
  });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    const player = new YouTubePlayer(host, videoId, { controls: true });
    player
      .getDuration()
      .then((secs) => !cancelled && onDurationRef.current?.(secs > 0 ? Math.round(secs) : null))
      .catch(() => !cancelled && onDurationRef.current?.(null));
    return () => {
      cancelled = true;
      void player.destroy();
      host.replaceChildren();
    };
  }, [videoId]);

  return <div ref={hostRef} className="w-full h-full" />;
}
