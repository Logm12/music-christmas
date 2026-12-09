"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Headphones, Play, Plus, RotateCcw, Search } from "lucide-react";
import { usePlayer } from "@/components/player/PlayerProvider";
import { Button } from "@/components/ui/Button";
import { VinylArt } from "@/components/ui/VinylArt";
import {
  EVENT_DEFAULTS,
  PUBLIC_COPY,
  formatDuration,
  normalizeSearchText,
  type PublicPlaylistDTO,
  type PublicTrackDTO,
} from "@/shared/contracts";

const COVER_BG: Record<PublicTrackDTO["cover_tone"], string> = {
  a: "bg-[#315946]",
  b: "bg-[#923a42]",
  c: "bg-[#52646b]",
};

export function PlaylistView({
  initialData,
  loadError,
}: {
  initialData: PublicPlaylistDTO | null;
  loadError: string | null;
}) {
  const { currentTrack, state, loadTrack, playPlaylist } = usePlayer();
  const [searchTerm, setSearchTerm] = useState("");
  const [data, setData] = useState<PublicPlaylistDTO | null>(initialData);
  const [errorMsg, setErrorMsg] = useState<string | null>(loadError);
  const [reloading, setReloading] = useState(false);

  const normalizedQuery = normalizeSearchText(searchTerm);
  const tracks = useMemo(() => data?.tracks ?? [], [data]);
  const event = data?.event;

  const filteredTracks = useMemo(() => {
    if (!normalizedQuery) return tracks;
    return tracks.filter((track) =>
      normalizeSearchText(`${track.title} ${track.artist} ${track.version_label ?? ""}`).includes(
        normalizedQuery,
      ),
    );
  }, [tracks, normalizedQuery]);

  const handleRetryLoad = async () => {
    setReloading(true);
    setErrorMsg(null);
    try {
      const response = await fetch("/api/playlist", { cache: "no-store" });
      if (!response.ok) {
        throw new Error(PUBLIC_COPY.PLAYLIST_LOAD_ERROR);
      }
      const nextData = (await response.json()) as PublicPlaylistDTO;
      setData(nextData);
    } catch {
      setErrorMsg(PUBLIC_COPY.PLAYLIST_LOAD_ERROR);
    } finally {
      setReloading(false);
    }
  };

  const playlistEnabled = event?.playlist_enabled ?? true;
  const acceptingRequests = event?.accepting_requests ?? true;
  const canPlay = !errorMsg && playlistEnabled && tracks.length > 0;

  return (
    <section aria-label="Playlist của đêm nhạc">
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
          <VinylArt size="hero" spinning={state === "playing"} />
        </div>

        <div className="absolute bottom-3.5 left-5 right-5 flex justify-between gap-2 text-[8px] tracking-[1.3px] text-[#c1cdb8]">
          <span>MÓN QUÀ TỪ KHÁN GIẢ</span>
          <span>VOL. 2026</span>
        </div>
      </div>

      <div className="px-4 pt-5 sm:px-5">
        <div className="mb-6 flex gap-2">
          <Link
            href="/gui-bai"
            className="sp-touch-target inline-flex min-h-[45px] flex-1 items-center justify-center gap-2 rounded-[8px] bg-[var(--sp-action)] px-3 py-2.5 text-[12px] font-semibold text-[var(--sp-action-ink)] hover:opacity-95"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Gửi bài hát của bạn</span>
          </Link>

          <Button
            variant="soft"
            disabled={!canPlay}
            onClick={() => void playPlaylist(tracks)}
            aria-label="Phát playlist"
            className="px-4 text-[12px]"
          >
            <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Nghe</span>
          </Button>
        </div>

        {!acceptingRequests ? (
          <div className="mb-4 rounded-[8px] border border-[var(--sp-line)] bg-[var(--sp-muted)] px-3.5 py-2.5 text-[12px] text-[var(--sp-secondary)]">
            {PUBLIC_COPY.SUBMISSIONS_CLOSED}
          </div>
        ) : null}

        {errorMsg ? (
          <div
            role="alert"
            className="rounded-[10px] border border-[var(--sp-red)]/35 bg-[var(--sp-muted)] p-4 text-center"
          >
            <p className="text-[13px] font-medium text-[var(--sp-ink)]">{errorMsg}</p>
            <Button
              variant="soft"
              onClick={() => void handleRetryLoad()}
              disabled={reloading}
              className="mt-3"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{reloading ? "Đang tải lại…" : "Thử tải lại"}</span>
            </Button>
          </div>
        ) : !playlistEnabled ? (
          <div className="rounded-[10px] border border-[var(--sp-line)] bg-[var(--sp-muted)] p-5 text-center">
            <p className="text-[14px] font-semibold text-[var(--sp-ink)]">
              {PUBLIC_COPY.PLAYLIST_CLOSED}
            </p>
            <p className="mt-1.5 text-[12px] text-[var(--sp-secondary)]">
              {acceptingRequests
                ? "Bạn vẫn có thể gửi bài hát yêu thích cho đêm nhạc."
                : "Vui lòng quay lại sau khi BTC mở lại danh sách nghe."}
            </p>
          </div>
        ) : tracks.length === 0 ? (
          <div className="rounded-[10px] border border-[var(--sp-line)] bg-[var(--sp-muted)] p-5 text-center">
            <p className="text-[13px] leading-relaxed text-[var(--sp-ink)]">
              {PUBLIC_COPY.EMPTY_PLAYLIST}
            </p>
            <Link
              href="/gui-bai"
              className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[var(--sp-action)] px-4 py-2 text-[12px] font-semibold text-[var(--sp-action-ink)]"
            >
              Gửi bài hát ngay
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold tracking-[-0.3px] text-[var(--sp-ink)]">
                Playlist của chúng mình
              </h2>
              <span className="text-[11px] text-[var(--sp-secondary)]">
                {tracks.length} bài
              </span>
            </div>

            <div className="mb-2.5 flex min-h-[42px] items-center gap-2.5 rounded-[7px] bg-[var(--sp-muted)] px-3">
              <Search className="h-4 w-4 shrink-0 text-[var(--sp-secondary)]" aria-hidden="true" />
              <label htmlFor="sp-search-input" className="sr-only">
                Tìm bài hát hoặc nghệ sĩ
              </label>
              <input
                id="sp-search-input"
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Tìm bài hát, nghệ sĩ…"
                autoComplete="off"
                className="w-full min-w-0 border-0 bg-transparent py-2.5 text-[16px] text-[var(--sp-ink)] placeholder:text-[var(--sp-secondary)] sm:text-[13px]"
              />
            </div>

            {filteredTracks.length === 0 ? (
              <div className="py-5 text-[12px] text-[var(--sp-secondary)]">
                {PUBLIC_COPY.SEARCH_EMPTY}{" "}
                <Link href="/gui-bai" className="font-semibold text-[var(--sp-ink)] underline">
                  Gửi bài cho BTC
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--sp-line)]">
                {filteredTracks.map((track) => {
                  const isCurrent = currentTrack?.id === track.id;
                  return (
                    <li
                      key={track.id}
                      className="flex min-h-[78px] items-center gap-3 py-2"
                    >
                      <div
                        aria-hidden="true"
                        className={`relative grid h-[47px] w-[43px] shrink-0 place-items-center overflow-hidden rounded-[5px] text-[22px] text-[#f5e8cf] sp-serif ${COVER_BG[track.cover_tone]}`}
                      >
                        <span className="pointer-events-none absolute inset-[5px] border border-[#e3d3a7]/25" />
                        {track.cover_mark}
                      </div>

                      <div className="min-w-0 flex-1">
                        <strong className="block break-words text-[13px] font-semibold leading-snug text-[var(--sp-ink)]">
                          {track.title}
                        </strong>
                        <small className="mt-0.5 block text-[11px] leading-snug text-[var(--sp-secondary)]">
                          {track.artist}
                          {track.version_label ? ` · ${track.version_label}` : ""}
                          {track.duration_seconds ? ` · ${formatDuration(track.duration_seconds)}` : ""}
                        </small>
                        <small className="mt-0.5 block text-[10px] font-medium text-[var(--sp-red)]">
                          {track.selection_count} lượt chọn
                        </small>
                      </div>

                      <button
                        type="button"
                        onClick={() => void loadTrack(track, tracks, true)}
                        aria-label={`Phát bài ${track.title}`}
                        className={[
                          "sp-touch-target grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full transition-colors",
                          isCurrent
                            ? "bg-[var(--sp-action)] text-[var(--sp-action-ink)]"
                            : "bg-transparent text-[var(--sp-ink)] hover:bg-[var(--sp-muted)]",
                        ].join(" ")}
                      >
                        <Play className="h-[18px] w-[18px]" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        <div className="flex items-center justify-center gap-2.5 py-5 text-[var(--sp-secondary)]">
          <Headphones className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
          <p className="text-[11px] leading-relaxed">
            {event?.intro_text ?? EVENT_DEFAULTS.INTRO}
          </p>
        </div>
      </div>
    </section>
  );
}
