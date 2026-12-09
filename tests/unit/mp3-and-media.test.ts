import { describe, expect, it } from "vitest";
import { validateMp3Buffer } from "@/lib/storage/mp3-validator";
import { isPlaybackLinkFresh } from "@/server/media/media.service";
import { AUDIO_LIMITS, PLAYBACK_CONFIG } from "@/shared/contracts";
import { generateValidMp3Buffer } from "../fixtures/audio/generate-mp3";

describe("MP3 Validator & Media Rules (TIP-006)", () => {
  it("accepts a genuine MPEG-1 Layer III buffer and computes duration & SHA-256 hash", () => {
    const mp3 = generateValidMp3Buffer(3);
    const result = validateMp3Buffer(mp3);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.byteSize).toBe(mp3.byteLength);
      expect(result.durationSeconds).toBe(3);
      expect(result.contentHash).toMatch(/^[0-9a-f]{64}$/);
      expect(result.frameCount).toBeGreaterThan(100);
    }
  });

  it("rejects empty, non-MP3 text, and >20 MiB buffers", () => {
    const empty = validateMp3Buffer(new Uint8Array(0));
    expect(empty.valid).toBe(false);

    const fakeText = new TextEncoder().encode("not an mp3 file even with .mp3 extension");
    const fakeResult = validateMp3Buffer(fakeText);
    expect(fakeResult.valid).toBe(false);

    const oversized = new Uint8Array(AUDIO_LIMITS.MAX_BYTES + 1);
    const overResult = validateMp3Buffer(oversized);
    expect(overResult.valid).toBe(false);
  });

  it("enforces the 20-minute playback URL freshness threshold", () => {
    const now = 1_700_000_000_000;
    const freshExpiry = new Date(
      now + (PLAYBACK_CONFIG.REFRESH_THRESHOLD_SECONDS + 120) * 1000,
    ).toISOString();
    const staleExpiry = new Date(
      now + (PLAYBACK_CONFIG.REFRESH_THRESHOLD_SECONDS - 60) * 1000,
    ).toISOString();

    expect(isPlaybackLinkFresh(freshExpiry, now)).toBe(true);
    expect(isPlaybackLinkFresh(staleExpiry, now)).toBe(false);
  });
});
