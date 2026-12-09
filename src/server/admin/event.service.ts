import "server-only";
import { invalidatePublicPlaylistCache } from "@/lib/cache/playlist-cache";
import { DEFAULT_EVENT_ID } from "@/lib/supabase/env";
import { createServiceRoleClient } from "@/lib/supabase/server";
import type { EventSettingsRow } from "@/lib/supabase/database.types";
import {
  updateEventSettingsSchema,
  type AdminEventSettingsDTO,
} from "@/shared/contracts";
import { AppError, mapRpcException } from "@/server/errors";
import { zodFieldErrors } from "@/server/http";

export function toAdminEventSettingsDTO(row: EventSettingsRow): AdminEventSettingsDTO {
  return {
    id: row.id,
    title: row.title,
    event_date_label: row.event_date_label,
    intro_text: row.intro_text,
    accepting_requests: row.accepting_requests,
    playlist_enabled: row.playlist_enabled,
    revision: row.revision,
    updated_at: row.updated_at,
  };
}

export async function getAdminEventSettings(): Promise<AdminEventSettingsDTO> {
  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .from("event_settings")
    .select("*")
    .eq("id", DEFAULT_EVENT_ID)
    .single<EventSettingsRow>();

  if (error || !data) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không tải được cài đặt sự kiện.");
  }

  return toAdminEventSettingsDTO(data);
}

export async function updateEventSettings(params: {
  actorUserId: string;
  rawBody: unknown;
}): Promise<AdminEventSettingsDTO> {
  const parsed = updateEventSettingsSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Cài đặt sự kiện chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase
    .rpc("rpc_update_event_settings", {
      p_actor_user_id: params.actorUserId,
      p_event_id: DEFAULT_EVENT_ID,
      p_expected_revision: parsed.data.expected_revision,
      p_title: parsed.data.title ?? null,
      p_intro_text: parsed.data.intro_text ?? null,
      p_accepting_requests: parsed.data.accepting_requests ?? null,
      p_playlist_enabled: parsed.data.playlist_enabled ?? null,
    })
    .single<EventSettingsRow>();

  if (error || !data) {
    throw mapRpcException(error?.message ?? "");
  }

  invalidatePublicPlaylistCache();
  return toAdminEventSettingsDTO(data);
}
