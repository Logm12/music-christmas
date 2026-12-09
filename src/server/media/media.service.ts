import "server-only";
import { invalidatePublicPlaylistCache } from "@/lib/cache/playlist-cache";
import { validateMp3Buffer } from "@/lib/storage/mp3-validator";
import { DEFAULT_EVENT_ID, getServerSupabaseEnv } from "@/lib/supabase/env";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type {
  AudioAssetRow,
  EventSettingsRow,
  PlaybackLinkRow,
  TrackRow,
} from "@/lib/supabase/database.types";
import {
  AUDIO_LIMITS,
  PLAYBACK_CONFIG,
  createUploadIntentSchema,
  listenConfirmationSchema,
  trackRevisionActionSchema,
  activateTrackAssetSchema,
  type AdminAudioAssetDTO,
  type AdminTrackDTO,
  type PlaybackDTO,
  type PreviewPlaybackDTO,
  type UploadIntentDTO,
} from "@/shared/contracts";
import { hydrateAdminTrackDTO, toAdminAudioAssetDTO } from "@/server/admin/tracks.service";
import { AppError, mapRpcException } from "@/server/errors";
import { zodFieldErrors } from "@/server/http";

export async function createUploadIntent(params: {
  actorUserId: string;
  trackId: string;
  rawBody: unknown;
}): Promise<UploadIntentDTO> {
  const parsed = createUploadIntentSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Thông tin tệp tải lên chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const { url, audioBucket } = getServerSupabaseEnv();
  const supabase = createServiceRoleClient();

  const { data: asset, error: rpcError } = await supabase
    .rpc("rpc_create_upload_intent", {
      p_actor_user_id: params.actorUserId,
      p_track_id: params.trackId,
    })
    .single<AudioAssetRow>();

  if (rpcError || !asset) {
    throw mapRpcException(rpcError?.message ?? "");
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(audioBucket)
    .createSignedUploadUrl(asset.object_path, { upsert: false });

  if (signError || !signed) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tạo được quyền tải tệp lên Storage.");
  }

  return {
    asset_id: asset.id,
    track_id: asset.track_id,
    object_path: asset.object_path,
    bucket: audioBucket,
    signed_url: signed.signedUrl,
    token: signed.token,
    tus_endpoint: `${url}/storage/v1/upload/resumable`,
    max_bytes: AUDIO_LIMITS.MAX_BYTES,
  };
}

export async function getAdminAssetDetail(assetId: string): Promise<AdminAudioAssetDTO> {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("audio_assets")
    .select("*")
    .eq("id", assetId)
    .maybeSingle<AudioAssetRow>();

  if (error) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tải được trạng thái tệp âm thanh.");
  }
  if (!data) {
    throw new AppError(404, "NOT_FOUND", "Không tìm thấy tệp âm thanh.");
  }

  return toAdminAudioAssetDTO(data);
}

export async function completeAssetCheck(params: {
  actorUserId: string;
  assetId: string;
}): Promise<AdminAudioAssetDTO> {
  const { audioBucket } = getServerSupabaseEnv();
  const supabase = createServiceRoleClient();

  const { data: leaseRows, error: leaseError } = await supabase.rpc(
    "rpc_acquire_asset_check_lease",
    {
      p_actor_user_id: params.actorUserId,
      p_asset_id: params.assetId,
      p_lease_seconds: AUDIO_LIMITS.CHECK_LEASE_SECONDS,
    },
  );

  if (leaseError || !Array.isArray(leaseRows) || leaseRows.length === 0) {
    throw mapRpcException(leaseError?.message ?? "");
  }

  const lease = leaseRows[0] as {
    lease_outcome: string;
    attempt_id: string | null;
    asset_row: AudioAssetRow;
  };

  if (lease.lease_outcome === "already_passed") {
    return toAdminAudioAssetDTO(lease.asset_row);
  }

  if (lease.lease_outcome === "in_progress" || !lease.attempt_id) {
    throw new AppError(
      409,
      "ASSET_CHECK_IN_PROGRESS",
      "Tệp âm thanh đang được kiểm tra ở lượt khác. Vui lòng thử lại sau.",
    );
  }

  const attemptId = lease.attempt_id;
  const objectPath = lease.asset_row.object_path;

  const downloadPromise = supabase.storage.from(audioBucket).download(objectPath);
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(
      () => reject(new AppError(504, "SERVICE_UNAVAILABLE", "Hết thời gian đọc tệp từ Storage.")),
      AUDIO_LIMITS.ANALYSIS_TIMEOUT_MS,
    ),
  );

  let fileBlob: Blob | null = null;
  try {
    const downloaded = await Promise.race([downloadPromise, timeoutPromise]);
    if (downloaded.error || !downloaded.data) {
      await supabase.rpc("rpc_finalize_asset_check", {
        p_asset_id: params.assetId,
        p_check_attempt_id: attemptId,
        p_passed: false,
        p_byte_size: null,
        p_duration_seconds: null,
        p_content_hash: null,
        p_error_reason: "Không tìm thấy tệp MP3 trên Storage hoặc chưa tải xong.",
      });
      throw new AppError(422, "ASSET_NOT_UPLOADED", "Không tìm thấy tệp MP3 trên Storage.");
    }
    fileBlob = downloaded.data;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Lỗi đọc tệp từ Storage.");
  }

  if (fileBlob.size > AUDIO_LIMITS.MAX_BYTES) {
    const { data: finalized } = await supabase
      .rpc("rpc_finalize_asset_check", {
        p_asset_id: params.assetId,
        p_check_attempt_id: attemptId,
        p_passed: false,
        p_byte_size: null,
        p_duration_seconds: null,
        p_content_hash: null,
        p_error_reason: "Tệp vượt quá giới hạn tối đa 20 MiB.",
      })
      .single<AudioAssetRow>();
    if (finalized) return toAdminAudioAssetDTO(finalized);
    throw new AppError(422, "INVALID_AUDIO_FILE", "Tệp vượt quá giới hạn tối đa 20 MiB.");
  }

  const bytes = new Uint8Array(await fileBlob.arrayBuffer());
  const validation = validateMp3Buffer(bytes);

  const { data: finalized, error: finalizeError } = await supabase
    .rpc("rpc_finalize_asset_check", {
      p_asset_id: params.assetId,
      p_check_attempt_id: attemptId,
      p_passed: validation.valid,
      p_byte_size: validation.byteSize,
      p_duration_seconds: validation.valid ? validation.durationSeconds : null,
      p_content_hash: validation.contentHash,
      p_error_reason: validation.valid ? null : validation.reason,
    })
    .single<AudioAssetRow>();

  if (finalizeError || !finalized) {
    throw mapRpcException(finalizeError?.message ?? "");
  }

  return toAdminAudioAssetDTO(finalized);
}

export async function createAdminPreviewUrl(assetId: string): Promise<PreviewPlaybackDTO> {
  const { audioBucket } = getServerSupabaseEnv();
  const supabase = createServiceRoleClient();

  const { data: asset, error } = await supabase
    .from("audio_assets")
    .select("*")
    .eq("id", assetId)
    .maybeSingle<AudioAssetRow>();

  if (error || !asset) {
    throw new AppError(404, "NOT_FOUND", "Không tìm thấy tệp âm thanh.");
  }

  if (asset.status !== "awaiting_review" && asset.status !== "ready") {
    throw new AppError(
      422,
      "ASSET_NOT_READY",
      "Chỉ có thể nghe thử tệp đã kiểm tra kỹ thuật đạt.",
    );
  }

  if (!asset.content_hash || !asset.duration_seconds) {
    throw new AppError(422, "ASSET_NOT_READY", "Thiếu thông tin phân tích tệp.");
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(audioBucket)
    .createSignedUrl(asset.object_path, 900);

  if (signError || !signed?.signedUrl) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tạo được URL nghe thử.");
  }

  return {
    asset_id: asset.id,
    track_id: asset.track_id,
    content_hash: asset.content_hash,
    url: signed.signedUrl,
    expires_at: new Date(Date.now() + 900 * 1000).toISOString(),
    duration_seconds: asset.duration_seconds,
  };
}

export async function confirmAssetListen(params: {
  actorUserId: string;
  assetId: string;
  rawBody: unknown;
}): Promise<AdminAudioAssetDTO> {
  const parsed = listenConfirmationSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Mã xác nhận nghe thử chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_confirm_asset_listen", {
      p_actor_user_id: params.actorUserId,
      p_asset_id: params.assetId,
      p_content_hash: parsed.data.content_hash,
    })
    .single<AudioAssetRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  return toAdminAudioAssetDTO(data);
}

export async function activateTrackAsset(params: {
  actorUserId: string;
  trackId: string;
  rawBody: unknown;
}): Promise<AdminTrackDTO> {
  const parsed = activateTrackAssetSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Dữ liệu kích hoạt tệp âm thanh chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_activate_track_asset", {
      p_actor_user_id: params.actorUserId,
      p_track_id: params.trackId,
      p_asset_id: parsed.data.asset_id,
      p_expected_revision: parsed.data.expected_revision,
    })
    .single<TrackRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  invalidatePublicPlaylistCache();
  return hydrateAdminTrackDTO(data);
}

export async function publishTrack(params: {
  actorUserId: string;
  trackId: string;
  rawBody: unknown;
}): Promise<AdminTrackDTO> {
  const parsed = trackRevisionActionSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Thiếu expected_revision hợp lệ.");
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_publish_track", {
      p_actor_user_id: params.actorUserId,
      p_track_id: params.trackId,
      p_expected_revision: parsed.data.expected_revision,
    })
    .single<TrackRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  invalidatePublicPlaylistCache();
  return hydrateAdminTrackDTO(data);
}

export async function unpublishTrack(params: {
  actorUserId: string;
  trackId: string;
  rawBody: unknown;
}): Promise<AdminTrackDTO> {
  const parsed = trackRevisionActionSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Thiếu expected_revision hợp lệ.");
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_unpublish_track", {
      p_actor_user_id: params.actorUserId,
      p_track_id: params.trackId,
      p_expected_revision: parsed.data.expected_revision,
    })
    .single<TrackRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  invalidatePublicPlaylistCache();
  return hydrateAdminTrackDTO(data);
}

export function isPlaybackLinkFresh(expiresAtIso: string, nowMs = Date.now()): boolean {
  const expiresMs = new Date(expiresAtIso).getTime();
  return expiresMs - nowMs > PLAYBACK_CONFIG.REFRESH_THRESHOLD_SECONDS * 1000;
}

/**
 * B3.9 double-checked playback URL issuance:
 * 1. Read live DB (playlist_enabled, track published, active asset ready).
 * 2. Reuse fresh private playback_links row or sign new 60-min URL.
 * 3. Re-read live DB before returning; discard & reject if playlist closed, track unpublished, or active_asset/revision changed.
 */
export async function createPublicPlaybackUrl(trackId: string): Promise<PlaybackDTO> {
  const { audioBucket } = getServerSupabaseEnv();
  const supabase = createServiceRoleClient();

  const readState = async () => {
    const [{ data: event }, { data: track }] = await Promise.all([
      supabase
        .from("event_settings")
        .select("playlist_enabled")
        .eq("id", DEFAULT_EVENT_ID)
        .single<Pick<EventSettingsRow, "playlist_enabled">>(),
      supabase
        .from("tracks")
        .select("id, status, active_asset_id, revision")
        .eq("id", trackId)
        .eq("event_id", DEFAULT_EVENT_ID)
        .maybeSingle<Pick<TrackRow, "id" | "status" | "active_asset_id" | "revision">>(),
    ]);
    return { event, track };
  };

  const initial = await readState();
  if (!initial.event?.playlist_enabled) {
    throw new AppError(404, "PLAYLIST_DISABLED", "Playlist hiện đang tạm đóng.");
  }
  if (!initial.track || initial.track.status !== "published" || !initial.track.active_asset_id) {
    throw new AppError(404, "PLAYBACK_UNAVAILABLE", "Bài hát hiện không có sẵn để phát.");
  }

  const { data: asset } = await supabase
    .from("audio_assets")
    .select("*")
    .eq("id", initial.track.active_asset_id)
    .eq("track_id", trackId)
    .maybeSingle<AudioAssetRow>();

  if (
    !asset ||
    asset.status !== "ready" ||
    !asset.duration_seconds ||
    asset.listened_content_hash !== asset.content_hash
  ) {
    throw new AppError(404, "PLAYBACK_UNAVAILABLE", "Âm thanh của bài hát chưa sẵn sàng.");
  }

  const { data: existingLink } = await supabase
    .from("playback_links")
    .select("*")
    .eq("asset_id", asset.id)
    .eq("asset_version", asset.version_number)
    .maybeSingle<PlaybackLinkRow>();

  let signedUrl: string;
  let expiresAt: string;

  if (existingLink && isPlaybackLinkFresh(existingLink.expires_at)) {
    signedUrl = existingLink.signed_url;
    expiresAt = existingLink.expires_at;
  } else {
    const { data: signed, error: signError } = await supabase.storage
      .from(audioBucket)
      .createSignedUrl(asset.object_path, PLAYBACK_CONFIG.URL_TTL_SECONDS);

    if (signError || !signed?.signedUrl) {
      throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tạo được đường dẫn phát nhạc.");
    }

    signedUrl = signed.signedUrl;
    expiresAt = new Date(Date.now() + PLAYBACK_CONFIG.URL_TTL_SECONDS * 1000).toISOString();

    await supabase.from("playback_links").upsert(
      {
        track_id: trackId,
        asset_id: asset.id,
        asset_version: asset.version_number,
        signed_url: signedUrl,
        expires_at: expiresAt,
      },
      { onConflict: "asset_id,asset_version" },
    );
  }

  // Re-verify live DB after preparing URL (B3.9 invariant)
  const recheck = await readState();
  if (
    !recheck.event?.playlist_enabled ||
    !recheck.track ||
    recheck.track.status !== "published" ||
    recheck.track.active_asset_id !== initial.track.active_asset_id ||
    recheck.track.revision !== initial.track.revision
  ) {
    throw new AppError(
      409,
      "PLAYBACK_UNAVAILABLE",
      "Trạng thái bài hát vừa thay đổi. Vui lòng tải lại danh sách.",
    );
  }

  return {
    track_id: trackId,
    asset_id: asset.id,
    asset_version: asset.version_number,
    url: signedUrl,
    expires_at: expiresAt,
    duration_seconds: asset.duration_seconds,
  };
}
