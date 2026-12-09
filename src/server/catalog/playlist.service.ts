import "server-only";
import { unstable_cache } from "next/cache";
import { DEFAULT_EVENT_ID } from "@/lib/supabase/env";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { EventSettingsRow, TrackRow } from "@/lib/supabase/database.types";
import {
  COVER_TONES,
  PLAYBACK_CONFIG,
  type CoverTone,
  type PublicEventSettingsDTO,
  type PublicPlaylistDTO,
  type PublicTrackDTO,
} from "@/shared/contracts";
import { AppError } from "@/server/errors";

export function toPublicEventSettingsDTO(row: EventSettingsRow): PublicEventSettingsDTO {
  return {
    title: row.title,
    event_date_label: row.event_date_label,
    intro_text: row.intro_text,
    accepting_requests: row.accepting_requests,
    playlist_enabled: row.playlist_enabled,
  };
}

export function buildPublicTrackProjection(params: {
  tracks: TrackRow[];
  selectionCounts: Map<string, number>;
  assetDurations: Map<string, number | null>;
}): PublicTrackDTO[] {
  return params.tracks.map((track, index) => {
    const coverTone: CoverTone = COVER_TONES[index % COVER_TONES.length];
    return {
      id: track.id,
      title: track.title,
      artist: track.artist,
      version_label: track.version_label,
      selection_count: params.selectionCounts.get(track.id) ?? 0,
      duration_seconds: track.active_asset_id
        ? (params.assetDurations.get(track.active_asset_id) ?? null)
        : null,
      sort_order: track.sort_order,
      published_at: track.published_at ?? track.created_at,
      cover_tone: coverTone,
      cover_mark: String(index + 1).padStart(2, "0"),
    };
  });
}

async function fetchPublicPlaylistUncached(): Promise<PublicPlaylistDTO> {
  const supabase = createServiceRoleClient();

  const { data: eventRow, error: eventError } = await supabase
    .from("event_settings")
    .select(
      "id, singleton_guard, title, event_date_label, intro_text, accepting_requests, playlist_enabled, revision, created_at, updated_at",
    )
    .eq("id", DEFAULT_EVENT_ID)
    .single<EventSettingsRow>();

  if (eventError || !eventRow) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tải được cấu hình sự kiện.");
  }

  const event = toPublicEventSettingsDTO(eventRow);
  const fetchedAt = new Date().toISOString();

  if (!event.playlist_enabled) {
    return {
      event,
      tracks: [],
      fetched_at: fetchedAt,
    };
  }

  const { data: trackRows, error: tracksError } = await supabase
    .from("tracks")
    .select(
      "id, event_id, title, artist, version_label, status, active_asset_id, sort_order, revision, published_at, created_at, updated_at",
    )
    .eq("event_id", DEFAULT_EVENT_ID)
    .eq("status", "published")
    .order("sort_order", { ascending: true })
    .order("published_at", { ascending: true })
    .order("id", { ascending: true })
    .returns<TrackRow[]>();

  if (tracksError) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tải được danh sách bài hát.");
  }

  const tracks = trackRows ?? [];
  if (tracks.length === 0) {
    return { event, tracks: [], fetched_at: fetchedAt };
  }

  const trackIds = tracks.map((t) => t.id);
  const assetIds = tracks.map((t) => t.active_asset_id).filter((id): id is string => Boolean(id));

  const [{ data: acceptedRows, error: reqError }, { data: assetRows, error: assetError }] =
    await Promise.all([
      supabase
        .from("song_requests")
        .select("track_id")
        .eq("event_id", DEFAULT_EVENT_ID)
        .eq("status", "accepted")
        .in("track_id", trackIds)
        .returns<Array<{ track_id: string | null }>>(),
      assetIds.length > 0
        ? supabase
            .from("audio_assets")
            .select("id, duration_seconds")
            .in("id", assetIds)
            .returns<Array<{ id: string; duration_seconds: number | null }>>()
        : Promise.resolve({ data: [], error: null }),
    ]);

  if (reqError || assetError) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tải được thống kê bài hát.");
  }

  const selectionCounts = new Map<string, number>();
  for (const row of acceptedRows ?? []) {
    if (!row.track_id) continue;
    selectionCounts.set(row.track_id, (selectionCounts.get(row.track_id) ?? 0) + 1);
  }

  const assetDurations = new Map<string, number | null>();
  for (const asset of assetRows ?? []) {
    assetDurations.set(asset.id, asset.duration_seconds);
  }

  return {
    event,
    tracks: buildPublicTrackProjection({
      tracks,
      selectionCounts,
      assetDurations,
    }),
    fetched_at: fetchedAt,
  };
}

export const getPublicPlaylist = unstable_cache(
  fetchPublicPlaylistUncached,
  ["public-playlist-v1"],
  {
    revalidate: PLAYBACK_CONFIG.METADATA_CACHE_TTL_SECONDS,
    tags: [PLAYBACK_CONFIG.PUBLIC_PLAYLIST_CACHE_TAG],
  },
);
