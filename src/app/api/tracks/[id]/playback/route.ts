import type { NextRequest } from "next/server";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";
import { createPublicPlaybackUrl } from "@/server/media/media.service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  try {
    const { id } = await context.params;
    const playback = await createPublicPlaybackUrl(id);
    return noStoreJson(playback, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
