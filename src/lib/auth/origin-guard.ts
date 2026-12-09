import type { NextRequest } from "next/server";
import { AppError } from "@/server/errors";

/**
 * Validates Origin/Referer against Host for cookie-authenticated state-changing requests.
 */
export function assertSameOrigin(request: NextRequest): void {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return;
  }

  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");

  if (!origin || !host) {
    return;
  }

  try {
    const parsedOrigin = new URL(origin);
    if (parsedOrigin.host !== host) {
      throw new AppError(403, "ORIGIN_FORBIDDEN", "Yêu cầu không hợp lệ về nguồn gốc (Origin).");
    }
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(403, "ORIGIN_FORBIDDEN", "Origin không hợp lệ.");
  }
}
