import { parseVimeoVideoId } from '@/lib/vimeo';

/**
 * Works out what kind of video link someone pasted, for instant feedback while typing. The server reads
 * the link again and is the one that decides.
 */
export type VideoLink =
  | { kind: 'VIMEO'; id: string }
  | { kind: 'YOUTUBE'; id: string }
  | { kind: 'ZOOM'; url: string }
  /** A Zoom address that is not a recording: usually the link to join a live class */
  | { kind: 'ZOOM_MEETING' }
  /** Any other https page; it opens on its own site */
  | { kind: 'LINK'; url: string };

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function readVideoLink(input: string): VideoLink | null {
  const raw = input.trim();
  if (!raw) return null;
  const vimeoId = parseVimeoVideoId(raw);
  if (vimeoId) return { kind: 'VIMEO', id: vimeoId };

  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  const isHost = (domain: string) => url.hostname === domain || url.hostname.endsWith(`.${domain}`);
  const segments = url.pathname.split('/').filter(Boolean);

  let youtubeId: string | null = null;
  if (isHost('youtu.be')) youtubeId = segments[0] ?? null;
  else if (isHost('youtube.com') || isHost('youtube-nocookie.com')) {
    youtubeId = ['embed', 'live', 'shorts', 'v'].includes(segments[0]) ? segments[1] ?? null : url.searchParams.get('v');
  }
  if (youtubeId && YOUTUBE_ID.test(youtubeId)) return { kind: 'YOUTUBE', id: youtubeId };

  if (isHost('zoom.us') || isHost('zoom.com')) {
    return /^\/rec\/(share|play|component-page)\/.+/.test(url.pathname) ? { kind: 'ZOOM', url: url.href } : { kind: 'ZOOM_MEETING' };
  }
  if (['vimeo.com', 'youtu.be', 'youtube.com', 'youtube-nocookie.com'].some(isHost)) return null; // not a video there
  return /^https:\/\//i.test(raw) ? { kind: 'LINK', url: url.href } : null;
}

export const ZOOM_MEETING_MESSAGE =
  'This Zoom link joins a live class; it is not a recording. Paste the Zoom recording link (it contains /rec/), or upload the video file.';
export const BAD_LINK_MESSAGE = 'This is not a video link. Paste the full link of the video, starting with https://';
