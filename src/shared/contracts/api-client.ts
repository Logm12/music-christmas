import type {
  AdminAudioAssetDTO,
  AdminEventSettingsDTO,
  AdminRequestDTO,
  AdminTrackDTO,
  ApiErrorEnvelope,
  PaginatedResponse,
  PlaybackDTO,
  PreviewPlaybackDTO,
  PublicPlaylistDTO,
  RequestReceiptDTO,
  UploadIntentDTO,
} from "./dtos";
import type { ErrorCode, RequestStatus, TrackStatus } from "./enums";
import type { SubmitRequestInput } from "./schemas";

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly fieldErrors?: Record<string, string[]>;
  readonly requestId: string;
  readonly retryAfterSeconds?: number;

  constructor(status: number, envelope: ApiErrorEnvelope) {
    super(envelope.message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = envelope.code;
    this.fieldErrors = envelope.fieldErrors;
    this.requestId = envelope.requestId;
    this.retryAfterSeconds = envelope.retryAfterSeconds;
  }
}

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });

  if (!response.ok) {
    let envelope: ApiErrorEnvelope | null = null;
    try {
      envelope = (await response.json()) as ApiErrorEnvelope;
    } catch {
      envelope = null;
    }

    if (envelope && envelope.code && envelope.message) {
      throw new ApiClientError(response.status, envelope);
    }

    throw new ApiClientError(response.status, {
      code: response.status >= 500 ? "INTERNAL_ERROR" : "VALIDATION_ERROR",
      message: `Lỗi máy chủ (${response.status}). Vui lòng thử lại.`,
      requestId: "unknown",
    });
  }

  return (await response.json()) as T;
}

export const apiClient = {
  getPublicPlaylist(signal?: AbortSignal): Promise<PublicPlaylistDTO> {
    return requestJson<PublicPlaylistDTO>("/api/playlist", {
      method: "GET",
      signal,
    });
  },

  submitRequest(payload: SubmitRequestInput, signal?: AbortSignal): Promise<RequestReceiptDTO> {
    return requestJson<RequestReceiptDTO>("/api/requests", {
      method: "POST",
      body: JSON.stringify(payload),
      signal,
    });
  },

  getTrackPlayback(trackId: string, signal?: AbortSignal): Promise<PlaybackDTO> {
    return requestJson<PlaybackDTO>(`/api/tracks/${encodeURIComponent(trackId)}/playback`, {
      method: "POST",
      cache: "no-store",
      signal,
    });
  },

  listAdminRequests(params: {
    status?: RequestStatus;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResponse<AdminRequestDTO>> {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.page) query.set("page", String(params.page));
    if (params.pageSize) query.set("page_size", String(params.pageSize));
    return requestJson<PaginatedResponse<AdminRequestDTO>>(`/api/admin/requests?${query.toString()}`, {
      method: "GET",
      cache: "no-store",
    });
  },

  decideAdminRequest(
    requestId: string,
    body: {
      action: "accept_existing" | "accept_new_draft" | "reject";
      expected_revision: number;
      target_track_id?: string | null;
      draft_title?: string;
      draft_artist?: string;
      draft_version_label?: string | null;
      internal_note?: string | null;
    },
  ): Promise<AdminRequestDTO> {
    return requestJson<AdminRequestDTO>(`/api/admin/requests/${encodeURIComponent(requestId)}/decision`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  listAdminTracks(params?: {
    status?: TrackStatus;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResponse<AdminTrackDTO>> {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.page) query.set("page", String(params.page));
    if (params?.pageSize) query.set("page_size", String(params.pageSize));
    return requestJson<PaginatedResponse<AdminTrackDTO>>(`/api/admin/tracks?${query.toString()}`, {
      method: "GET",
      cache: "no-store",
    });
  },

  createAdminTrack(body: {
    title: string;
    artist: string;
    version_label?: string | null;
    sort_order?: number;
  }): Promise<AdminTrackDTO> {
    return requestJson<AdminTrackDTO>("/api/admin/tracks", {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  updateAdminTrack(
    trackId: string,
    body: {
      expected_revision: number;
      title?: string;
      artist?: string;
      version_label?: string | null;
      sort_order?: number;
    },
  ): Promise<AdminTrackDTO> {
    return requestJson<AdminTrackDTO>(`/api/admin/tracks/${encodeURIComponent(trackId)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },

  createUploadIntent(
    trackId: string,
    body: { file_name: string; declared_bytes: number; declared_mime?: string },
  ): Promise<UploadIntentDTO> {
    return requestJson<UploadIntentDTO>(`/api/admin/tracks/${encodeURIComponent(trackId)}/upload-intent`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  getAdminAsset(assetId: string): Promise<AdminAudioAssetDTO> {
    return requestJson<AdminAudioAssetDTO>(`/api/admin/assets/${encodeURIComponent(assetId)}`, {
      method: "GET",
      cache: "no-store",
    });
  },

  completeAssetCheck(assetId: string): Promise<AdminAudioAssetDTO> {
    return requestJson<AdminAudioAssetDTO>(`/api/admin/assets/${encodeURIComponent(assetId)}/complete`, {
      method: "POST",
    });
  },

  getAdminAssetPreview(assetId: string): Promise<PreviewPlaybackDTO> {
    return requestJson<PreviewPlaybackDTO>(`/api/admin/assets/${encodeURIComponent(assetId)}/preview`, {
      method: "POST",
      cache: "no-store",
    });
  },

  confirmAssetListen(assetId: string, contentHash: string): Promise<AdminAudioAssetDTO> {
    return requestJson<AdminAudioAssetDTO>(
      `/api/admin/assets/${encodeURIComponent(assetId)}/listen-confirmation`,
      {
        method: "POST",
        body: JSON.stringify({ content_hash: contentHash }),
      },
    );
  },

  activateTrackAsset(
    trackId: string,
    body: { asset_id: string; expected_revision: number },
  ): Promise<AdminTrackDTO> {
    return requestJson<AdminTrackDTO>(`/api/admin/tracks/${encodeURIComponent(trackId)}/activate-asset`, {
      method: "POST",
      body: JSON.stringify(body),
    });
  },

  publishTrack(trackId: string, expectedRevision: number): Promise<AdminTrackDTO> {
    return requestJson<AdminTrackDTO>(`/api/admin/tracks/${encodeURIComponent(trackId)}/publish`, {
      method: "POST",
      body: JSON.stringify({ expected_revision: expectedRevision }),
    });
  },

  unpublishTrack(trackId: string, expectedRevision: number): Promise<AdminTrackDTO> {
    return requestJson<AdminTrackDTO>(`/api/admin/tracks/${encodeURIComponent(trackId)}/unpublish`, {
      method: "POST",
      body: JSON.stringify({ expected_revision: expectedRevision }),
    });
  },

  getAdminEventSettings(): Promise<AdminEventSettingsDTO> {
    return requestJson<AdminEventSettingsDTO>("/api/admin/event", {
      method: "GET",
      cache: "no-store",
    });
  },

  updateAdminEventSettings(body: {
    expected_revision: number;
    title?: string;
    intro_text?: string;
    accepting_requests?: boolean;
    playlist_enabled?: boolean;
  }): Promise<AdminEventSettingsDTO> {
    return requestJson<AdminEventSettingsDTO>("/api/admin/event", {
      method: "PATCH",
      body: JSON.stringify(body),
    });
  },
};
