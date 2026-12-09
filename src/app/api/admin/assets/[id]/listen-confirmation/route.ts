import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { requireAdmin } from "@/lib/auth/require-admin";
import { AppError } from "@/server/errors";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";
import { confirmAssetListen } from "@/server/media/media.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "VALIDATION_ERROR", "Nội dung JSON không hợp lệ.");
    }

    const asset = await confirmAssetListen({
      actorUserId: admin.userId,
      assetId: id,
      rawBody,
    });
    return noStoreJson(asset, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
