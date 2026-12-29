"use client";

import React, { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { FallbackCoverArt } from "@/components/playlist/FallbackCoverArt";
import { PUBLIC_COPY, type PublicTrackDTO } from "@/shared/contracts";

export interface MusicCardProps {
  track: PublicTrackDTO;
  isCurrent: boolean;
  isPlaying: boolean;
  onSelect: (track: PublicTrackDTO) => void;
  className?: string;
}

export function MusicCard({
  track,
  isCurrent,
  isPlaying,
  onSelect,
  className = "",
}: MusicCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [track.artworkUrl]);

  const playable = typeof track.playable === "boolean" ? track.playable : Boolean(track.audioUrl);
  const showArtwork = Boolean(track.artworkUrl) && !imgFailed;
  const activePlaying = isCurrent && isPlaying;
  const artistText =
    track.artists && track.artists.length > 0 ? track.artists.join(", ") : track.artist;

  const handleActivate = () => {
    if (!playable) return;
    onSelect(track);
  };

  return (
    <article
      data-testid="music-card"
      data-track-id={track.id}
      data-playable={playable ? "true" : "false"}
      data-active={isCurrent ? "true" : "false"}
      onClick={playable ? handleActivate : undefined}
      className={[
        "group relative flex h-full flex-col rounded-[12px] bg-[#181818] p-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#282828] sm:p-3.5",
        playable ? "cursor-pointer" : "",
        isCurrent ? "ring-1 ring-[#22c55e]/60 bg-[#222222]" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {/* Square 1:1 Artwork */}
      <div className="relative aspect-square w-full overflow-hidden rounded-[8px] bg-[#242424] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
        {showArtwork ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={track.artworkUrl!}
            alt={track.title}
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <FallbackCoverArt
            title={track.title}
            artist={artistText}
            tone={track.cover_tone}
          />
        )}

        {/* Active playback equalizer indicator */}
        {isCurrent ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-2.5 top-2.5 z-10 flex items-end gap-[2px] rounded-full bg-black/70 px-2 py-1.5 backdrop-blur-sm"
          >
            <span
              className={`h-2.5 w-[2.5px] rounded-full bg-[#22c55e] ${activePlaying ? "sp-eq-bar" : ""}`}
            />
            <span
              className={`h-2.5 w-[2.5px] rounded-full bg-[#22c55e] ${activePlaying ? "sp-eq-bar" : ""}`}
            />
            <span
              className={`h-2.5 w-[2.5px] rounded-full bg-[#22c55e] ${activePlaying ? "sp-eq-bar" : ""}`}
            />
          </span>
        ) : null}

        {/* Play / Pause circular button */}
        {playable ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              handleActivate();
            }}
            aria-label={activePlaying ? `Tạm dừng ${track.title}` : `Phát ${track.title}`}
            className={[
              "absolute bottom-2 right-2 z-20 grid h-10 w-10 place-items-center rounded-full bg-[#22c55e] text-[#081a0f] shadow-[0_8px_20px_rgba(0,0,0,0.5)] transition-all duration-200 hover:scale-105 hover:bg-[#34d36f] focus-visible:opacity-100 focus-visible:translate-y-0 sm:bottom-2.5 sm:right-2.5 sm:h-11 sm:w-11",
              isCurrent
                ? "translate-y-0 opacity-100"
                : "translate-y-0 opacity-100 [@media(hover:hover)_and_(pointer:fine)]:translate-y-2 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100",
            ].join(" ")}
          >
            {activePlaying ? (
              <Pause className="h-4.5 w-4.5 fill-current sm:h-5 sm:w-5" aria-hidden="true" />
            ) : (
              <Play className="ml-0.5 h-4.5 w-4.5 fill-current sm:h-5 sm:w-5" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {/* Song Title & Artist */}
      <div className="mt-3 flex flex-1 flex-col gap-1">
        <h3
          title={track.title}
          className={`line-clamp-2 break-words text-[13.5px] font-semibold leading-snug sm:text-[14.5px] ${
            isCurrent ? "text-[#4ade80]" : "text-white"
          }`}
        >
          {track.title}
        </h3>
        <p
          title={artistText}
          className="line-clamp-2 break-words text-[12px] leading-snug text-[#B3B3B3] sm:text-[13px]"
        >
          {artistText}
        </p>
        {!playable ? (
          <span
            aria-label={PUBLIC_COPY.MISSING_AUDIO_BADGE}
            className="mt-auto inline-flex w-fit items-center rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] font-medium text-[#a3a3a3]"
          >
            {PUBLIC_COPY.MISSING_AUDIO_BADGE}
          </span>
        ) : null}
      </div>
    </article>
  );
}

export function MusicCardSkeleton({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex flex-col rounded-[12px] bg-[#181818] p-3 sm:p-3.5 ${className}`}
    >
      <div className="aspect-square w-full animate-pulse rounded-[8px] bg-[#2a2a2a]" />
      <div className="mt-3 h-4 w-4/5 animate-pulse rounded bg-[#2a2a2a]" />
      <div className="mt-2 h-3.5 w-3/5 animate-pulse rounded bg-[#242424]" />
    </div>
  );
}
