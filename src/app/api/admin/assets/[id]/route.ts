import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";
import { getAdminAssetDetail } from "@/server/media/media.service";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const { id } = await context.params;
    const asset = await getAdminAssetDetail(id);
    return noStoreJson(asset, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
