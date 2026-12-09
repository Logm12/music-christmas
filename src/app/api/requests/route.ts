import type { NextRequest } from "next/server";
import { assertSameOrigin } from "@/lib/auth/origin-guard";
import { RATE_LIMIT_CONFIG } from "@/shared/contracts";
import { submitSongRequest } from "@/server/requests/submit.service";
import { createRequestId, errorResponse, noStoreJson } from "@/server/http";
import { AppError } from "@/server/errors";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  try {
    assertSameOrigin(request);
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      throw new AppError(400, "VALIDATION_ERROR", "Nội dung JSON không hợp lệ.");
    }

    const cookieValue = request.cookies.get(RATE_LIMIT_CONFIG.BROWSER_COOKIE_NAME)?.value;
    const result = await submitSongRequest({
      rawBody,
      browserCookieValue: cookieValue,
    });

    const response = noStoreJson(result.receipt, result.status);
    if (result.newCookieValue) {
      response.cookies.set(RATE_LIMIT_CONFIG.BROWSER_COOKIE_NAME, result.newCookieValue, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: RATE_LIMIT_CONFIG.BROWSER_COOKIE_MAX_AGE_SECONDS,
      });
    }
    return response;
  } catch (error) {
    return errorResponse(error, requestId);
  }
}
