import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { requireAdmin } from "@/lib/auth/require-admin";
import { TRACK_STATUSES, type TrackStatus } from "@/shared/contracts";
import { createTrackDraft, listAdminTracks } from "@/server/admin/tracks.service";
import { AppError } from "@/server/errors";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const status = TRACK_STATUSES.includes(statusParam as TrackStatus)
      ? (statusParam as TrackStatus)
      : undefined;
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(searchParams.get("page_size") ?? "50") || 50;

    const result = await listAdminTracks({ status, page, pageSize });
    return noStoreJson(result, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "VALIDATION_ERROR", "Nội dung JSON không hợp lệ.");
    }

    const created = await createTrackDraft({
      actorUserId: admin.userId,
      rawBody,
    });
    return noStoreJson(created, 201);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
