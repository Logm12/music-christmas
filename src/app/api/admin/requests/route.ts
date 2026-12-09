import type { NextRequest } from "next/server";
import { requireAdmin } from "@/lib/auth/require-admin";
import { REQUEST_STATUSES, type RequestStatus } from "@/shared/contracts";
import { listAdminRequests } from "@/server/admin/requests.service";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = createRequestId();
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get("status");
    const status = REQUEST_STATUSES.includes(statusParam as RequestStatus)
      ? (statusParam as RequestStatus)
      : undefined;
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(searchParams.get("page_size") ?? "25") || 25;

    const result = await listAdminRequests({ status, page, pageSize });
    return noStoreJson(result, 200);
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
