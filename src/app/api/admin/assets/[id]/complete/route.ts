import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";
import { completeAssetCheck } from "@/server/media/media.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    const admin = await requireAdmin();
    const { id } = await context.params;
    const asset = await completeAssetCheck({
      actorUserId: admin.userId,
      assetId: id,
    });
    return noStoreJson(asset, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
