"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  apiClient,
  ApiClientError,
  type PlaybackDTO,
  type PlayerContextValue,
  type PlayerErrorState,
  type PlayerPlaybackState,
  type PublicTrackDTO,
  type RepeatMode,
} from "@/shared/contracts";
import {
  buildShuffleOrder,
  createQueueSnapshot,
  findFirstPlayableIndex,
  getNextPlayableIndex,
  getPreviousPlayableIndex,
  isClientPlaybackFresh,
  isTrackPlayable,
  shouldRestoreSeekPosition,
} from "./player-engine";

const PREFS_STORAGE_KEY = "sp_player_prefs_v1";

interface PersistedPlayerPrefs {
  volume?: number;
  muted?: boolean;
  shuffle?: boolean;
  repeatMode?: RepeatMode;
}

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error("usePlayer must be used inside PlayerProvider");
  }
  return ctx;
}

function isEditableOrInteractiveElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toLowerCase();
  if (["input", "textarea", "select", "button", "a"].includes(tag)) return true;
  if ((el as HTMLElement).isContentEditable) return true;
  return Boolean(el.closest('[contenteditable="true"], [role="slider"]'));
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const selectionGenRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const activePlaybackRef = useRef<PlaybackDTO | null>(null);
  const retryCountForSelectionRef = useRef(0);
  const sheetTriggerRef = useRef<HTMLElement | null>(null);
  const prefsHydratedRef = useRef(false);

  const [queue, setQueue] = useState<PublicTrackDTO[]>([]);
  const [shuffleOrder, setShuffleOrder] = useState<number[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [state, setState] = useState<PlayerPlaybackState>("idle");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<PlayerErrorState | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [volume, setVolumeState] = useState(0.85);
  const [muted, setMuted] = useState(false);

  const currentTrack =
    currentIndex !== null && currentIndex >= 0 && currentIndex < queue.length
      ? queue[currentIndex]
      : null;

  // Hydrate persisted preferences WITHOUT auto-starting audio
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedPlayerPrefs;
        if (typeof parsed.volume === "number" && Number.isFinite(parsed.volume)) {
          setVolumeState(Math.max(0, Math.min(1, parsed.volume)));
        }
        if (typeof parsed.muted === "boolean") {
          setMuted(parsed.muted);
        }
        if (typeof parsed.shuffle === "boolean") {
          setShuffle(parsed.shuffle);
        }
        if (parsed.repeatMode === "off" || parsed.repeatMode === "all" || parsed.repeatMode === "one") {
          setRepeatMode(parsed.repeatMode);
        }
      }
    } catch {
      // Ignore malformed storage
    } finally {
      prefsHydratedRef.current = true;
    }
  }, []);

  // Persist preferences & keep <audio> volume/muted in sync
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = volume;
      audio.muted = muted;
    }
    if (!prefsHydratedRef.current) return;
    try {
      window.localStorage.setItem(
        PREFS_STORAGE_KEY,
        JSON.stringify({ volume, muted, shuffle, repeatMode }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [volume, muted, shuffle, repeatMode]);

  const startTrackAtIndex = useCallback(
    async (
      targetQueue: PublicTrackDTO[],
      targetIndex: number,
      autoPlay: boolean,
      options?: { isRefreshRetry?: boolean; resumeTime?: number; expectedAssetId?: string | null },
    ) => {
      const targetTrack = targetQueue[targetIndex];
      const audio = audioRef.current;
      if (!targetTrack || !audio) return;

      if (!isTrackPlayable(targetTrack)) {
        setError({
          code: "PLAYBACK_UNAVAILABLE",
          message: "Bài hát chưa có bản phát được cấp phép.",
          canRetry: false,
        });
        setState("error");
        return;
      }

      const generation = ++selectionGenRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (!options?.isRefreshRetry) {
        retryCountForSelectionRef.current = 0;
        setCurrentTime(0);
        setDuration(targetTrack.duration ?? targetTrack.duration_seconds ?? 0);
      }

      setError(null);
      setState("loading");

      try {
        let playback: PlaybackDTO | null = activePlaybackRef.current;

        if (targetTrack.audioUrl) {
          playback = {
            track_id: targetTrack.id,
            asset_id: targetTrack.id,
            asset_version: 1,
            url: targetTrack.audioUrl,
            expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
            duration_seconds: targetTrack.duration ?? targetTrack.duration_seconds ?? 0,
          };
        } else {
          const needsFetch =
            options?.isRefreshRetry ||
            !playback ||
            playback.track_id !== targetTrack.id ||
            !isClientPlaybackFresh(playback);

          if (needsFetch || !playback) {
            playback = await apiClient.getTrackPlayback(targetTrack.id, controller.signal);
          }
        }

        if (selectionGenRef.current !== generation || controller.signal.aborted) {
          return;
        }

        const prevAssetId = options?.expectedAssetId ?? null;
        const shouldSeek = shouldRestoreSeekPosition(
          prevAssetId,
          playback.asset_id,
          options?.resumeTime ?? 0,
        );

        activePlaybackRef.current = playback;
        if (playback.duration_seconds > 0) {
          setDuration(playback.duration_seconds);
        }

        const currentResolvedSrc = audio.getAttribute("src");
        if (!audio.paused) {
          audio.pause();
        }
        audio.volume = volume;
        audio.muted = muted;
        if (currentResolvedSrc !== playback.url) {
          audio.src = playback.url;
        } else {
          audio.load();
        }

        if (shouldSeek && options?.resumeTime) {
          const seekTarget = options.resumeTime;
          const applyResumeTime = () => {
            if (selectionGenRef.current !== generation) return;
            try {
              audio.currentTime = seekTarget;
            } catch {
              // Ignore seek errors before metadata stabilizes
            }
          };
          audio.addEventListener("loadedmetadata", applyResumeTime, { once: true });
        }

        if (autoPlay) {
          const attemptPlay = async (allowAbortRetry: boolean): Promise<void> => {
            try {
              await audio.play();
              if (selectionGenRef.current === generation) {
                setState("playing");
              }
            } catch (playErr) {
              if (selectionGenRef.current !== generation) return;
              const domErr = playErr as DOMException | undefined;
              if (domErr?.name === "NotAllowedError") {
                setState("paused");
                setError({
                  code: "AUTOPLAY_BLOCKED",
                  message: "Trình duyệt chặn tự phát. Bấm Phát để tiếp tục nghe.",
                  canRetry: true,
                });
              } else if (domErr?.name === "AbortError") {
                if (allowAbortRetry) {
                  await new Promise((resolve) => setTimeout(resolve, 120));
                  if (selectionGenRef.current !== generation) return;
                  await attemptPlay(false);
                } else if (selectionGenRef.current === generation) {
                  setState("paused");
                }
              } else {
                setState("error");
                setError({
                  code: "PLAY_FAILED",
                  message: "Không thể phát bài hát này. Bạn có thể thử lại.",
                  canRetry: true,
                });
              }
            }
          };
          await attemptPlay(true);
        } else {
          setState("paused");
        }
      } catch (err) {
        if (selectionGenRef.current !== generation || controller.signal.aborted) {
          return;
        }
        const message =
          err instanceof ApiClientError
            ? err.message
            : "Không thể tải đường dẫn âm thanh. Kiểm tra mạng và thử lại.";
        setState("error");
        setError({
          code: err instanceof ApiClientError ? err.code : "NETWORK_ERROR",
          message,
          canRetry: true,
        });
      }
    },
    [muted, volume],
  );

  const loadTrack = useCallback(
    async (track: PublicTrackDTO, queueSnapshot?: PublicTrackDTO[], autoPlay = true) => {
      if (!isTrackPlayable(track)) return;

      // Toggle play/pause when clicking the currently active track card
      if (currentTrack?.id === track.id && audioRef.current?.src) {
        const audio = audioRef.current;
        if (!audio.paused) {
          audio.pause();
          setState("paused");
          return;
        }
        try {
          setError(null);
          await audio.play();
          setState("playing");
          return;
        } catch {
          // Fall through to reload stream below
        }
      }

      const sourceList = queueSnapshot ?? (queue.length > 0 ? queue : [track]);
      const { snapshot, index } = createQueueSnapshot(sourceList, track);
      setQueue(snapshot);
      setCurrentIndex(index);
      if (shuffle) {
        setShuffleOrder(buildShuffleOrder(snapshot.length, index));
      } else {
        setShuffleOrder(Array.from({ length: snapshot.length }, (_, i) => i));
      }
      await startTrackAtIndex(snapshot, index, autoPlay);
    },
    [currentTrack?.id, queue, shuffle, startTrackAtIndex],
  );

  const playPlaylist = useCallback(
    async (tracks: PublicTrackDTO[]) => {
      const firstPlayable = findFirstPlayableIndex(tracks);
      if (firstPlayable === null) return;
      const snapshot = [...tracks];
      setQueue(snapshot);
      setCurrentIndex(firstPlayable);
      setShuffleOrder(
        shuffle
          ? buildShuffleOrder(snapshot.length, firstPlayable)
          : Array.from({ length: snapshot.length }, (_, i) => i),
      );
      await startTrackAtIndex(snapshot, firstPlayable, true);
    },
    [shuffle, startTrackAtIndex],
  );

  const pause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    setState("paused");
  }, []);

  const togglePlayPause = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || currentIndex === null || !currentTrack) return;

    if (!audio.paused) {
      audio.pause();
      setState("paused");
      return;
    }

    const playback = activePlaybackRef.current;
    const needsRefresh =
      !playback ||
      playback.track_id !== currentTrack.id ||
      (!currentTrack.audioUrl && !isClientPlaybackFresh(playback));

    if (needsRefresh) {
      await startTrackAtIndex(queue, currentIndex, true, {
        isRefreshRetry: true,
        resumeTime: audio.currentTime,
        expectedAssetId: playback?.asset_id ?? null,
      });
      return;
    }

    setError(null);
    try {
      await audio.play();
      setState("playing");
    } catch {
      setState("paused");
      setError({
        code: "PLAY_FAILED",
        message: "Chưa phát được âm thanh. Vui lòng thử lại.",
        canRetry: true,
      });
    }
  }, [currentIndex, currentTrack, queue, startTrackAtIndex]);

  const seek = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(seconds)) return;
      const maxDuration =
        Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
      const clamped = Math.max(0, Math.min(seconds, maxDuration || seconds));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
    },
    [duration],
  );

  const next = useCallback(async () => {
    const nextIdx = getNextPlayableIndex({
      queue,
      currentIndex,
      repeatMode,
      shuffle,
      shuffleOrder,
      automatic: false,
    });
    if (nextIdx === null) {
      setState("ended");
      return;
    }
    setCurrentIndex(nextIdx);
    await startTrackAtIndex(queue, nextIdx, true);
  }, [currentIndex, queue, repeatMode, shuffle, shuffleOrder, startTrackAtIndex]);

  const previous = useCallback(async () => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    const prevIdx = getPreviousPlayableIndex({
      queue,
      currentIndex,
      repeatMode,
      shuffle,
      shuffleOrder,
    });
    if (prevIdx === null) return;
    setCurrentIndex(prevIdx);
    await startTrackAtIndex(queue, prevIdx, true);
  }, [currentIndex, queue, repeatMode, shuffle, shuffleOrder, startTrackAtIndex]);

  const retryCurrent = useCallback(async () => {
    if (currentIndex === null || !queue[currentIndex]) return;
    await startTrackAtIndex(queue, currentIndex, true, {
      isRefreshRetry: true,
      resumeTime: audioRef.current?.currentTime ?? currentTime,
      expectedAssetId: activePlaybackRef.current?.asset_id ?? null,
    });
  }, [currentIndex, currentTime, queue, startTrackAtIndex]);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => {
      const nextShuffle = !prev;
      if (queue.length > 0) {
        setShuffleOrder(
          nextShuffle
            ? buildShuffleOrder(queue.length, currentIndex)
            : Array.from({ length: queue.length }, (_, i) => i),
        );
      }
      return nextShuffle;
    });
  }, [currentIndex, queue.length]);

  const cycleRepeatMode = useCallback(() => {
    setRepeatMode((prev) => {
      if (prev === "off") return "all";
      if (prev === "all") return "one";
      return "off";
    });
  }, []);

  const setVolume = useCallback((nextVolume: number) => {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(nextVolume) ? nextVolume : 0.85));
    setVolumeState(clamped);
    if (clamped > 0) {
      setMuted(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  const openSheet = useCallback((triggerElement?: HTMLElement | null) => {
    if (triggerElement) sheetTriggerRef.current = triggerElement;
    setIsSheetOpen(true);
  }, []);

  const closeSheet = useCallback(() => {
    setIsSheetOpen(false);
  }, []);

  const stopAndReset = useCallback(() => {
    selectionGenRef.current += 1;
    abortRef.current?.abort();
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    activePlaybackRef.current = null;
    setCurrentIndex(null);
    setState("idle");
    setCurrentTime(0);
    setDuration(0);
    setError(null);
    setIsSheetOpen(false);
  }, []);

  // Wire genuine HTML5 <audio> events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onPlaying = () => {
      setError(null);
      setState("playing");
    };
    const onPause = () => {
      if (!audio.ended) {
        setState((prev) => (prev === "loading" || prev === "error" ? prev : "paused"));
      }
    };
    const onWaiting = () => {
      setState("waiting");
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime || 0);
    };
    const onDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onEnded = () => {
      if (repeatMode === "one") {
        audio.currentTime = 0;
        setCurrentTime(0);
        void audio.play().catch(() => {
          setState("paused");
        });
        return;
      }

      const nextIdx = getNextPlayableIndex({
        queue,
        currentIndex,
        repeatMode,
        shuffle,
        shuffleOrder,
        automatic: true,
      });
      if (nextIdx === null) {
        setState("ended");
        return;
      }
      setCurrentIndex(nextIdx);
      void startTrackAtIndex(queue, nextIdx, true);
    };
    const onAudioError = () => {
      if (
        currentIndex !== null &&
        queue[currentIndex] &&
        !queue[currentIndex].audioUrl &&
        retryCountForSelectionRef.current < 1
      ) {
        retryCountForSelectionRef.current += 1;
        void startTrackAtIndex(queue, currentIndex, true, {
          isRefreshRetry: true,
          resumeTime: audio.currentTime,
          expectedAssetId: activePlaybackRef.current?.asset_id ?? null,
        });
        return;
      }

      setState("error");
      setError({
        code: "MEDIA_SOURCE_ERROR",
        message: "Không thể phát tệp âm thanh này (mất kết nối hoặc nguồn đã thay đổi).",
        canRetry: true,
      });
    };

    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("durationchange", onDurationChange);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onAudioError);

    return () => {
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("durationchange", onDurationChange);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onAudioError);
    };
  }, [currentIndex, queue, repeatMode, shuffle, shuffleOrder, startTrackAtIndex]);

  // Keyboard playback shortcuts (strictly ignored inside search/input/buttons)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!currentTrack) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableOrInteractiveElement(document.activeElement)) return;

      const key = event.key.toLowerCase();
      if (key === " " || key === "k") {
        event.preventDefault();
        void togglePlayPause();
      } else if (key === "m") {
        event.preventDefault();
        toggleMute();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        seek(currentTime + 5);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        seek(currentTime - 5);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentTime, currentTrack, seek, toggleMute, togglePlayPause]);

  // Progressive enhancement: Media Session API
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentTrack) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: currentTrack.album ?? "Secret Playlist — 29.12.2026",
        artwork: currentTrack.artworkUrl
          ? [{ src: currentTrack.artworkUrl, sizes: "600x600", type: "image/jpeg" }]
          : [],
      });
      navigator.mediaSession.setActionHandler("play", () => void togglePlayPause());
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("nexttrack", () => void next());
      navigator.mediaSession.setActionHandler("previoustrack", () => void previous());
    } catch {
      // Optional progressive enhancement
    }
  }, [currentTrack, next, pause, previous, togglePlayPause]);

  // Stop public audio cleanly on unmount (e.g., navigating to /admin)
  useEffect(() => {
    const audio = audioRef.current;
    const abortController = abortRef.current;
    return () => {
      abortController?.abort();
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.load();
      }
    };
  }, []);

  const value = useMemo<PlayerContextValue>(
    () => ({
      queue,
      currentIndex,
      currentTrack,
      state,
      currentTime,
      duration,
      error,
      isSheetOpen,
      shuffle,
      repeatMode,
      volume,
      muted,
      loadTrack,
      playPlaylist,
      togglePlayPause,
      pause,
      seek,
      next,
      previous,
      retryCurrent,
      toggleShuffle,
      cycleRepeatMode,
      setVolume,
      toggleMute,
      openSheet,
      closeSheet,
      stopAndReset,
    }),
    [
      queue,
      currentIndex,
      currentTrack,
      state,
      currentTime,
      duration,
      error,
      isSheetOpen,
      shuffle,
      repeatMode,
      volume,
      muted,
      loadTrack,
      playPlaylist,
      togglePlayPause,
      pause,
      seek,
      next,
      previous,
      retryCurrent,
      toggleShuffle,
      cycleRepeatMode,
      setVolume,
      toggleMute,
      openSheet,
      closeSheet,
      stopAndReset,
    ],
  );

  return (
    <PlayerContext.Provider value={value}>
      <audio ref={audioRef} preload="none" playsInline className="hidden" />
      {children}
    </PlayerContext.Provider>
  );
}
