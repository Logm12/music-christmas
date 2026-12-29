import { describe, expect, it } from "vitest";
import {
  createQueueSnapshot,
  getNextQueueIndex,
  getPreviousQueueIndex,
  isClientPlaybackFresh,
  shouldRestoreSeekPosition,
} from "@/components/player/player-engine";
import { PLAYBACK_CONFIG, type PlaybackDTO, type PublicTrackDTO } from "@/shared/contracts";

const makeTrack = (id: string, title: string, playable = true): PublicTrackDTO => ({
  id,
  title,
  artist: "Nghệ sĩ",
  artists: ["Nghệ sĩ"],
  album: null,
  artworkUrl: null,
  audioUrl: playable ? `https://example.com/${id}.mp3` : null,
  duration: 180,
  playable,
  version_label: null,
  selection_count: 1,
  duration_seconds: 180,
  sort_order: 1,
  published_at: "2026-12-20T00:00:00.000Z",
  cover_tone: "a",
  cover_mark: "01",
});

describe("Player Engine Logic (TIP-007)", () => {
  it("creates an immutable queue snapshot and stops at the end of the queue", () => {
    const a = makeTrack("a", "A");
    const b = makeTrack("b", "B");
    const { snapshot, index } = createQueueSnapshot([a, b], a);
    expect(snapshot).toHaveLength(2);
    expect(index).toBe(0);
    expect(getNextQueueIndex(0, snapshot.length)).toBe(1);
    expect(getNextQueueIndex(1, snapshot.length)).toBeNull();
    expect(getPreviousQueueIndex(1, snapshot.length)).toBe(0);
    expect(getPreviousQueueIndex(0, snapshot.length)).toBe(0);
  });

  it("restores seek position ONLY when asset_id matches and previousTime > 0.5s", () => {
    expect(shouldRestoreSeekPosition("asset-1", "asset-1", 42)).toBe(true);
    expect(shouldRestoreSeekPosition("asset-1", "asset-2", 42)).toBe(false);
    expect(shouldRestoreSeekPosition(null, "asset-1", 42)).toBe(false);
    expect(shouldRestoreSeekPosition("asset-1", "asset-1", 0.2)).toBe(false);
  });

  it("detects stale playback URLs within 20 minutes of expiry", () => {
    const now = 1_700_000_000_000;
    const fresh: PlaybackDTO = {
      track_id: "a",
      asset_id: "asset-1",
      asset_version: 1,
      url: "https://example.com/a.mp3",
      expires_at: new Date(
        now + (PLAYBACK_CONFIG.REFRESH_THRESHOLD_SECONDS + 300) * 1000,
      ).toISOString(),
      duration_seconds: 180,
    };
    const expiringSoon: PlaybackDTO = {
      ...fresh,
      expires_at: new Date(
        now + (PLAYBACK_CONFIG.REFRESH_THRESHOLD_SECONDS - 60) * 1000,
      ).toISOString(),
    };
    expect(isClientPlaybackFresh(fresh, now)).toBe(true);
    expect(isClientPlaybackFresh(expiringSoon, now)).toBe(false);
  });
});
