import type { PublicTrackDTO } from "./dtos";

export type PlayerPlaybackState =
  | "idle"
  | "loading"
  | "playing"
  | "paused"
  | "waiting"
  | "ended"
  | "error";

export interface PlayerErrorState {
  code: string;
  message: string;
  canRetry: boolean;
}

export type RepeatMode = "off" | "all" | "one";

export interface PlayerContextValue {
  queue: PublicTrackDTO[];
  currentIndex: number | null;
  currentTrack: PublicTrackDTO | null;
  state: PlayerPlaybackState;
  currentTime: number;
  duration: number;
  error: PlayerErrorState | null;
  isSheetOpen: boolean;
  shuffle: boolean;
  repeatMode: RepeatMode;
  volume: number;
  muted: boolean;
  loadTrack: (track: PublicTrackDTO, queueSnapshot?: PublicTrackDTO[], autoPlay?: boolean) => Promise<void>;
  playPlaylist: (tracks: PublicTrackDTO[]) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  pause: () => void;
  seek: (seconds: number) => void;
  next: () => Promise<void>;
  previous: () => Promise<void>;
  retryCurrent: () => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  openSheet: (triggerElement?: HTMLElement | null) => void;
  closeSheet: () => void;
  stopAndReset: () => void;
}
