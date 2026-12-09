import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getAdminEventSettings, updateEventSettings } from "@/server/admin/event.service";
import { AppError } from "@/server/errors";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const settings = await getAdminEventSettings();
    return noStoreJson(settings, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}

export async function PATCH(request: NextRequest) {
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

    const updated = await updateEventSettings({
      actorUserId: admin.userId,
      rawBody,
    });
    return noStoreJson(updated, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
