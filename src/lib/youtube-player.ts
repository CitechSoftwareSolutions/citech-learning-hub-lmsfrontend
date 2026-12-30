/**
 * YouTube's embedded player, given the same methods and events as the Vimeo player, so the LMS player page
 * drives both with one set of controls.
 */
type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(secs: number, allowSeekAhead: boolean): void;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  setPlaybackRate(rate: number): void;
  getPlaybackRate(): number;
  getDuration(): number;
  getCurrentTime(): number;
  destroy(): void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    options: {
      host?: string;
      videoId: string;
      width: string;
      height: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: () => void;
        onStateChange: (e: { data: number }) => void;
        onError: (e: { data: number }) => void;
      };
    }
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;

let apiPromise: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      resolve(window.YT as YTNamespace);
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => {
      apiPromise = null; // so another try can load it
      reject(new Error('YouTube could not be reached'));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

export type TimeEvent = { seconds: number; duration: number };
type Handlers = { play: () => void; pause: () => void; ended: () => void; timeupdate: (e: TimeEvent) => void };

export class YouTubePlayer {
  private player: YTPlayer | null = null;
  private handlers: Partial<Handlers> = {};
  private timer: ReturnType<typeof setInterval> | null = null;
  private destroyed = false;
  private readonly readyPromise: Promise<void>;

  /** `host` is filled by YouTube's iframe. `controls` shows YouTube's own controls (admin preview only) */
  constructor(host: HTMLElement, videoId: string, { controls = false }: { controls?: boolean } = {}) {
    const mount = document.createElement('div');
    host.appendChild(mount);
    this.readyPromise = loadApi().then(
      (YT) =>
        new Promise<void>((resolve, reject) => {
          if (this.destroyed) return;
          this.player = new YT.Player(mount, {
            host: 'https://www.youtube-nocookie.com',
            videoId,
            width: '100%',
            height: '100%',
            playerVars: {
              controls: controls ? 1 : 0,
              disablekb: controls ? 0 : 1,
              fs: controls ? 1 : 0,
              rel: 0,
              playsinline: 1,
              iv_load_policy: 3,
              origin: window.location.origin,
            },
            events: {
              onReady: () => resolve(),
              onStateChange: (e) => this.onState(e.data),
              onError: () => reject(new Error('YouTube will not play this video here')),
            },
          });
        })
    );
  }

  private onState(state: number) {
    if (state === PLAYING) {
      this.handlers.play?.();
      this.timer ??= setInterval(() => this.reportTime(), 250);
      return;
    }
    if (state !== PAUSED && state !== ENDED) return;
    this.stopTimer();
    if (state === ENDED) this.handlers.ended?.();
    this.handlers.pause?.();
  }

  private reportTime() {
    if (this.player) this.handlers.timeupdate?.({ seconds: this.player.getCurrentTime(), duration: this.player.getDuration() });
  }

  private stopTimer() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  private async run<T>(action: (player: YTPlayer) => T): Promise<T> {
    await this.readyPromise;
    if (!this.player) throw new Error('The player is closed');
    return action(this.player);
  }

  on<E extends keyof Handlers>(event: E, handler: Handlers[E]) {
    this.handlers[event] = handler;
  }
  ready = () => this.readyPromise;
  play = () => this.run((p) => p.playVideo());
  pause = () => this.run((p) => p.pauseVideo());
  setCurrentTime = (secs: number) => this.run((p) => p.seekTo(secs, true));
  setVolume = (volume: number) => this.run((p) => p.setVolume(Math.round(volume * 100)));
  setMuted = (muted: boolean) => this.run((p) => (muted ? p.mute() : p.unMute()));
  setPlaybackRate = (rate: number) => this.run((p) => p.setPlaybackRate(rate));
  getPlaybackRate = () => this.run((p) => p.getPlaybackRate());
  getDuration = () => this.run((p) => p.getDuration());
  destroy = async () => {
    this.destroyed = true;
    this.stopTimer();
    this.player?.destroy();
    this.player = null;
  };
}
