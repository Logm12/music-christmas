import { describe, expect, it } from "vitest";
import {
  AUDIO_ASSET_STATUSES,
  AUDIO_LIMITS,
  FIELD_LIMITS,
  canonicalizeRequestPayload,
  computeCanonicalPayloadHash,
  normalizeSearchText,
  submitRequestSchema,
  updateTrackMetadataSchema,
  type PublicTrackDTO,
} from "@/shared/contracts";

describe("Shared Contracts (TIP-002)", () => {
  it("normalizes Vietnamese search text without diacritics and handles đ/Đ", () => {
    expect(normalizeSearchText("Đêm Đông Cuối Năm — Hà Nội")).toBe("dem dong cuoi nam — ha noi");
    expect(normalizeSearchText("  Một   Mùa   Đông  ")).toBe("mot mua dong");
  });

  it("enforces guest submit boundary lengths and preserves Vietnamese text", () => {
    const valid = submitRequestSchema.safeParse({
      idempotency_key: "11111111-1111-4111-8111-111111111111",
      title: "  Giáng Sinh An Lành  ",
      artist: "  Ca Sĩ A  ",
      reference_url: "https://example.com/song",
      nickname: "  Bạn Nhỏ  ",
      selected_track_id: null,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.title).toBe("Giáng Sinh An Lành");
      expect(valid.data.artist).toBe("Ca Sĩ A");
    }

    const emptyTitle = submitRequestSchema.safeParse({
      idempotency_key: "11111111-1111-4111-8111-111111111111",
      title: "   ",
      artist: "Ca Sĩ A",
    });
    expect(emptyTitle.success).toBe(false);

    const tooLongTitle = submitRequestSchema.safeParse({
      idempotency_key: "11111111-1111-4111-8111-111111111111",
      title: "a".repeat(FIELD_LIMITS.TITLE_MAX + 1),
      artist: "Ca Sĩ A",
    });
    expect(tooLongTitle.success).toBe(false);

    const invalidUrl = submitRequestSchema.safeParse({
      idempotency_key: "11111111-1111-4111-8111-111111111111",
      title: "Bài hát",
      artist: "Nghệ sĩ",
      reference_url: "javascript:alert(1)",
    });
    expect(invalidUrl.success).toBe(false);
  });

  it("produces deterministic canonical payload hash regardless of whitespace/empty optionals", async () => {
    const a = canonicalizeRequestPayload({
      title: "  Đêm Thánh Vô Cùng  ",
      artist: "  Hợp Xướng ",
      reference_url: "",
      nickname: "   ",
      selected_track_id: undefined,
    });
    const b = canonicalizeRequestPayload({
      title: "Đêm Thánh Vô Cùng",
      artist: "Hợp Xướng",
      reference_url: null,
      nickname: null,
      selected_track_id: null,
    });

    expect(a).toEqual(b);
    const hashA = await computeCanonicalPayloadHash(a);
    const hashB = await computeCanonicalPayloadHash(b);
    expect(hashA).toBe(hashB);
    expect(hashA).toMatch(/^[0-9a-f]{64}$/);
  });

  it("excludes legacy 'missing' asset status and enforces strict metadata patch schema", () => {
    expect(AUDIO_ASSET_STATUSES).not.toContain("missing");
    expect(AUDIO_ASSET_STATUSES).toEqual([
      "awaiting_upload",
      "checking",
      "awaiting_review",
      "ready",
      "error",
    ]);

    expect(AUDIO_LIMITS.MAX_BYTES).toBe(20 * 1024 * 1024);
    expect(AUDIO_LIMITS.MAX_DURATION_SECONDS).toBe(900);

    const forbiddenPatch = updateTrackMetadataSchema.safeParse({
      expected_revision: 1,
      title: "New Title",
      status: "published",
    });
    expect(forbiddenPatch.success).toBe(false);
  });

  it("keeps PublicTrackDTO free of private or signed-URL fields", () => {
    const samplePublicTrack: PublicTrackDTO = {
      id: "22222222-2222-4222-8222-222222222222",
      title: "Một mùa đông nữa",
      artist: "Nghệ sĩ A",
      artists: ["Nghệ sĩ A"],
      album: null,
      artworkUrl: null,
      audioUrl: null,
      duration: 215,
      playable: false,
      version_label: null,
      selection_count: 3,
      duration_seconds: 215,
      sort_order: 1,
      published_at: "2026-12-20T12:00:00.000Z",
      cover_tone: "a",
      cover_mark: "01",
    };

    const keys = Object.keys(samplePublicTrack);
    expect(keys).not.toContain("nickname");
    expect(keys).not.toContain("internal_note");
    expect(keys).not.toContain("active_asset_id");
    expect(keys).not.toContain("object_path");
    expect(keys).not.toContain("signed_url");
  });
});
