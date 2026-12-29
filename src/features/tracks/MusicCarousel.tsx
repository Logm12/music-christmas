"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PublicTrackDTO } from "@/shared/contracts";
import { MusicCard } from "./MusicCard";

export function MusicCarousel({
  tracks,
  currentTrackId,
  isPlaying,
  onSelectTrack,
}: {
  tracks: PublicTrackDTO[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onSelectTrack: (track: PublicTrackDTO) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const updateBounds = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setAtStart(el.scrollLeft <= 4);
    setAtEnd(maxScroll <= 4 || el.scrollLeft >= maxScroll - 4);
  }, []);

  useEffect(() => {
    updateBounds();
    const el = scrollerRef.current;
    if (!el) return;

    const onScroll = () => updateBounds();
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateBounds);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(updateBounds);
      observer.observe(el);
    }

    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", updateBounds);
      observer?.disconnect();
    };
  }, [tracks.length, updateBounds]);

  const scrollByPage = (direction: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = Math.max(240, Math.floor(el.clientWidth * 0.8));
    el.scrollBy({
      left: direction * distance,
      behavior: "smooth",
    });
  };

  return (
    <div className="relative group/carousel" data-testid="music-carousel">
      {/* Previous navigation button */}
      {!atStart ? (
        <button
          type="button"
          onClick={() => scrollByPage(-1)}
          aria-label="Cuộn về trước"
          className="absolute left-2 top-[38%] z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-[#181818]/90 text-white shadow-[0_6px_18px_rgba(0,0,0,0.55)] backdrop-blur-sm transition hover:scale-105 hover:bg-[#282828] sm:grid"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}

      {/* Next navigation button */}
      {!atEnd ? (
        <button
          type="button"
          onClick={() => scrollByPage(1)}
          aria-label="Cuộn tiếp theo"
          className="absolute right-2 top-[38%] z-20 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-[#181818]/90 text-white shadow-[0_6px_18px_rgba(0,0,0,0.55)] backdrop-blur-sm transition hover:scale-105 hover:bg-[#282828] sm:grid"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      ) : null}

      {/* Horizontally scrollable track row */}
      <div
        ref={scrollerRef}
        tabIndex={0}
        role="region"
        aria-label="Danh sách bài hát cuộn ngang"
        className="sp-no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 pt-1 sm:gap-4"
      >
        {tracks.map((track) => (
          <div
            key={track.id}
            className="w-[43%] shrink-0 snap-start sm:w-[30%] md:w-[27%] lg:w-[19%] xl:w-[15.6%]"
          >
            <MusicCard
              track={track}
              isCurrent={currentTrackId === track.id}
              isPlaying={isPlaying}
              onSelect={onSelectTrack}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
