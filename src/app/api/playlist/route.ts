import { NextResponse } from "next/server";
import { getPublicPlaylist } from "@/server/catalog/playlist.service";
import { createRequestId, errorResponse } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const playlist = await getPublicPlaylist();
    return NextResponse.json(playlist, {
      status: 200,
      headers: {
        "Cache-Control": "public, max-age=0, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
