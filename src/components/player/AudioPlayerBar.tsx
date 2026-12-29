"use client";

import React, { useEffect, useState } from "react";
import {
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  RotateCcw,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { FallbackCoverArt } from "@/components/playlist/FallbackCoverArt";
import { formatDuration } from "@/shared/contracts";
import { usePlayer } from "./PlayerProvider";

export function AudioPlayerBar() {
  const {
    currentTrack,
    state,
    currentTime,
    duration,
    error,
    shuffle,
    repeatMode,
    volume,
    muted,
    togglePlayPause,
    seek,
    next,
    previous,
    retryCurrent,
    toggleShuffle,
    cycleRepeatMode,
    setVolume,
    toggleMute,
  } = usePlayer();

  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [currentTrack?.id, currentTrack?.artworkUrl]);

  if (!currentTrack) return null;

  const isPlaying = state === "playing";
  const isBusy = state === "loading" || state === "waiting";
  const effectiveDuration =
    duration > 0 ? duration : (currentTrack.duration ?? currentTrack.duration_seconds ?? 0);
  const clampedCurrent = Math.min(currentTime, effectiveDuration > 0 ? effectiveDuration : currentTime);

  const repeatLabel =
    repeatMode === "one"
      ? "Chế độ lặp: một bài"
      : repeatMode === "all"
        ? "Chế độ lặp: tất cả"
        : "Chế độ lặp: tắt";

  const showArtwork = Boolean(currentTrack.artworkUrl) && !imgFailed;

  return (
    <div
      data-testid="audio-player-bar"
      role="region"
      aria-label="Trình phát nhạc"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#181818]/95 text-white shadow-[0_-10px_32px_rgba(0,0,0,0.48)] backdrop-blur-md pb-[var(--sp-safe-bottom)]"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-2 px-3 py-2.5 sm:px-5 md:grid-cols-[minmax(0,1fr)_minmax(280px,1.5fr)_minmax(0,1fr)] md:items-center md:gap-4 md:py-3">
        {/* Left: Artwork + Title + Artist */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-[#282828] md:h-12 md:w-12">
            {showArtwork ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentTrack.artworkUrl!}
                alt={currentTrack.title}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <FallbackCoverArt
                title={currentTrack.title}
                artist={currentTrack.artist}
                tone={currentTrack.cover_tone}
                compact
              />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p
              title={currentTrack.title}
              className="truncate text-[13px] font-semibold leading-snug text-white md:text-[14px]"
            >
              {currentTrack.title}
            </p>
            <p
              title={error ? error.message : currentTrack.artist}
              className={`truncate text-[11px] leading-snug md:text-[12px] ${
                error ? "text-amber-300" : "text-[#B3B3B3]"
              }`}
            >
              {error ? error.message : isBusy ? "Đang tải âm thanh…" : currentTrack.artist}
            </p>
          </div>

          {/* Mobile mute quick-toggle */}
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#B3B3B3] transition-colors hover:bg-white/10 hover:text-white md:hidden"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Center: Transport controls + Seek bar */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-2 sm:gap-3.5">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Phát ngẫu nhiên"
              aria-pressed={shuffle}
              className={`grid h-8 w-8 place-items-center rounded-full transition-colors ${
                shuffle
                  ? "text-[#22c55e] hover:text-[#4ade80]"
                  : "text-[#B3B3B3] hover:text-white"
              }`}
            >
              <Shuffle className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => void previous()}
              aria-label="Bài trước"
              className="grid h-8 w-8 place-items-center rounded-full text-[#d4d4d4] transition-colors hover:text-white"
            >
              <SkipBack className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>

            {error && error.canRetry ? (
              <button
                type="button"
                onClick={() => void retryCurrent()}
                aria-label="Thử phát lại"
                className="grid h-9 w-9 place-items-center rounded-full bg-[#22c55e] text-[#0b1f14] transition-transform hover:scale-105"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void togglePlayPause()}
                aria-label={isPlaying ? "Tạm dừng" : "Phát nhạc"}
                disabled={isBusy}
                className="grid h-9 w-9 place-items-center rounded-full bg-white text-[#121212] transition-transform hover:scale-105 disabled:opacity-60"
              >
                {isBusy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => void next()}
              aria-label="Bài tiếp theo"
              className="grid h-8 w-8 place-items-center rounded-full text-[#d4d4d4] transition-colors hover:text-white"
            >
              <SkipForward className="h-4 w-4 fill-current" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={cycleRepeatMode}
              aria-label={repeatLabel}
              aria-pressed={repeatMode !== "off"}
              data-repeat-mode={repeatMode}
              className={`grid h-8 w-8 place-items-center rounded-full transition-colors ${
                repeatMode !== "off"
                  ? "text-[#22c55e] hover:text-[#4ade80]"
                  : "text-[#B3B3B3] hover:text-white"
              }`}
            >
              {repeatMode === "one" ? (
                <Repeat1 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Repeat className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <div className="flex w-full max-w-[520px] items-center gap-2">
            <span className="w-9 text-right text-[10px] tabular-nums text-[#B3B3B3] sm:text-[11px]">
              {formatDuration(clampedCurrent)}
            </span>
            <input
              type="range"
              aria-label="Tua thời lượng bài hát"
              min={0}
              max={Math.max(1, Math.floor(effectiveDuration))}
              step={1}
              value={Math.min(Math.floor(clampedCurrent), Math.max(1, Math.floor(effectiveDuration)))}
              onChange={(event) => seek(Number(event.target.value))}
              disabled={effectiveDuration <= 0}
              className="h-1.5 w-full min-w-0 cursor-pointer appearance-none rounded-full bg-white/20 accent-[#22c55e] disabled:cursor-not-allowed disabled:opacity-40"
            />
            <span className="w-9 text-[10px] tabular-nums text-[#B3B3B3] sm:text-[11px]">
              {formatDuration(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Right: Volume + Mute (desktop/tablet) */}
        <div className="hidden items-center justify-end gap-2 md:flex">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? "Bật tiếng" : "Tắt tiếng"}
            className="grid h-8 w-8 place-items-center rounded-full text-[#B3B3B3] transition-colors hover:bg-white/10 hover:text-white"
          >
            {muted || volume === 0 ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <input
            type="range"
            aria-label="Âm lượng"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(event) => setVolume(Number(event.target.value))}
            className="h-1.5 w-24 cursor-pointer appearance-none rounded-full bg-white/20 accent-[#22c55e] lg:w-28"
          />
        </div>
      </div>
    </div>
  );
}
