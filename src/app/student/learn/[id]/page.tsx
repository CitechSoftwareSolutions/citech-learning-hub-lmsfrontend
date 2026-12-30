'use client';

import React, { useEffect, useState, useRef, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  fetchStudentRecordingByIdApi,
  saveStudentRecordingProgressApi,
  SinglePlayerResponse,
} from '@/lib/student-recordings-api';
import { useAuth } from '@/context/AuthContext';
import SearchBar from '@/components/common/SearchBar';
import {
  Video,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Clock,
  ShieldCheck,
  BookOpen,
  Layers,
  ChevronLeft,
  ChevronRight,
  FileText,
  Sparkles,
} from 'lucide-react';
import type Player from '@vimeo/player';
import { vimeoEmbedUrl } from '@/lib/vimeo';
import { YouTubePlayer, type TimeEvent } from '@/lib/youtube-player';
import Hls from 'hls.js';
import { authStorage } from '@/lib/auth-api';
import { API_ORIGIN } from '@/services/api';

const WATERMARK_ZONES = [
  { top: [8, 18], left: [6, 20] },    // Top-Left
  { top: [8, 18], left: [35, 50] },   // Top-Center
  { top: [8, 18], left: [56, 68] },   // Top-Right
  { top: [35, 48], left: [6, 18] },   // Mid-Left
  { top: [35, 48], left: [28, 46] },  // Center
  { top: [35, 48], left: [54, 68] },  // Mid-Right
  { top: [65, 75], left: [6, 20] },   // Bottom-Left
  { top: [65, 75], left: [30, 48] },  // Bottom-Center
  { top: [65, 75], left: [54, 68] },  // Bottom-Right
];

function getRandomWatermarkPosition(currentZone: number = -1) {
  const available = WATERMARK_ZONES.map((_, i) => i).filter((i) => i !== currentZone);
  const nextZone = available[Math.floor(Math.random() * available.length)];
  const zone = WATERMARK_ZONES[nextZone];
  const top = Math.floor(Math.random() * (zone.top[1] - zone.top[0] + 1)) + zone.top[0];
  const left = Math.floor(Math.random() * (zone.left[1] - zone.left[0] + 1)) + zone.left[0];
  return { pos: { top, left }, nextZone };
}

interface SecurePlayerPageProps {
  params: Promise<{ id: string }>;
}

export default function SecureVideoPlayerPage({ params }: SecurePlayerPageProps) {
  const resolvedParams = use(params);
  const recordingId = resolvedParams.id;
  const router = useRouter();
  const { user } = useAuth();

  // Data state
  const [data, setData] = useState<SinglePlayerResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Flash watermark state: appears in random positions across the player
  const [watermarkPos, setWatermarkPos] = useState<{ top: number; left: number }>({ top: 12, left: 10 });
  const [isWatermarkVisible, setIsWatermarkVisible] = useState<boolean>(true);

  useEffect(() => {
    let currentZone = -1;
    const initial = getRandomWatermarkPosition(-1);
    currentZone = initial.nextZone;
    setWatermarkPos(initial.pos);

    // Flash periodically at new random coordinates
    const interval = setInterval(() => {
      setIsWatermarkVisible(false); // flash out
      setTimeout(() => {
        const next = getRandomWatermarkPosition(currentZone);
        currentZone = next.nextZone;
        setWatermarkPos(next.pos);
        setIsWatermarkVisible(true); // flash in
      }, 200);
    }, 4000);

    return () => clearInterval(interval);
  }, []);

  // Video Player Controls state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  // A Vimeo or YouTube recording plays in an embed that this page drives with the same custom controls (see the effects below)
  const embedHostRef = useRef<HTMLDivElement | null>(null);
  const embedRef = useRef<Player | YouTubePlayer | null>(null);
  const lastSavedSecRef = useRef<number>(-1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  /** The recording whose YouTube video has begun; until then its thumbnail covers YouTube's own */
  const [startedId, setStartedId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(1);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // Load recording data
  useEffect(() => {
    async function loadRecordingData() {
      setLoading(true);
      setError(null);
      lastSavedSecRef.current = -1;
      try {
        const res = await fetchStudentRecordingByIdApi(recordingId);
        setData(res);
        if (res.recording.watched_secs) {
          setCurrentTime(res.recording.watched_secs);
        }
      } catch (err: any) {
        console.error('Failed to load recording player:', err);
        setError(err?.message || 'Failed to load video lecture');
      } finally {
        setLoading(false);
      }
    }
    loadRecordingData();
  }, [recordingId]);

  // Security: Prevent right-click, text selection, and developer keyboard shortcuts
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      return false;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'PrintScreen' ||
        (e.ctrlKey && (e.key === 'p' || e.key === 'P' || e.key === 's' || e.key === 'S' || e.key === 'u' || e.key === 'U')) ||
        (e.metaKey && (e.key === 'p' || e.key === 'P' || e.key === 's' || e.key === 'S')) ||
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'C' || e.key === 'c' || e.key === 'S' || e.key === 's'))
      ) {
        e.preventDefault();
        if (e.key === 'PrintScreen') {
          try {
            navigator.clipboard.writeText('');
          } catch {}
        }
        return false;
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Sync playback time & progress (shared by the file, Vimeo and YouTube players)
  const applyTimeUpdate = (curr: number, mediaDuration: number) => {
    setCurrentTime(curr);

    // Save progress every 10 seconds (once per tick, however often the player reports) or near the end
    const sec = Math.floor(curr);
    if (sec % 10 === 0 && sec !== lastSavedSecRef.current && data?.recording) {
      lastSavedSecRef.current = sec;
      const isCompleted = curr >= (mediaDuration || 1) - 5;
      saveStudentRecordingProgressApi(recordingId, {
        watched_secs: curr,
        is_completed: isCompleted,
      });
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    applyTimeUpdate(videoRef.current.currentTime, videoRef.current.duration);
  };

  const handleEnded = () => {
    setIsPlaying(false);
    saveStudentRecordingProgressApi(recordingId, {
      watched_secs: duration,
      is_completed: true,
    });
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 0);
      if (data?.recording?.watched_secs && data.recording.watched_secs < videoRef.current.duration) {
        videoRef.current.currentTime = data.recording.watched_secs;
      }
    }
  };

  // Toggle Play / Pause
  const togglePlay = () => {
    const embed = embedRef.current;
    if (embed) {
      // the play / pause events keep isPlaying in step
      (isPlaying ? embed.pause() : embed.play()).catch(console.error);
      return;
    }
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(console.error);
    }
  };

  // Seek Bar Logic — free seeking, any position in the timeline
  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = Number(e.target.value);

    if (embedRef.current) {
      embedRef.current.setCurrentTime(targetTime).catch(console.error);
      setCurrentTime(targetTime);
      return;
    }
    if (!videoRef.current) return;
    videoRef.current.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  // Volume control
  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (embedRef.current) {
      embedRef.current.setVolume(val).catch(() => {});
      embedRef.current.setMuted(val === 0).catch(() => {});
      setIsMuted(val === 0);
    } else if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    if (embedRef.current) {
      embedRef.current.setMuted(next).catch(() => {});
    } else if (videoRef.current) {
      videoRef.current.muted = next;
    } else {
      return;
    }
    setIsMuted(next);
  };

  // Toggle Fullscreen
  const toggleFullscreen = () => {
    const playerContainer = document.getElementById('secure-player-container');
    if (!playerContainer) return;
    if (!document.fullscreenElement) {
      playerContainer.requestFullscreen().then(() => setIsFullscreen(true)).catch(console.error);
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(console.error);
    }
  };

  // A Vimeo recording stores only the video ID. The embed address is built from it here, and Vimeo's player SDK
  // lets this page control it, so the same custom controls, watermark and progress saving apply as for a file.
  // The SDK reports through these refs so its listeners always call the latest handlers.
  const vimeoVideoId = data?.recording?.vimeo_video_id ?? null;
  const youtubeVideoId = data?.recording?.youtube_video_id ?? null;
  const resumeAt = data?.recording?.watched_secs ?? 0;
  const streamUrl = data?.recording?.stream_url ?? null;
  const [streamError, setStreamError] = useState<string | null>(null);

  // Encrypted recordings: hls.js feeds the same <video> (so the custom controls, watermark and
  // progress saving all apply). The playlist and key requests carry the student's token in the
  // Authorization header; the encrypted pieces come from short-lived storage links without it.
  useEffect(() => {
    const video = videoRef.current;
    if (loading || !streamUrl || !video) return;
    setStreamError(null);
    if (!Hls.isSupported()) {
      setStreamError('This browser cannot play protected videos. Please use an up-to-date Chrome, Edge, Firefox or Safari.');
      return;
    }
    const hls = new Hls({
      xhrSetup: (xhr, requestUrl) => {
        if (requestUrl.startsWith(API_ORIGIN)) {
          const token = authStorage.getAccessToken();
          if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);
        }
      },
    });
    hls.on(Hls.Events.ERROR, (_e, info) => {
      if (!info.fatal) return;
      const status = (info.response as { code?: number } | undefined)?.code;
      if (status === 401) setStreamError('Your session has ended. Please sign in again to keep watching.');
      else if (status === 403) setStreamError('This recording is locked.');
      else if (info.type === Hls.ErrorTypes.NETWORK_ERROR) hls.startLoad();
      else if (info.type === Hls.ErrorTypes.MEDIA_ERROR) hls.recoverMediaError();
      else setStreamError('The video could not be played.');
    });
    hls.loadSource(`${API_ORIGIN}${streamUrl}`);
    hls.attachMedia(video);
    return () => hls.destroy();
  }, [loading, streamUrl]);
  const embedHandlersRef = useRef<{ onTime: (secs: number, total: number) => void; onEnded: () => void }>({
    onTime: () => {},
    onEnded: () => {},
  });
  useEffect(() => {
    embedHandlersRef.current = { onTime: applyTimeUpdate, onEnded: handleEnded };
  });

  useEffect(() => {
    const host = embedHostRef.current;
    if (loading || !vimeoVideoId || !host) return;

    let cancelled = false;
    let player: Player | null = null;

    // The iframe is added by hand (not by React) so the SDK can remove it again without upsetting React
    const iframe = document.createElement('iframe');
    iframe.src = vimeoEmbedUrl(vimeoVideoId);
    iframe.title = 'Lecture video';
    iframe.allow = 'autoplay; fullscreen; picture-in-picture';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.className = 'w-full h-full border-0';
    host.appendChild(iframe);

    import('@vimeo/player')
      .then(({ default: VimeoPlayer }) => {
        if (cancelled) return;
        const p = new VimeoPlayer(iframe);
        player = p;
        embedRef.current = p;

        p.ready()
          .then(() => p.getDuration())
          .then((total) => {
            if (cancelled) return;
            setDuration(total);
            if (resumeAt > 0 && resumeAt < total) p.setCurrentTime(resumeAt).catch(() => {});
          })
          .catch((err) => console.warn('Vimeo player was not ready:', err));

        // Vimeo playback happens inside a cross-origin iframe, so the window-level media listeners that pause the
        // 15-minute away-timeout (see AuthContext) never see native play/pause/timeupdate events for it. These
        // custom events bridge the SDK's callbacks into that same listener.
        p.on('play', () => {
          setIsPlaying(true);
          window.dispatchEvent(new CustomEvent('citech:media-playing'));
        });
        p.on('pause', () => {
          setIsPlaying(false);
          window.dispatchEvent(new CustomEvent('citech:media-paused'));
        });
        p.on('timeupdate', (e) => {
          window.dispatchEvent(new CustomEvent('citech:media-playing'));
          embedHandlersRef.current.onTime(e.seconds, e.duration);
        });
        p.on('ended', () => {
          window.dispatchEvent(new CustomEvent('citech:media-paused'));
          embedHandlersRef.current.onEnded();
        });
      })
      .catch((err) => console.error('Failed to load the video player:', err));

    return () => {
      cancelled = true;
      embedRef.current = null;
      window.dispatchEvent(new CustomEvent('citech:media-paused'));
      if (player) player.destroy().catch(() => {});
      iframe.remove();
    };
  }, [loading, vimeoVideoId, resumeAt]);

  // A YouTube recording, driven by the same controls
  useEffect(() => {
    const host = embedHostRef.current;
    if (loading || !youtubeVideoId || !host) return;
    setStreamError(null);
    let cancelled = false;
    let startAt = 0;
    const player = new YouTubePlayer(host, youtubeVideoId);
    embedRef.current = player;
    const announce = (state: 'playing' | 'paused') => window.dispatchEvent(new CustomEvent(`citech:media-${state}`));

    player
      .getDuration()
      .then((total) => {
        if (cancelled) return;
        setDuration(total);
        // YouTube starts playing when it is moved before the first play, so the place is kept until then
        if (resumeAt > 0 && resumeAt < total - 5) startAt = resumeAt;
      })
      .catch((err) => !cancelled && setStreamError(err instanceof Error ? `${err.message}.` : 'This video could not be played.'));

    player.on('play', () => {
      setIsPlaying(true);
      setStartedId(recordingId);
      announce('playing');
      if (startAt) {
        void player.setCurrentTime(startAt);
        startAt = 0;
      }
    });
    player.on('pause', () => {
      setIsPlaying(false);
      announce('paused');
    });
    player.on('timeupdate', (e: TimeEvent) => {
      announce('playing');
      embedHandlersRef.current.onTime(e.seconds, e.duration);
    });
    player.on('ended', () => embedHandlersRef.current.onEnded());

    return () => {
      cancelled = true;
      embedRef.current = null;
      announce('paused');
      void player.destroy();
      host.replaceChildren();
    };
  }, [loading, youtubeVideoId, resumeAt, recordingId]);

  // Format Time Helper
  const formatTime = (secs: number) => {
    if (!secs || isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <span className="material-symbols-outlined animate-spin text-[36px] text-primary">
            progress_activity
          </span>
          <span className="font-body-sm text-body-sm text-on-surface-variant">Loading lecture video...</span>
        </div>
      </div>
    );
  }

  if (error || !data?.recording) {
    const isPaymentOverdue =
      error?.toLowerCase().includes('overdue') ||
      error?.toLowerCase().includes('payment') ||
      error?.toLowerCase().includes('settle') ||
      error?.toLowerCase().includes('locked');

    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 ${
            isPaymentOverdue ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400' : 'bg-error-container/20 text-error'
          }`}
        >
          {isPaymentOverdue ? <Lock className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
        </div>
        <h2 className="text-xl font-bold text-on-surface mb-2">
          {isPaymentOverdue ? 'Recording Locked (Payment Overdue)' : 'Lecture Recording Unavailable'}
        </h2>
        <p className="text-sm text-on-surface-variant max-w-md mb-6 leading-relaxed">
          {isPaymentOverdue
            ? 'This lecture recording is locked because an installment deadline has passed. All recordings and materials from your previously paid periods remain 100% accessible to you.'
            : error || 'The requested recording could not be found or you do not have permission to view it.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {isPaymentOverdue && (
            <Link
              href="/student/payments"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-amber-600 to-amber-700 text-white rounded-xl font-semibold text-sm shadow hover:from-amber-700 hover:to-amber-800 transition-all"
            >
              Go to Payments & Settle Balance
            </Link>
          )}
          <Link
            href="/student/learn"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-surface-container-high text-on-surface rounded-xl font-medium text-sm hover:bg-surface-container-highest transition-colors border border-outline-variant"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Recordings
          </Link>
        </div>
      </div>
    );
  }

  const rec = data.recording;
  const hasVideo = Boolean(vimeoVideoId || youtubeVideoId || rec.file_url || rec.stream_url);
  const totalSecs = duration || rec.duration_secs || 0;
  const playedPct = totalSecs > 0 ? Math.min(100, Math.max(0, (currentTime / totalSecs) * 100)) : 0;
  const studentName = data.watermark?.student_name || user?.fullName || 'Student';
  const studentId =
    data.watermark?.student_id ||
    data.watermark?.student_code ||
    user?.student?.studentCode ||
    (user?.userId ? `STU-${user.userId}` : '');
  const phoneNumber = data.watermark?.phone_number || user?.phone || '';
  const sidebar = data.module_sidebar;
  const recordingsList = sidebar?.recordings || [];
  const currentIndex = recordingsList.findIndex(
    (item) => String(item.material_id) === String(recordingId)
  );
  const prevRecording = currentIndex > 0 ? recordingsList[currentIndex - 1] : null;
  const nextRecording =
    currentIndex >= 0 && currentIndex < recordingsList.length - 1
      ? recordingsList[currentIndex + 1]
      : null;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Main Content Area */}
      <main className="flex-1 p-md md:p-lg lg:p-xl flex flex-col lg:flex-row gap-lg max-w-[1280px] mx-auto w-full">
        {/* Video Column */}
        <div className="flex-1 min-w-0 flex flex-col gap-lg">
          {/* Lecture Info Card (doubles as the page heading) */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-2xl p-lg flex flex-col gap-xs">
            {rec.module_name && (
              <span className="font-label-md text-label-md text-primary uppercase tracking-wider font-semibold">
                {rec.module_name}
              </span>
            )}
            <h1 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">
              {rec.title}
            </h1>
            {rec.description && (
              <p className="font-body-sm text-body-sm text-on-surface-variant mt-1">
                {rec.description}
              </p>
            )}
            <div className="flex items-center gap-xs mt-sm text-on-surface-variant/70 text-xs">
              {/* YouTube, Zoom and other sites hold the video themselves, so the LMS cannot promise this for them */}
              {(rec.source === 'FILE' || rec.source === 'VIMEO') && (
                <>
                  <span className="material-symbols-outlined text-sm text-primary">security</span>
                  <span>Protected content • Watermarked for security</span>
                </>
              )}
            </div>
          </div>

          {/* Video Container */}
          <div
            id="secure-player-container"
            onContextMenu={(e) => e.preventDefault()}
            className="relative w-full aspect-video bg-black rounded-2xl border border-outline-variant shadow-sm overflow-hidden select-none group"
          >
            {/* Single Flash Dynamic Security Watermark */}
            <div
              className={`absolute pointer-events-none select-none z-20 transition-opacity duration-200 ${
                isWatermarkVisible ? 'opacity-100' : 'opacity-0'
              }`}
              style={{
                top: `${watermarkPos.top}%`,
                left: `${watermarkPos.left}%`,
              }}
              aria-hidden="true"
            >
              <div className="flex items-center gap-1.5 text-slate-400/40 font-mono text-[11px] sm:text-xs tracking-wider whitespace-nowrap bg-black/30 px-2 py-0.5 rounded backdrop-blur-[1px]">
                <span className="font-semibold text-slate-300/50">{studentName}</span>
                {studentId && (
                  <>
                    <span>•</span>
                    <span>ID: {studentId}</span>
                  </>
                )}
                {phoneNumber && (
                  <>
                    <span>•</span>
                    <span>{phoneNumber}</span>
                  </>
                )}
              </div>
            </div>

            {vimeoVideoId || youtubeVideoId ? (
              <>
                {/* The embed's iframe is added here by the effects above. YouTube prints the title and links along the
                    top and bottom of its frame, so that frame is made taller than the box and those edges are cut off */}
                <div ref={embedHostRef} className={youtubeVideoId ? 'absolute inset-x-0 -top-full h-[300%]' : 'absolute inset-0'} />
                {youtubeVideoId && startedId !== recordingId && rec.thumbnail_url && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={rec.thumbnail_url} alt="" className="absolute inset-0 w-full h-full object-cover" />
                )}
                {/* Covers the embed so it cannot be clicked or right-clicked directly; a click plays / pauses */}
                <div
                  className="absolute inset-0 z-10 cursor-pointer"
                  onClick={togglePlay}
                  onContextMenu={(e) => e.preventDefault()}
                  aria-hidden="true"
                />
              </>
            ) : rec.video_link_url ? (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-300 p-8 text-center">
                <Video className="w-12 h-12 text-slate-500" />
                <p className="text-sm font-medium">{rec.source === 'ZOOM' ? 'This recording opens on Zoom.' : 'This recording opens on another site.'}</p>
                <a
                  href={rec.video_link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white"
                >
                  {rec.source === 'ZOOM' ? 'Watch on Zoom' : 'Open the video'}
                </a>
              </div>
            ) : rec.stream_url || rec.file_url ? (
              <video
                ref={videoRef}
                src={rec.stream_url ? undefined : rec.file_url}
                poster={rec.thumbnail_url || ''}
                onTimeUpdate={handleTimeUpdate}
                onLoadedMetadata={handleLoadedMetadata}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={handleEnded}
                onContextMenu={(e) => e.preventDefault()}
                controlsList="nodownload noremoteplayback noplaybackrate"
                disablePictureInPicture
                className="w-full h-full object-contain pointer-events-auto"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-slate-400 p-8">
                <Video className="w-12 h-12 text-slate-600" />
                <p className="text-sm font-medium">This recording has no video yet.</p>
              </div>
            )}

            {streamError && (
              <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/85 p-6 text-center text-sm text-white">
                {streamError}
              </div>
            )}

            {/* Center Play Overlay Button */}
            {hasVideo && (
              <button
                type="button"
                onClick={togglePlay}
                className={`absolute inset-0 m-auto w-16 h-16 bg-primary/80 text-white rounded-full flex items-center justify-center hover:bg-primary transition-transform transform hover:scale-105 duration-300 z-30 cursor-pointer shadow-xl ${
                  isPlaying ? 'opacity-0 hover:opacity-100' : 'opacity-100'
                }`}
              >
                {isPlaying ? (
                  <Pause className="w-8 h-8 fill-white" />
                ) : (
                  <Play className="w-8 h-8 fill-white ml-1" />
                )}
              </button>
            )}

            {/* Custom Controls Bar */}
            {hasVideo && (
              <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 px-4 flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-30 no-select">
                {/* Seek Bar: green for the watched portion, a green dot at the current position, muted gray for the rest */}
                <div className="w-full relative flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={totalSecs || 100}
                    value={currentTime}
                    onChange={handleSeek}
                    style={{
                      background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${playedPct}%, rgba(100,116,139,0.5) ${playedPct}%, rgba(100,116,139,0.5) 100%)`,
                    }}
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer focus:outline-none
                      [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-transparent
                      [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:-mt-1
                      [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow [&::-webkit-slider-thumb]:cursor-pointer
                      [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-transparent
                      [&::-moz-range-progress]:h-1.5 [&::-moz-range-progress]:rounded-full [&::-moz-range-progress]:bg-primary
                      [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:shadow [&::-moz-range-thumb]:cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between text-slate-200">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={togglePlay}
                      className="hover:text-primary transition-colors cursor-pointer"
                    >
                      {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={toggleMute}
                        className="hover:text-primary transition-colors cursor-pointer"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="w-5 h-5" />
                        ) : (
                          <Volume2 className="w-5 h-5" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.1}
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        className="w-16 h-1 bg-slate-700 rounded-full appearance-none cursor-pointer accent-primary"
                      />
                    </div>

                    <span className="font-mono text-xs tabular-nums text-slate-300">
                      {formatTime(currentTime)} / {formatTime(duration || rec.duration_secs || 0)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      className="hover:text-primary transition-colors cursor-pointer"
                    >
                      {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar: Module Contents */}
        <aside className="w-full lg:w-80 shrink-0 bg-surface-container-lowest border border-outline-variant rounded-2xl flex flex-col overflow-hidden h-fit lg:sticky lg:top-20">
          <div className="p-md border-b border-outline-variant">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Module Recordings
            </h2>
          </div>

          <div className="max-h-[480px] overflow-y-auto p-md flex flex-col gap-sm">
            {sidebar?.recordings && sidebar.recordings.length > 0 ? (
              sidebar.recordings.map((item) => {
                const isActive = item.is_active || String(item.material_id) === String(recordingId);
                return (
                  <div
                    key={item.material_id}
                    onClick={() => router.push(`/student/learn/${item.material_id}`)}
                    className={`group flex gap-sm p-2 rounded-xl border transition-all relative overflow-hidden cursor-pointer ${
                      isActive
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-transparent hover:border-outline-variant hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="w-24 h-16 bg-slate-900 rounded-lg flex-shrink-0 relative overflow-hidden flex items-center justify-center">
                      {item.thumbnail_url ? (
                        <img
                          src={item.thumbnail_url}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Video className="w-6 h-6 text-slate-600" />
                      )}
                      {item.duration_label && (
                        <div className="absolute bottom-1 right-1 bg-black/75 px-1 rounded text-white font-mono text-[10px]">
                          {item.duration_label}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col flex-1 justify-center min-w-0">
                      <h3
                        className={`font-label-md text-label-md line-clamp-2 pr-2 text-xs leading-snug ${
                          isActive ? 'text-primary font-bold' : 'text-on-surface group-hover:text-primary font-medium'
                        }`}
                      >
                        {item.title}
                      </h3>
                      {item.is_completed && (
                        <div className="flex items-center gap-1 mt-1 text-[11px] text-brand-600 dark:text-brand-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Completed</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="py-8 text-center text-xs text-on-surface-variant">
                No other recordings in this module.
              </div>
            )}
          </div>

          {/* Sidebar Footer: Module Progress */}
          {sidebar && (
            <div className="p-md border-t border-outline-variant bg-surface-container-low mt-auto">
              <div className="flex justify-between items-center mb-xs">
                <span className="font-label-md text-label-md text-on-surface font-semibold">
                  Module Progress
                </span>
                <span className="font-label-sm text-label-sm text-on-surface-variant font-mono">
                  {sidebar.completed_count ?? 0} / {sidebar.total_count ?? 0}
                </span>
              </div>
              {/* Progress Bar */}
              <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all rounded-full"
                  style={{ width: `${sidebar.progress_pct ?? 0}%` }}
                ></div>
              </div>
              <div className="font-body-sm text-body-sm text-on-surface-variant mt-2 text-center text-xs">
                {sidebar.completed_count ?? 0} of {sidebar.total_count ?? 0} lectures completed
              </div>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
