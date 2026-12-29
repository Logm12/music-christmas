import type { NextRequest } from "next/server";
import { resolveAuthorizedAudio } from "@/server/catalog/audio-library.service";
import { AppError } from "@/server/errors";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";
import { createPublicPlaybackUrl } from "@/server/media/media.service";
import type { PlaybackDTO } from "@/shared/contracts";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  try {
    const { id } = await context.params;

    // Google Sheets / authorized local audio library songs use deterministic `sp-*` IDs
    if (id.startsWith("sp-")) {
      const asset = resolveAuthorizedAudio(id);
      if (!asset.playable || !asset.audioUrl) {
        throw new AppError(
          404,
          "PLAYBACK_UNAVAILABLE",
          "Bài hát chưa có bản phát được cấp phép.",
        );
      }

      const playback: PlaybackDTO = {
        track_id: id,
        asset_id: id,
        asset_version: 1,
        url: asset.audioUrl,
        expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
        duration_seconds: asset.durationSeconds ?? 0,
      };
      return noStoreJson(playback, 200);
    }

    const playback = await createPublicPlaybackUrl(id);
    return noStoreJson(playback, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
