import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";
import { createAdminPreviewUrl } from "@/server/media/media.service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    await requireAdmin();
    const { id } = await context.params;
    const preview = await createAdminPreviewUrl(id);
    return noStoreJson(preview, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
