import { describe, expect, it, vi } from "vitest";
import {
  scoreMetadataCandidate,
  selectBestItunesCandidate,
  upgradeItunesArtworkUrl,
} from "@/server/catalog/metadata.service";
import { resolveAuthorizedAudio } from "@/server/catalog/audio-library.service";
import {
  buildShuffleOrder,
  findFirstPlayableIndex,
  getNextPlayableIndex,
  getPreviousPlayableIndex,
} from "@/components/player/player-engine";
import { isValidPublicPlaylistDTO } from "@/server/catalog/playlist.service";
import type { PublicTrackDTO } from "@/shared/contracts";

function makeTrack(id: string, playable: boolean): PublicTrackDTO {
  return {
    id,
    title: `Song ${id}`,
    artist: "Artist",
    artists: ["Artist"],
    album: null,
    artworkUrl: null,
    audioUrl: playable ? `https://authorized.example/${id}.mp3` : null,
    duration: 180,
    playable,
    version_label: null,
    selection_count: 1,
    duration_seconds: 180,
    sort_order: 1,
    published_at: "2026-12-20T00:00:00.000Z",
    cover_tone: "a",
    cover_mark: "01",
  };
}

describe("Metadata Matching, Fallback & Player Queue Engine", () => {
  it("scores high-confidence iTunes match, prefers original over remix, and never copies previewUrl", () => {
    const best = selectBestItunesCandidate(
      { title: "Midnight City", artists: ["M83"] },
      [
        {
          trackId: 1,
          kind: "song",
          trackName: "Midnight City (Eric Prydz Private Remix)",
          artistName: "M83",
          collectionName: "Midnight City",
          artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/x/100x100bb.jpg",
          trackTimeMillis: 360000,
        },
        {
          trackId: 2,
          kind: "song",
          trackName: "Midnight City",
          artistName: "M83",
          collectionName: "Hurry Up, We're Dreaming",
          artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/y/100x100bb.jpg",
          trackTimeMillis: 243000,
        },
      ],
    );

    expect(best).not.toBeNull();
    expect(best?.providerId).toBe("itunes:2");
    expect(best?.title).toBe("Midnight City");
    expect(best?.artworkUrl).toBe("https://is1-ssl.mzstatic.com/image/thumb/y/600x600bb.jpg");
    expect(best?.durationSeconds).toBe(243);
    expect("previewUrl" in (best ?? {})).toBe(false);
    expect("audioUrl" in (best ?? {})).toBe(false);
  });

  it("rejects ambiguous title-only and unrelated metadata results", () => {
    expect(
      scoreMetadataCandidate(
        { title: "Đưa Em Về Nhà", artists: [] },
        { trackId: 9, trackName: "Đưa Em Về Nhà", artistName: "Anyone" },
      ),
    ).toBe(0);

    expect(
      scoreMetadataCandidate(
        { title: "Phải lớn rồi", artists: ["Orange"] },
        { trackId: 10, trackName: "Completely Different Song", artistName: "Other Artist" },
      ),
    ).toBe(0);

    expect(upgradeItunesArtworkUrl("http://insecure.example/100x100bb.jpg")).toBeNull();
  });

  it("resolves authorized audio map and marks missing tracks unplayable", () => {
    const missing = resolveAuthorizedAudio("sp-nonexistent", { audioMap: {} });
    expect(missing.playable).toBe(false);
    expect(missing.audioUrl).toBeNull();

    const mapped = resolveAuthorizedAudio("sp-test-song", {
      audioMap: {
        "sp-test-song": {
          audioUrl: "https://cdn.example/sp-test-song.mp3",
          durationSeconds: 205,
        },
      },
    });
    expect(mapped.playable).toBe(true);
    expect(mapped.audioUrl).toBe("https://cdn.example/sp-test-song.mp3");
    expect(mapped.durationSeconds).toBe(205);
  });

  it("skips unplayable tracks on next/previous and guards against infinite loops when none are playable", () => {
    const queue = [makeTrack("a", true), makeTrack("b", false), makeTrack("c", true)];
    expect(findFirstPlayableIndex(queue)).toBe(0);
    expect(
      getNextPlayableIndex({
        queue,
        currentIndex: 0,
        repeatMode: "off",
        shuffle: false,
        shuffleOrder: [0, 1, 2],
      }),
    ).toBe(2);
    expect(
      getNextPlayableIndex({
        queue,
        currentIndex: 2,
        repeatMode: "off",
        shuffle: false,
        shuffleOrder: [0, 1, 2],
      }),
    ).toBeNull();
    expect(
      getNextPlayableIndex({
        queue,
        currentIndex: 2,
        repeatMode: "all",
        shuffle: false,
        shuffleOrder: [0, 1, 2],
      }),
    ).toBe(0);
    expect(
      getNextPlayableIndex({
        queue,
        currentIndex: 2,
        repeatMode: "one",
        shuffle: false,
        shuffleOrder: [0, 1, 2],
        automatic: true,
      }),
    ).toBe(2);
    expect(
      getPreviousPlayableIndex({
        queue,
        currentIndex: 2,
        repeatMode: "off",
        shuffle: false,
        shuffleOrder: [0, 1, 2],
      }),
    ).toBe(0);

    const allUnplayable = [makeTrack("x", false), makeTrack("y", false)];
    expect(findFirstPlayableIndex(allUnplayable)).toBeNull();
    expect(
      getNextPlayableIndex({
        queue: allUnplayable,
        currentIndex: 0,
        repeatMode: "all",
        shuffle: false,
        shuffleOrder: [0, 1],
      }),
    ).toBeNull();
  });

  it("builds deterministic shuffle order anchored on active track", () => {
    const rng = vi.fn(() => 0.42);
    const order = buildShuffleOrder(5, 2, rng);
    expect(order).toHaveLength(5);
    expect(order[0]).toBe(2);
    expect(new Set(order)).toEqual(new Set([0, 1, 2, 3, 4]));
  });

  it("validates public playlist cache shape strictly", () => {
    expect(isValidPublicPlaylistDTO(null)).toBe(false);
    expect(isValidPublicPlaylistDTO({ tracks: "bad" })).toBe(false);
    expect(
      isValidPublicPlaylistDTO({
        event: {
          title: "Secret Playlist",
          event_date_label: "29.12.26",
          intro_text: "Intro",
          accepting_requests: true,
          playlist_enabled: true,
        },
        tracks: [makeTrack("a", true)],
        fetched_at: "2026-12-29T00:00:00.000Z",
      }),
    ).toBe(true);
  });
});
