"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Headphones, Music2 } from "lucide-react";
import { usePlayer } from "@/components/player/PlayerProvider";
import { PublicHeader } from "@/components/ui/PublicHeader";
import { VinylArt } from "@/components/ui/VinylArt";
import {
  EVENT_DEFAULTS,
  GOOGLE_SHEETS_DEFAULTS,
  PUBLIC_COPY,
  type PublicPlaylistDTO,
  type PublicTrackDTO,
} from "@/shared/contracts";
import { DarkPlaylistSection } from "./DarkPlaylistSection";

export function PlaylistView() {
  const { currentTrack, state, loadTrack } = usePlayer();
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpenedOnce, setHasOpenedOnce] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [data, setData] = useState<PublicPlaylistDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchedOnceRef = useRef(false);
  const playlistWrapperRef = useRef<HTMLDivElement>(null);

  const tracks = useMemo(() => data?.tracks ?? [], [data]);
  const event = data?.event;
  const isPlaying = state === "playing";

  const fetchPlaylist = useCallback(async (isBackgroundRefresh = false) => {
    if (!isBackgroundRefresh) {
      setLoading(true);
      setErrorMsg(null);
    }

    try {
      const response = await fetch("/api/playlist", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(PUBLIC_COPY.PLAYLIST_ERROR_V2);
      }
      const nextData = (await response.json()) as PublicPlaylistDTO;
      if (!nextData || !Array.isArray(nextData.tracks)) {
        throw new Error(PUBLIC_COPY.PLAYLIST_ERROR_V2);
      }
      setData(nextData);
      setErrorMsg(null);
      fetchedOnceRef.current = true;
    } catch {
      if (!isBackgroundRefresh && !fetchedOnceRef.current) {
        setErrorMsg(PUBLIC_COPY.PLAYLIST_ERROR_V2);
      }
    } finally {
      if (!isBackgroundRefresh) {
        setLoading(false);
      }
    }
  }, []);

  // Periodic background refresh every 90 seconds while expanded (never resets playback or UI state)
  useEffect(() => {
    if (!hasOpenedOnce || !isOpen) return;
    const interval = window.setInterval(() => {
      void fetchPlaylist(true);
    }, GOOGLE_SHEETS_DEFAULTS.REFRESH_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [fetchPlaylist, hasOpenedOnce, isOpen]);

  const handleToggleOpen = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (nextOpen) {
      setHasOpenedOnce(true);
      if (!fetchedOnceRef.current && !loading) {
        void fetchPlaylist(false);
      }

      window.setTimeout(() => {
        playlistWrapperRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 120);
    }
  };

  const handleSelectTrack = useCallback(
    (track: PublicTrackDTO) => {
      void loadTrack(track, tracks, true);
    },
    [loadTrack, tracks],
  );

  return (
    <section aria-label="Playlist của đêm nhạc" className="w-full">
      {/* Preserved narrow centered homepage card (Header + Hero + Unified CTA) */}
      <div
        className={`mx-auto flex w-full max-w-[440px] flex-col overflow-hidden bg-[var(--sp-paper)] ${
          isOpen
            ? "sm:rounded-[24px] sm:border sm:border-[var(--sp-line)] sm:shadow-[0_12px_44px_var(--sp-shadow)]"
            : "sm:rounded-t-[24px] sm:border-x sm:border-t sm:border-[var(--sp-line)]"
        }`}
      >
        <PublicHeader dateLabel={event?.event_date_label ?? EVENT_DEFAULTS.SHORT_DATE} />

        {/* Approved Christmas Evergreen Hero Card */}
        <div className="relative mx-3 min-h-[262px] overflow-hidden rounded-[12px] bg-[#123b30] px-5 pb-10 pt-5 text-[#f6e9cf] sm:mx-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[7px] rounded-[7px] border border-[#c7ad74]/20"
          />
          <div className="relative z-10 w-[64%]">
            <p className="text-[9px] font-semibold tracking-[1.8px] text-[#dcc28b]">
              {EVENT_DEFAULTS.EYEBROW}
            </p>
            <h1 className="sp-serif my-3.5 text-[42px] font-normal leading-[0.98] tracking-[-1.8px] sm:text-[48px]">
              Secret
              <br />
              <em className="text-[#e1bf7b]">Playlist.</em>
            </h1>
            <p className="text-[12px] leading-relaxed text-[#d6dfd0]">
              Một bài hát cho
              <br />
              năm 2026 của bạn.
            </p>
          </div>

          <div className="absolute -right-6 top-[56px]">
            <VinylArt size="hero" spinning={isPlaying} />
          </div>

          <div className="absolute bottom-3.5 left-5 right-5 flex justify-between gap-2 text-[8px] tracking-[1.3px] text-[#c1cdb8]">
            <span>MÓN QUÀ TỪ KHÁN GIẢ</span>
            <span>VOL. 2026</span>
          </div>
        </div>

        {/* Replaced section: ONE unified primary CTA */}
        <div className="px-4 pb-5 pt-5 sm:px-5">
          <button
            type="button"
            onClick={handleToggleOpen}
            aria-expanded={isOpen}
            aria-controls="secret-playlist-panel"
            className="sp-touch-target inline-flex min-h-[56px] w-full items-center justify-center gap-3 rounded-[10px] bg-[var(--sp-action)] px-5 py-3.5 text-[15px] font-semibold tracking-[-0.1px] text-[var(--sp-action-ink)] shadow-[0_6px_18px_rgba(18,59,48,0.16)] transition-all duration-200 hover:opacity-95 active:scale-[0.99] sm:min-h-[60px] sm:text-[16px]"
          >
            <Music2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{isOpen ? PUBLIC_COPY.CTA_COLLAPSE : PUBLIC_COPY.CTA_OPEN}</span>
            <ChevronDown
              className={`h-5 w-5 shrink-0 transition-transform duration-300 ${
                isOpen ? "rotate-180" : "rotate-0"
              }`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Inline wide dark playlist reveal section */}
      <div
        id="secret-playlist-panel"
        ref={playlistWrapperRef}
        data-open={isOpen ? "true" : "false"}
        aria-hidden={!isOpen}
        className="sp-reveal-panel w-full scroll-mt-4"
      >
        <div
          className="sp-reveal-inner"
          style={{ visibility: isOpen ? "visible" : "hidden" }}
        >
          {hasOpenedOnce ? (
            <div className="px-3 pt-5 sm:px-4 sm:pt-7">
              <DarkPlaylistSection
                tracks={tracks}
                loading={loading}
                error={errorMsg}
                showAll={showAll}
                searchQuery={searchQuery}
                currentTrackId={currentTrack?.id ?? null}
                isPlaying={isPlaying}
                onRetry={() => void fetchPlaylist(false)}
                onToggleShowAll={() => setShowAll((prev) => !prev)}
                onSearchChange={setSearchQuery}
                onSelectTrack={handleSelectTrack}
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Preserved Intro & Footer inside the original column */}
      <div
        className={`mx-auto w-full max-w-[440px] bg-[var(--sp-paper)] px-4 sm:px-5 ${
          isOpen
            ? "mt-4 sm:rounded-[20px] sm:border sm:border-[var(--sp-line)] sm:shadow-[0_8px_28px_var(--sp-shadow)]"
            : "mt-0 sm:rounded-b-[24px] sm:border-x sm:border-b sm:border-[var(--sp-line)] sm:shadow-[0_12px_44px_var(--sp-shadow)]"
        }`}
      >
        <div className="flex items-center justify-center gap-2.5 py-4 text-[var(--sp-secondary)]">
          <Headphones className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <p className="text-[11px] leading-relaxed">
            {event?.intro_text ?? EVENT_DEFAULTS.INTRO}
          </p>
        </div>
        <footer className="pb-6 pt-1 text-center text-[9px] tracking-[1.7px] text-[var(--sp-secondary)]">
          MỘT ĐÊM NHẠC · NHIỀU CÂU CHUYỆN
        </footer>
      </div>
    </section>
  );
}
