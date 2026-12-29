"use client";

import React, { useMemo } from "react";
import { RotateCcw, Search, X } from "lucide-react";
import {
  PUBLIC_COPY,
  normalizeSearchText,
  type PublicTrackDTO,
} from "@/shared/contracts";
import { MusicCard, MusicCardSkeleton } from "./MusicCard";
import { MusicCarousel } from "./MusicCarousel";

export interface DarkPlaylistSectionProps {
  tracks: PublicTrackDTO[];
  loading: boolean;
  error: string | null;
  showAll: boolean;
  searchQuery: string;
  currentTrackId: string | null;
  isPlaying: boolean;
  onRetry: () => void;
  onToggleShowAll: () => void;
  onSearchChange: (value: string) => void;
  onSelectTrack: (track: PublicTrackDTO) => void;
}

export function DarkPlaylistSection({
  tracks,
  loading,
  error,
  showAll,
  searchQuery,
  currentTrackId,
  isPlaying,
  onRetry,
  onToggleShowAll,
  onSearchChange,
  onSelectTrack,
}: DarkPlaylistSectionProps) {
  const normalizedQuery = normalizeSearchText(searchQuery);

  const filteredTracks = useMemo(() => {
    if (!normalizedQuery) return tracks;
    return tracks.filter((track) => {
      const haystack = `${track.title} ${track.artist} ${(track.artists ?? []).join(" ")} ${
        track.album ?? ""
      }`;
      return normalizeSearchText(haystack).includes(normalizedQuery);
    });
  }, [tracks, normalizedQuery]);

  const activeCount = showAll && normalizedQuery ? filteredTracks.length : tracks.length;

  return (
    <div
      data-testid="dark-playlist-section"
      className="mx-auto w-full max-w-[1360px] rounded-[20px] border border-white/[0.08] bg-[#121212] px-4 py-6 text-white shadow-[0_24px_64px_rgba(0,0,0,0.45)] sm:rounded-[24px] sm:px-7 sm:py-8 lg:px-9"
      style={{
        backgroundImage:
          "linear-gradient(180deg, rgba(30,75,60,0.28) 0%, rgba(18,18,18,0) 180px)",
      }}
    >
      {/* Header Row */}
      <div className="mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2
              id="secret-playlist-heading"
              tabIndex={-1}
              className="text-[22px] font-bold tracking-[-0.4px] text-white outline-none sm:text-[26px]"
            >
              {PUBLIC_COPY.PLAYLIST_HEADING}
            </h2>
            {!loading && !error && tracks.length > 0 ? (
              <span
                data-testid="playlist-count"
                className="rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[12px] font-medium text-[#d4d4d4]"
              >
                {activeCount} bài hát
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-[13px] leading-relaxed text-[#B3B3B3] sm:text-[14px]">
            {PUBLIC_COPY.PLAYLIST_SUBTITLE}
          </p>
        </div>

        {!loading && !error && tracks.length > 0 ? (
          <button
            type="button"
            onClick={onToggleShowAll}
            className="inline-flex min-h-[40px] w-fit shrink-0 items-center rounded-full px-3.5 py-1.5 text-[13px] font-semibold text-[#d4d4d4] transition-colors hover:bg-white/[0.08] hover:text-white"
          >
            {showAll ? PUBLIC_COPY.COLLAPSE_LIST : PUBLIC_COPY.SHOW_ALL}
          </button>
        ) : null}
      </div>

      {/* Search Bar in Show All mode */}
      {showAll && !loading && !error && tracks.length > 0 ? (
        <div className="mb-5 flex max-w-md items-center gap-2.5 rounded-full border border-white/10 bg-[#1e1e1e] px-4 py-2 transition-colors focus-within:border-white/30">
          <Search className="h-4 w-4 shrink-0 text-[#B3B3B3]" aria-hidden="true" />
          <label htmlFor="sp-playlist-search" className="sr-only">
            {PUBLIC_COPY.SEARCH_PLACEHOLDER}
          </label>
          <input
            id="sp-playlist-search"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder={PUBLIC_COPY.SEARCH_PLACEHOLDER}
            autoComplete="off"
            className="w-full min-w-0 border-0 bg-transparent py-1 text-[15px] text-white placeholder:text-[#8f8f8f] focus:outline-none sm:text-[14px]"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Xóa tìm kiếm"
              className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[#B3B3B3] hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Content States */}
      {loading && tracks.length === 0 ? (
        <div
          aria-busy="true"
          aria-label="Đang tải danh sách bài hát"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
        >
          {Array.from({ length: 6 }, (_, idx) => (
            <MusicCardSkeleton key={idx} />
          ))}
        </div>
      ) : error && tracks.length === 0 ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-[14px] border border-white/10 bg-[#181818] px-5 py-12 text-center"
        >
          <p className="text-[14px] font-medium text-white sm:text-[15px]">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#22c55e] px-5 py-2 text-[13px] font-semibold text-[#081a0f] transition hover:bg-[#34d36f]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Thử lại</span>
          </button>
        </div>
      ) : tracks.length === 0 ? (
        <div className="rounded-[14px] border border-white/10 bg-[#181818] px-5 py-12 text-center">
          <p className="text-[14px] text-[#B3B3B3]">{PUBLIC_COPY.EMPTY_PLAYLIST_V2}</p>
        </div>
      ) : showAll ? (
        filteredTracks.length === 0 ? (
          <div className="rounded-[14px] border border-white/10 bg-[#181818] px-5 py-12 text-center">
            <p className="text-[14px] text-[#B3B3B3]">{PUBLIC_COPY.SEARCH_EMPTY_V2}</p>
            <button
              type="button"
              onClick={() => onSearchChange("")}
              className="mt-3 inline-flex min-h-[40px] items-center rounded-full border border-white/15 px-4 py-1.5 text-[13px] font-medium text-white hover:bg-white/10"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div
            data-testid="playlist-grid"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
          >
            {filteredTracks.map((track) => (
              <MusicCard
                key={track.id}
                track={track}
                isCurrent={currentTrackId === track.id}
                isPlaying={isPlaying}
                onSelect={onSelectTrack}
              />
            ))}
          </div>
        )
      ) : (
        <MusicCarousel
          tracks={tracks}
          currentTrackId={currentTrackId}
          isPlaying={isPlaying}
          onSelectTrack={onSelectTrack}
        />
      )}
    </div>
  );
}
