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
} from "@/shared/contracts";
import {
  createQueueSnapshot,
  getNextQueueIndex,
  getPreviousQueueIndex,
  isClientPlaybackFresh,
  shouldRestoreSeekPosition,
} from "./player-engine";

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const ctx = useContext(PlayerContext);
  if (!ctx) {
    throw new Error("usePlayer must be used inside PlayerProvider");
  }
  return ctx;
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const selectionGenRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const activePlaybackRef = useRef<PlaybackDTO | null>(null);
  const retryCountForSelectionRef = useRef(0);
  const sheetTriggerRef = useRef<HTMLElement | null>(null);

  const [queue, setQueue] = useState<PublicTrackDTO[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number | null>(null);
  const [state, setState] = useState<PlayerPlaybackState>("idle");
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<PlayerErrorState | null>(null);
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const currentTrack =
    currentIndex !== null && currentIndex >= 0 && currentIndex < queue.length
      ? queue[currentIndex]
      : null;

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

      const generation = ++selectionGenRef.current;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      if (!options?.isRefreshRetry) {
        retryCountForSelectionRef.current = 0;
        setCurrentTime(0);
        setDuration(targetTrack.duration_seconds ?? 0);
      }

      setError(null);
      setState("loading");

      try {
        let playback = activePlaybackRef.current;
        const needsFetch =
          options?.isRefreshRetry ||
          !playback ||
          playback.track_id !== targetTrack.id ||
          !isClientPlaybackFresh(playback);

        if (needsFetch || !playback) {
          playback = await apiClient.getTrackPlayback(targetTrack.id, controller.signal);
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
        setDuration(playback.duration_seconds || targetTrack.duration_seconds || 0);

        audio.src = playback.url;
        audio.load();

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
            } else if (domErr?.name !== "AbortError") {
              setState("error");
              setError({
                code: "PLAY_FAILED",
                message: "Không thể phát bài hát này. Bạn có thể thử lại.",
                canRetry: true,
              });
            }
          }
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
    [],
  );

  const loadTrack = useCallback(
    async (track: PublicTrackDTO, queueSnapshot?: PublicTrackDTO[], autoPlay = true) => {
      const sourceList = queueSnapshot ?? (queue.length > 0 ? queue : [track]);
      const { snapshot, index } = createQueueSnapshot(sourceList, track);
      setQueue(snapshot);
      setCurrentIndex(index);
      await startTrackAtIndex(snapshot, index, autoPlay);
    },
    [queue, startTrackAtIndex],
  );

  const playPlaylist = useCallback(
    async (tracks: PublicTrackDTO[]) => {
      if (tracks.length === 0) return;
      const snapshot = [...tracks];
      setQueue(snapshot);
      setCurrentIndex(0);
      await startTrackAtIndex(snapshot, 0, true);
    },
    [startTrackAtIndex],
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
    if (!playback || playback.track_id !== currentTrack.id || !isClientPlaybackFresh(playback)) {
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

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds)) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || duration || seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [duration]);

  const next = useCallback(async () => {
    const nextIndex = getNextQueueIndex(currentIndex, queue.length);
    if (nextIndex === null) {
      setState("ended");
      return;
    }
    setCurrentIndex(nextIndex);
    await startTrackAtIndex(queue, nextIndex, true);
  }, [currentIndex, queue, startTrackAtIndex]);

  const previous = useCallback(async () => {
    const prevIndex = getPreviousQueueIndex(currentIndex, queue.length);
    if (prevIndex === null) return;
    setCurrentIndex(prevIndex);
    await startTrackAtIndex(queue, prevIndex, true);
  }, [currentIndex, queue, startTrackAtIndex]);

  const retryCurrent = useCallback(async () => {
    if (currentIndex === null || !queue[currentIndex]) return;
    await startTrackAtIndex(queue, currentIndex, true, {
      isRefreshRetry: true,
      resumeTime: audioRef.current?.currentTime ?? currentTime,
      expectedAssetId: activePlaybackRef.current?.asset_id ?? null,
    });
  }, [currentIndex, currentTime, queue, startTrackAtIndex]);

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
      const nextIdx = getNextQueueIndex(currentIndex, queue.length);
      if (nextIdx === null) {
        setState("ended");
        return;
      }
      setCurrentIndex(nextIdx);
      void startTrackAtIndex(queue, nextIdx, true);
    };
    const onAudioError = () => {
      // Refresh playback URL at most ONCE per user track selection
      if (
        currentIndex !== null &&
        queue[currentIndex] &&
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
  }, [currentIndex, queue, startTrackAtIndex]);

  // Progressive enhancement: Media Session API
  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentTrack) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: "Secret Playlist — 29.12.2026",
      });
      navigator.mediaSession.setActionHandler("play", () => void togglePlayPause());
      navigator.mediaSession.setActionHandler("pause", pause);
      navigator.mediaSession.setActionHandler("nexttrack", () => void next());
      navigator.mediaSession.setActionHandler("previoustrack", () => void previous());
    } catch {
      // MediaSession is optional progressive enhancement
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
      loadTrack,
      playPlaylist,
      togglePlayPause,
      pause,
      seek,
      next,
      previous,
      retryCurrent,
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
      loadTrack,
      playPlaylist,
      togglePlayPause,
      pause,
      seek,
      next,
      previous,
      retryCurrent,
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
