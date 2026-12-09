"use client";

import React from "react";
import { Disc3, Loader2, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { usePlayer } from "./PlayerProvider";

export function MiniPlayer() {
  const {
    currentTrack,
    state,
    error,
    togglePlayPause,
    next,
    retryCurrent,
    openSheet,
  } = usePlayer();

  if (!currentTrack) return null;

  const isPlaying = state === "playing";
  const isBusy = state === "loading" || state === "waiting";

  return (
    <div
      data-testid="mini-player"
      className="sticky bottom-0 z-20 border-t border-[var(--sp-line)] bg-[var(--sp-muted)] px-3 py-2 pb-[calc(8px+var(--sp-safe-bottom))]"
    >
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={(event) => openSheet(event.currentTarget)}
          aria-label={`Mở trình phát đầy đủ: ${currentTrack.title}`}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md p-1 text-left"
        >
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[5px] bg-[#a02d39] text-[#f9e8c8]"
          >
            <Disc3 className={`h-5 w-5 ${isPlaying ? "sp-vinyl-spinning" : ""}`} />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block truncate text-[12px] font-semibold text-[var(--sp-ink)]">
              {currentTrack.title}
            </strong>
            <small className="block truncate text-[11px] text-[var(--sp-secondary)]">
              {error
                ? error.message
                : isBusy
                  ? "Đang tải âm thanh…"
                  : currentTrack.artist}
            </small>
          </span>
        </button>

        {error && error.canRetry ? (
          <button
            type="button"
            onClick={() => void retryCurrent()}
            aria-label="Thử phát lại"
            className="sp-touch-target grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--sp-action)] text-[var(--sp-action-ink)]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void togglePlayPause()}
            aria-label={isPlaying ? "Tạm dừng" : "Phát nhạc"}
            disabled={isBusy}
            className="sp-touch-target grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--sp-ink)] disabled:opacity-50"
          >
            {isBusy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-5 w-5" />
            ) : (
              <Play className="h-5 w-5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => void next()}
          aria-label="Bài kế tiếp"
          className="sp-touch-target grid h-11 w-11 shrink-0 place-items-center rounded-full text-[var(--sp-ink)]"
        >
          <SkipForward className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
