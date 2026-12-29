import type { AudioAssetStatus, CoverTone, ErrorCode, RequestStatus, TrackStatus } from "./enums";

export interface ApiErrorEnvelope {
  code: ErrorCode;
  message: string;
  fieldErrors?: Record<string, string[]>;
  requestId: string;
  retryAfterSeconds?: number;
}

export interface PublicEventSettingsDTO {
  title: string;
  event_date_label: string;
  intro_text: string;
  accepting_requests: boolean;
  playlist_enabled: boolean;
}

/**
 * Strictly public track projection:
 * NEVER contains nickname, internal_note, requester info, active_asset_id, object_path, signed URLs, or raw form responses.
 */
export interface PublicTrackDTO {
  id: string;
  title: string;
  artist: string;
  artists: string[];
  album: string | null;
  artworkUrl: string | null;
  audioUrl: string | null;
  duration: number | null;
  playable: boolean;
  version_label: string | null;
  selection_count: number;
  duration_seconds: number | null;
  sort_order: number;
  published_at: string;
  cover_tone: CoverTone;
  cover_mark: string;
}

export interface PublicPlaylistDTO {
  event: PublicEventSettingsDTO;
  tracks: PublicTrackDTO[];
  fetched_at: string;
  source?: "google_sheets" | "supabase" | "cache" | "snapshot";
}

export interface RequestReceiptDTO {
  request_id: string;
  received_at: string;
  replayed: boolean;
}

export interface PlaybackDTO {
  track_id: string;
  asset_id: string;
  asset_version: number;
  url: string;
  expires_at: string;
  duration_seconds: number;
}

export interface AdminEventSettingsDTO extends PublicEventSettingsDTO {
  id: string;
  revision: number;
  updated_at: string;
}

export interface AdminRequestDTO {
  id: string;
  title: string;
  artist: string;
  reference_url: string | null;
  nickname: string | null;
  internal_note: string | null;
  suggested_track_id: string | null;
  track_id: string | null;
  status: RequestStatus;
  revision: number;
  created_at: string;
  updated_at: string;
  decided_at: string | null;
}

export interface AdminAudioAssetDTO {
  id: string;
  track_id: string;
  version_number: number;
  status: AudioAssetStatus;
  byte_size: number | null;
  duration_seconds: number | null;
  content_hash: string | null;
  check_attempt_id: string | null;
  lease_until: string | null;
  error_reason: string | null;
  listened_at: string | null;
  can_retry: boolean;
  created_at: string;
}

export interface AdminTrackDTO {
  id: string;
  title: string;
  artist: string;
  version_label: string | null;
  status: TrackStatus;
  sort_order: number;
  revision: number;
  selection_count: number;
  active_asset_id: string | null;
  active_asset: AdminAudioAssetDTO | null;
  latest_asset: AdminAudioAssetDTO | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface UploadIntentDTO {
  asset_id: string;
  track_id: string;
  object_path: string;
  bucket: string;
  signed_url: string;
  token: string;
  tus_endpoint: string;
  max_bytes: number;
}

export interface PreviewPlaybackDTO {
  asset_id: string;
  track_id: string;
  content_hash: string;
  url: string;
  expires_at: string;
  duration_seconds: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
}
