import { apiRequest } from '@/services/api';

/**
 * Uploads a class video as protected streaming. This browser cuts the file into short pieces, encrypts
 * each one, and sends them straight to storage, so the plain video never leaves this computer and no
 * download tool can save it later. A dropped connection only costs the piece being sent.
 */
export const VIDEO_FILE_TYPES = '.mp4,.m4v,.mov,.webm,.mkv';
const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv)$/i;

export const isVideoFile = (file: File) => VIDEO_EXT.test(file.name);

/** Names the uploaded video when the recording is saved */
export interface UploadedVideo {
  upload_token: string;
  /** Length of each piece in seconds */
  segments: number[];
}

const SEGMENT_SECONDS = 6;
const PARALLEL_PIECES = 4;
const LINKS_AT_ONCE = 30;
const TRIES_PER_PIECE = 6;

const cancelled = () => new DOMException('Cancelled', 'AbortError');
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** What went wrong, in words meant for the person uploading */
class UploadProblem extends Error {}

export async function uploadRecording(
  file: File,
  { onProgress, signal }: { onProgress: (fraction: number) => void; signal: AbortSignal }
): Promise<UploadedVideo> {
  const { data: start } = await apiRequest<{ data: { upload_token: string; key: string } }>('/api/recordings/uploads', {
    method: 'POST',
    body: JSON.stringify({ file_name: file.name, file_size: file.size }),
  });
  const token = start.upload_token;

  // One failure, or the person cancelling, stops everything
  const stop = new AbortController();
  let failure: unknown = null;
  const fail = (error: unknown) => {
    failure ??= error;
    stop.abort();
  };
  const onCancel = () => fail(cancelled());
  signal.addEventListener('abort', onCancel);
  if (signal.aborted) onCancel();

  // A long upload is not "being away", even with this tab in the background
  const stayAwake = () => window.dispatchEvent(new CustomEvent('citech:media-playing'));
  stayAwake();
  const awake = setInterval(stayAwake, 10_000);

  try {
    const media = await import('mediabunny');
    const key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(start.key), (c) => c.charCodeAt(0)), 'AES-CBC', false, ['encrypt']);

    const links = new Map<number, Promise<string[]>>();
    const requestLinks = async (from: number, count: number) =>
      (
        await apiRequest<{ data: { urls: string[] } }>('/api/recordings/uploads/links', {
          method: 'POST',
          body: JSON.stringify({ upload_token: token, from, count }),
        })
      ).data.urls;
    const linkFor = async (index: number, retry: boolean) => {
      if (retry) return (await requestLinks(index, 1))[0];
      const from = index - (index % LINKS_AT_ONCE);
      if (!links.has(from)) links.set(from, requestLinks(from, LINKS_AT_ONCE));
      return (await links.get(from)!)[index - from];
    };

    const sendPiece = async (index: number, plain: ArrayBuffer) => {
      // HLS: with no IV in the playlist, a piece's IV is its number
      const iv = new Uint8Array(16);
      new DataView(iv.buffer).setUint32(12, index);
      const body = await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, plain);
      for (let attempt = 1; ; attempt++) {
        if (stop.signal.aborted) throw cancelled();
        try {
          const res = await fetch(await linkFor(index, attempt > 1), { method: 'PUT', body, signal: stop.signal });
          if (res.ok) return;
          throw new Error(`Storage answered ${res.status}`);
        } catch (error) {
          if (stop.signal.aborted || attempt === TRIES_PER_PIECE) throw error;
          await wait(1000 * 2 ** (attempt - 1));
        }
      }
    };

    const sending = new Set<Promise<void>>();
    let lengths: number[] = [];
    let playlists = 0;
    const output = new media.Output({
      format: new media.HlsOutputFormat({
        segmentFormat: new media.MpegTsOutputFormat(),
        targetDuration: SEGMENT_SECONDS,
        onSegment: (target, info) => {
          const bytes = (target as InstanceType<typeof media.BufferTarget>).buffer;
          if (!bytes) return fail(new Error('A piece of the video was empty'));
          const sent: Promise<void> = sendPiece(info.n - 1, bytes).catch(fail).finally(() => sending.delete(sent));
          sending.add(sent);
        },
        onPlaylist: (content) => {
          playlists += 1;
          lengths = [...content.matchAll(/#EXTINF:([\d.]+)/g)].map((m) => Number(m[1]));
        },
      }),
      target: new media.PathedTarget('index.m3u8', async () => {
        // The next piece waits until there is room, so a slow connection never fills this computer's memory
        while (sending.size >= PARALLEL_PIECES && !stop.signal.aborted) await Promise.race(sending);
        return new media.BufferTarget();
      }),
    });

    const input = new media.Input({ source: new media.BlobSource(file), formats: media.ALL_FORMATS });
    try {
      if (!(await input.canRead())) throw new UploadProblem('This file could not be read as a video. Try an MP4 file.');
      const hasSound = Boolean(await input.getPrimaryAudioTrack());
      // H.264 and AAC play everywhere. Most phone and Zoom videos already are, and are copied as they are;
      // anything else is converted by this browser on the way.
      const conversion = await media.Conversion.init({
        input,
        output,
        tracks: 'primary',
        video: { codec: 'avc' },
        audio: { codec: 'aac' },
        showWarnings: false,
      });
      const kept = conversion.utilizedTracks.map((t) => t.type);
      if (!conversion.isValid || !kept.includes('video') || (hasSound && !kept.includes('audio'))) {
        throw new UploadProblem('This browser cannot convert this kind of video. Use Chrome or Edge, or save the video as MP4 (H.264) first.');
      }
      conversion.onProgress = (fraction) => onProgress(Math.min(0.99, fraction));
      const cancelConversion = () => void conversion.cancel().catch(() => {});
      stop.signal.addEventListener('abort', cancelConversion);
      if (stop.signal.aborted) cancelConversion();
      await conversion.execute();
      await Promise.all(sending);
    } finally {
      input.dispose();
    }
    if (failure) throw failure;
    if (playlists !== 1 || lengths.length === 0) throw new Error('The video could not be prepared for streaming');
    onProgress(1);
    return { upload_token: token, segments: lengths };
  } catch (error) {
    stop.abort();
    void cancelRecordingUpload(token);
    if (signal.aborted) throw cancelled();
    const cause = failure ?? error;
    if (cause instanceof UploadProblem) throw cause;
    console.error('Video upload failed:', cause);
    throw new Error('The video could not be uploaded. Check your internet connection and try again.');
  } finally {
    clearInterval(awake);
    window.dispatchEvent(new CustomEvent('citech:media-paused'));
    signal.removeEventListener('abort', onCancel);
  }
}

/** Remove an uploaded video that will not be saved. (The server keeps it if a recording already uses it.) */
export async function cancelRecordingUpload(uploadToken: string): Promise<void> {
  try {
    await apiRequest('/api/recordings/uploads/cancel', { method: 'POST', body: JSON.stringify({ upload_token: uploadToken }) });
  } catch {
    /* nothing more to do from here */
  }
}
