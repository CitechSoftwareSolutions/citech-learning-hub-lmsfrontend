"use client";

import React, { useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { authStorage } from "@/lib/auth-api";
import { API_ORIGIN } from "@/services/api";

interface Props {
  /** API path of the encrypted playlist, e.g. /api/stream/12/playlist.m3u8 */
  streamUrl: string;
  /** Lines shown as a moving watermark over the video (e.g. the viewer's name and code) */
  watermark?: string[];
  className?: string;
  onTimeUpdate?: (seconds: number, duration: number) => void;
  onEnded?: () => void;
  startAt?: number;
}

/**
 * Plays an encrypted recording. The playlist and the decryption key are requested with the
 * viewer's token in the Authorization header (added only for this API, never for the storage
 * links of the pieces), so a download tool that grabs the links cannot get the key. There is
 * no download button, no right-click menu and no picture-in-picture; a moving watermark shows
 * who is watching.
 */
export function ProtectedVideo({ streamUrl, watermark = [], className = "", onTimeUpdate, onEnded, startAt }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [mark, setMark] = useState({ top: 12, left: 8 });

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const url = `${API_ORIGIN}${streamUrl}`;
    if (!Hls.isSupported()) {
      // Very old browsers only: native HLS cannot send the token, so it cannot get the key
      setError("This browser cannot play protected videos. Please use an up-to-date Chrome, Edge, Firefox or Safari.");
      return;
    }
    const hls = new Hls({
      xhrSetup: (xhr, requestUrl) => {
        if (requestUrl.startsWith(API_ORIGIN)) {
          const token = authStorage.getAccessToken();
          if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        }
      },
    });
    hls.on(Hls.Events.ERROR, (_e, data) => {
      if (!data.fatal) return;
      const status = (data.response as { code?: number } | undefined)?.code;
      if (status === 401) setError("Your session has ended. Please sign in again to keep watching.");
      else if (status === 403) setError("This recording is locked.");
      else if (data.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad();
      else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
      else setError("The video could not be played.");
    });
    hls.loadSource(url);
    hls.attachMedia(video);
    if (startAt && startAt > 0) {
      hls.once(Hls.Events.MANIFEST_PARSED, () => {
        video.currentTime = startAt;
      });
    }
    return () => hls.destroy();
  }, [streamUrl, startAt]);

  // The watermark moves every few seconds so it cannot simply be cropped out
  useEffect(() => {
    if (watermark.length === 0) return;
    const timer = setInterval(() => {
      setMark({ top: 8 + Math.random() * 70, left: 4 + Math.random() * 60 });
    }, 6000);
    return () => clearInterval(timer);
  }, [watermark.length]);

  return (
    <div className={`relative overflow-hidden bg-black ${className}`} onContextMenu={(e) => e.preventDefault()}>
      <video
        ref={videoRef}
        controls
        playsInline
        controlsList="nodownload noremoteplayback"
        disablePictureInPicture
        disableRemotePlayback
        className="h-full w-full"
        onTimeUpdate={(e) => onTimeUpdate?.(e.currentTarget.currentTime, e.currentTarget.duration)}
        onEnded={onEnded}
      />
      {watermark.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute select-none text-[11px] font-semibold leading-tight text-white/35 transition-all duration-1000"
          style={{ top: `${mark.top}%`, left: `${mark.left}%`, textShadow: "0 0 2px rgba(0,0,0,0.6)" }}
        >
          {watermark.filter(Boolean).map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 p-6 text-center text-sm text-white">{error}</div>
      )}
    </div>
  );
}
