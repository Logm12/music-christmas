import { describe, expect, it } from "vitest";
import { buildPublicTrackProjection } from "@/server/catalog/playlist.service";
import { mapRpcException } from "@/server/errors";
import type { TrackRow } from "@/lib/supabase/database.types";

describe("Application API Services (TIP-005)", () => {
  it("projects PublicTrackDTO strictly without private fields and preserves sort order", () => {
    const rows: TrackRow[] = [
      {
        id: "t-1",
        event_id: "e-1",
        title: "Một mùa đông nữa",
        artist: "Nghệ sĩ A",
        version_label: "Acoustic",
        status: "published",
        active_asset_id: "asset-secret-1",
        sort_order: 1,
        revision: 4,
        published_at: "2026-12-20T10:00:00.000Z",
        created_at: "2026-12-19T10:00:00.000Z",
        updated_at: "2026-12-20T10:00:00.000Z",
      },
    ];

    const projected = buildPublicTrackProjection({
      tracks: rows,
      selectionCounts: new Map([["t-1", 3]]),
      assetDurations: new Map([["asset-secret-1", 198]]),
    });

    expect(projected).toHaveLength(1);
    expect(projected[0]).toEqual({
      id: "t-1",
      title: "Một mùa đông nữa",
      artist: "Nghệ sĩ A",
      artists: ["Nghệ sĩ A"],
      album: null,
      artworkUrl: null,
      audioUrl: null,
      duration: 198,
      playable: true,
      version_label: "Acoustic",
      selection_count: 3,
      duration_seconds: 198,
      sort_order: 1,
      published_at: "2026-12-20T10:00:00.000Z",
      cover_tone: "a",
      cover_mark: "01",
    });
    expect("active_asset_id" in projected[0]).toBe(false);
    expect("revision" in projected[0]).toBe(false);
  });

  it("maps RPC exceptions to deterministic HTTP statuses and error codes", () => {
    const rev = mapRpcException("REVISION_CONFLICT: track revision mismatch");
    expect(rev.status).toBe(409);
    expect(rev.code).toBe("REVISION_CONFLICT");

    const pub = mapRpcException("TRACK_NOT_PUBLISHABLE: valid listen confirmation missing");
    expect(pub.status).toBe(422);
    expect(pub.code).toBe("TRACK_NOT_PUBLISHABLE");

    const forbidden = mapRpcException("FORBIDDEN: active admin required");
    expect(forbidden.status).toBe(403);
    expect(forbidden.code).toBe("FORBIDDEN");
  });
});
