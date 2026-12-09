import type { AudioAssetStatus, RequestStatus, TrackStatus } from "@/shared/contracts";

export interface EventSettingsRow {
  id: string;
  singleton_guard: boolean;
  title: string;
  event_date_label: string;
  intro_text: string;
  accepting_requests: boolean;
  playlist_enabled: boolean;
  revision: number;
  created_at: string;
  updated_at: string;
}

export interface TrackRow {
  id: string;
  event_id: string;
  title: string;
  artist: string;
  version_label: string | null;
  status: TrackStatus;
  active_asset_id: string | null;
  sort_order: number;
  revision: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AudioAssetRow {
  id: string;
  track_id: string;
  version_number: number;
  object_path: string;
  status: AudioAssetStatus;
  byte_size: number | null;
  duration_seconds: number | null;
  content_hash: string | null;
  check_attempt_id: string | null;
  lease_until: string | null;
  error_reason: string | null;
  listened_by: string | null;
  listened_at: string | null;
  listened_content_hash: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SongRequestRow {
  id: string;
  event_id: string;
  idempotency_key: string;
  payload_hash: string;
  title: string;
  artist: string;
  reference_url: string | null;
  nickname: string | null;
  internal_note: string | null;
  suggested_track_id: string | null;
  track_id: string | null;
  status: RequestStatus;
  revision: number;
  decided_by: string | null;
  decided_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PlaybackLinkRow {
  id: string;
  track_id: string;
  asset_id: string;
  asset_version: number;
  signed_url: string;
  expires_at: string;
  created_at: string;
}

export interface AdminMemberRow {
  user_id: string;
  display_name: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}
