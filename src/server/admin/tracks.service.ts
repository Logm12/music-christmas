import "server-only";
import { invalidatePublicPlaylistCache } from "@/lib/cache/playlist-cache";
import { DEFAULT_EVENT_ID } from "@/lib/supabase/env";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { AudioAssetRow, TrackRow } from "@/lib/supabase/database.types";
import {
  createTrackDraftSchema,
  updateTrackMetadataSchema,
  type AdminAudioAssetDTO,
  type AdminTrackDTO,
  type PaginatedResponse,
  type TrackStatus,
} from "@/shared/contracts";
import { AppError, mapRpcException } from "@/server/errors";
import { zodFieldErrors } from "@/server/http";

export function toAdminAudioAssetDTO(row: AudioAssetRow): AdminAudioAssetDTO {
  const leaseValid = Boolean(
    row.status === "checking" &&
      row.lease_until &&
      new Date(row.lease_until).getTime() > Date.now(),
  );

  return {
    id: row.id,
    track_id: row.track_id,
    version_number: row.version_number,
    status: row.status,
    byte_size: row.byte_size,
    duration_seconds: row.duration_seconds,
    content_hash: row.content_hash,
    check_attempt_id: row.check_attempt_id,
    lease_until: row.lease_until,
    error_reason: row.error_reason,
    listened_at: row.listened_at,
    can_retry: row.status === "awaiting_upload" || row.status === "error" || (row.status === "checking" && !leaseValid),
    created_at: row.created_at,
  };
}

export async function hydrateAdminTrackDTO(track: TrackRow): Promise<AdminTrackDTO> {
  const supabase = createServiceRoleClient();
  const [{ data: assets }, { count: acceptedCount }] = await Promise.all([
    supabase
      .from("audio_assets")
      .select("*")
      .eq("track_id", track.id)
      .order("version_number", { ascending: false })
      .returns<AudioAssetRow[]>(),
    supabase
      .from("song_requests")
      .select("id", { count: "exact", head: true })
      .eq("event_id", DEFAULT_EVENT_ID)
      .eq("status", "accepted")
      .eq("track_id", track.id),
  ]);

  const assetList = assets ?? [];
  const activeAsset = track.active_asset_id
    ? assetList.find((a) => a.id === track.active_asset_id) ?? null
    : null;
  const latestAsset = assetList[0] ?? null;

  return {
    id: track.id,
    title: track.title,
    artist: track.artist,
    version_label: track.version_label,
    status: track.status,
    sort_order: track.sort_order,
    revision: track.revision,
    selection_count: acceptedCount ?? 0,
    active_asset_id: track.active_asset_id,
    active_asset: activeAsset ? toAdminAudioAssetDTO(activeAsset) : null,
    latest_asset: latestAsset ? toAdminAudioAssetDTO(latestAsset) : null,
    published_at: track.published_at,
    created_at: track.created_at,
    updated_at: track.updated_at,
  };
}

export async function listAdminTracks(params?: {
  status?: TrackStatus;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminTrackDTO>> {
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params?.pageSize ?? 50));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const supabase = createServiceRoleClient();
  let query = supabase
    .from("tracks")
    .select("*", { count: "exact" })
    .eq("event_id", DEFAULT_EVENT_ID)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params?.status) {
    query = query.eq("status", params.status);
  }

  const { data, count, error } = await query.returns<TrackRow[]>();
  if (error) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tải được danh sách bài hát.");
  }

  const tracks = data ?? [];
  const hydrated = await Promise.all(tracks.map(hydrateAdminTrackDTO));

  return {
    items: hydrated,
    total: count ?? 0,
    page,
    page_size: pageSize,
  };
}

export async function createTrackDraft(params: {
  actorUserId: string;
  rawBody: unknown;
}): Promise<AdminTrackDTO> {
  const parsed = createTrackDraftSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Thông tin bài hát nháp chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_create_track_draft", {
      p_actor_user_id: params.actorUserId,
      p_event_id: DEFAULT_EVENT_ID,
      p_title: parsed.data.title,
      p_artist: parsed.data.artist,
      p_version_label: parsed.data.version_label ?? null,
      p_sort_order: parsed.data.sort_order ?? 100,
    })
    .single<TrackRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  return hydrateAdminTrackDTO(data);
}

export async function updateTrackMetadata(params: {
  actorUserId: string;
  trackId: string;
  rawBody: unknown;
}): Promise<AdminTrackDTO> {
  const parsed = updateTrackMetadataSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Dữ liệu cập nhật bài hát chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const hasVersionLabel = Object.prototype.hasOwnProperty.call(parsed.data, "version_label");
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_update_track_metadata", {
      p_actor_user_id: params.actorUserId,
      p_track_id: params.trackId,
      p_expected_revision: parsed.data.expected_revision,
      p_title: parsed.data.title ?? null,
      p_artist: parsed.data.artist ?? null,
      p_version_label: parsed.data.version_label ?? null,
      p_has_version_label: hasVersionLabel,
      p_sort_order: parsed.data.sort_order ?? null,
    })
    .single<TrackRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  invalidatePublicPlaylistCache();
  return hydrateAdminTrackDTO(data);
}
