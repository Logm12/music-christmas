export const REQUEST_STATUSES = ["pending", "accepted", "rejected"] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const TRACK_STATUSES = ["draft", "published"] as const;
export type TrackStatus = (typeof TRACK_STATUSES)[number];

export const AUDIO_ASSET_STATUSES = [
  "awaiting_upload",
  "checking",
  "awaiting_review",
  "ready",
  "error",
] as const;
export type AudioAssetStatus = (typeof AUDIO_ASSET_STATUSES)[number];

export const COVER_TONES = ["a", "b", "c"] as const;
export type CoverTone = (typeof COVER_TONES)[number];

export const ERROR_CODES = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "IDEMPOTENCY_CONFLICT",
  "REVISION_CONFLICT",
  "SUBMISSIONS_CLOSED",
  "PLAYLIST_DISABLED",
  "SUGGESTED_TRACK_UNAVAILABLE",
  "RATE_LIMITED",
  "ASSET_NOT_UPLOADED",
  "ASSET_CHECK_IN_PROGRESS",
  "INVALID_AUDIO_FILE",
  "ASSET_NOT_READY",
  "TRACK_NOT_PUBLISHABLE",
  "PLAYBACK_UNAVAILABLE",
  "ORIGIN_FORBIDDEN",
  "SERVICE_UNAVAILABLE",
  "INTERNAL_ERROR",
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pending: "Chờ xử lý",
  accepted: "Đã tiếp nhận",
  rejected: "Từ chối",
};

export const TRACK_STATUS_LABELS: Record<TrackStatus, string> = {
  draft: "Bản nháp",
  published: "Đã đăng",
};

export const AUDIO_ASSET_STATUS_LABELS: Record<AudioAssetStatus, string> = {
  awaiting_upload: "Chờ tải tệp MP3",
  checking: "Đang kiểm tra tệp",
  awaiting_review: "Đạt kỹ thuật · chờ BTC nghe thử",
  ready: "Sẵn sàng phát",
  error: "Tệp lỗi · cần tải lại",
};
