import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { requireAdmin } from "@/lib/auth/require-admin";
import { decideAdminRequest } from "@/server/admin/requests.service";
import { AppError } from "@/server/errors";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";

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

    const updated = await decideAdminRequest({
      actorUserId: admin.userId,
      requestId: id,
      rawBody,
    });
    return noStoreJson(updated, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
