"use client";

import React from "react";
import { ChevronDown, Loader2, Pause, Play, RotateCcw, SkipBack, SkipForward } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { VinylArt } from "@/components/ui/VinylArt";
import { formatDuration } from "@/shared/contracts";
import { usePlayer } from "./PlayerProvider";

export function FullPlayerSheet() {
  const {
    currentTrack,
    state,
    currentTime,
    duration,
    error,
    isSheetOpen,
    closeSheet,
    togglePlayPause,
    seek,
    next,
    previous,
    retryCurrent,
  } = usePlayer();

  if (!currentTrack) return null;

  const isPlaying = state === "playing";
  const isBusy = state === "loading" || state === "waiting";
  const effectiveDuration = duration > 0 ? duration : currentTrack.duration_seconds ?? 0;

  return (
    <Dialog
      open={isSheetOpen}
      onClose={closeSheet}
      ariaLabel={`Trình phát đầy đủ: ${currentTrack.title}`}
    >
      <div className="mb-6 flex items-center justify-between text-[10px] font-bold tracking-[1.5px] text-[var(--sp-secondary)]">
        <span>SECRET PLAYLIST</span>
        <button
          type="button"
          onClick={closeSheet}
          aria-label="Đóng trình phát"
          className="sp-touch-target grid h-11 w-11 place-items-center rounded-full text-[var(--sp-ink)]"
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      <div className="mx-auto mb-7">
        <VinylArt size="sheet" spinning={isPlaying} showRibbon={false} />
      </div>

      <div className="text-left">
        <h3 className="sp-serif break-words text-[25px] font-normal leading-tight text-[var(--sp-ink)]">
          {currentTrack.title}
        </h3>
        <p className="mt-1.5 text-[13px] text-[var(--sp-secondary)]">
          {currentTrack.artist}
          {currentTrack.version_label ? ` · ${currentTrack.version_label}` : ""}
        </p>
      </div>

      <div className="mt-6">
        <label htmlFor="sp-seek-slider" className="sr-only">
          Tua thời lượng bài hát
        </label>
        <input
          id="sp-seek-slider"
          type="range"
          min={0}
          max={Math.max(1, Math.floor(effectiveDuration))}
          value={Math.min(Math.floor(currentTime), Math.max(1, Math.floor(effectiveDuration)))}
          onChange={(event) => seek(Number(event.target.value))}
          disabled={effectiveDuration <= 0}
          className="h-2 w-full cursor-pointer accent-[var(--sp-action)]"
        />
        <div className="mt-2 flex justify-between text-[11px] tabular-nums text-[var(--sp-secondary)]">
          <span>{formatDuration(currentTime)}</span>
          <span>{formatDuration(effectiveDuration)}</span>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="mt-3 rounded-[8px] border border-[var(--sp-red)]/40 bg-[var(--sp-muted)] px-3 py-2 text-[12px] text-[var(--sp-red)]"
        >
          {error.message}
        </div>
      ) : null}

      <div className="mt-5 flex items-center justify-center gap-6">
        <button
          type="button"
          onClick={() => void previous()}
          aria-label="Bài trước"
          className="sp-touch-target grid h-12 w-12 place-items-center rounded-full text-[var(--sp-ink)]"
        >
          <SkipBack className="h-5 w-5" />
        </button>

        {error && error.canRetry ? (
          <button
            type="button"
            onClick={() => void retryCurrent()}
            aria-label="Thử phát lại"
            className="grid h-[62px] w-[62px] place-items-center rounded-full bg-[var(--sp-action)] text-[var(--sp-action-ink)]"
          >
            <RotateCcw className="h-6 w-6" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void togglePlayPause()}
            aria-label={isPlaying ? "Tạm dừng" : "Phát nhạc"}
            disabled={isBusy}
            className="grid h-[62px] w-[62px] place-items-center rounded-full bg-[var(--sp-action)] text-[var(--sp-action-ink)] disabled:opacity-60"
          >
            {isBusy ? (
              <Loader2 className="h-6 w-6 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => void next()}
          aria-label="Bài tiếp theo"
          className="sp-touch-target grid h-12 w-12 place-items-center rounded-full text-[var(--sp-ink)]"
        >
          <SkipForward className="h-5 w-5" />
        </button>
      </div>
    </Dialog>
  );
}
