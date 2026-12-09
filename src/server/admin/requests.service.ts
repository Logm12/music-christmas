import "server-only";
import { invalidatePublicPlaylistCache } from "@/lib/cache/playlist-cache";
import { DEFAULT_EVENT_ID } from "@/lib/supabase/env";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { SongRequestRow } from "@/lib/supabase/database.types";
import {
  adminRequestDecisionSchema,
  type AdminRequestDTO,
  type PaginatedResponse,
  type RequestStatus,
} from "@/shared/contracts";
import { AppError, mapRpcException } from "@/server/errors";
import { zodFieldErrors } from "@/server/http";

export function toAdminRequestDTO(row: SongRequestRow): AdminRequestDTO {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    reference_url: row.reference_url,
    nickname: row.nickname,
    internal_note: row.internal_note,
    suggested_track_id: row.suggested_track_id,
    track_id: row.track_id,
    status: row.status,
    revision: row.revision,
    created_at: row.created_at,
    updated_at: row.updated_at,
    decided_at: row.decided_at,
  };
}

export async function listAdminRequests(params: {
  status?: RequestStatus;
  page?: number;
  pageSize?: number;
}): Promise<PaginatedResponse<AdminRequestDTO>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize ?? 25));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const supabase = createServiceRoleClient();
  let query = supabase
    .from("song_requests")
    .select("*", { count: "exact" })
    .eq("event_id", DEFAULT_EVENT_ID)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (params.status) {
    query = query.eq("status", params.status);
  }

  const { data, count, error } = await query.returns<SongRequestRow[]>();
  if (error) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tải được danh sách yêu cầu.");
  }

  return {
    items: (data ?? []).map(toAdminRequestDTO),
    total: count ?? 0,
    page,
    page_size: pageSize,
  };
}

export async function decideAdminRequest(params: {
  actorUserId: string;
  requestId: string;
  rawBody: unknown;
}): Promise<AdminRequestDTO> {
  const parsed = adminRequestDecisionSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Dữ liệu xử lý yêu cầu chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_decide_song_request", {
      p_actor_user_id: params.actorUserId,
      p_request_id: params.requestId,
      p_expected_revision: parsed.data.expected_revision,
      p_action: parsed.data.action,
      p_target_track_id: parsed.data.target_track_id ?? null,
      p_draft_title: parsed.data.draft_title ?? null,
      p_draft_artist: parsed.data.draft_artist ?? null,
      p_draft_version_label: parsed.data.draft_version_label ?? null,
      p_internal_note: parsed.data.internal_note ?? null,
    })
    .single<SongRequestRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  invalidatePublicPlaylistCache();
  return toAdminRequestDTO(data);
}
