import "server-only";
import crypto from "crypto";
import { NextResponse } from "next/server";
import type { ZodError } from "zod";
import { MissingConfigError } from "@/lib/supabase/env";
import type { ApiErrorEnvelope } from "@/shared/contracts";
import { AppError } from "./errors";

export function createRequestId(): string {
  return crypto.randomUUID();
}

export function noStoreJson<T>(
  data: T,
  status = 200,
  extraHeaders?: Record<string, string>,
): NextResponse<T> {
  return NextResponse.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

export function zodFieldErrors(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_root";
    if (!fieldErrors[key]) fieldErrors[key] = [];
    fieldErrors[key].push(issue.message);
  }
  return fieldErrors;
}

export function errorResponse(
  error: unknown,
  requestId = createRequestId(),
): NextResponse<ApiErrorEnvelope> {
  if (error instanceof AppError) {
    const headers: Record<string, string> = { "Cache-Control": "no-store" };
    if (error.retryAfterSeconds && error.retryAfterSeconds > 0) {
      headers["Retry-After"] = String(error.retryAfterSeconds);
    }
    return NextResponse.json(
      {
        code: error.code,
        message: error.message,
        ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
        ...(error.retryAfterSeconds !== undefined
          ? { retryAfterSeconds: error.retryAfterSeconds }
          : {}),
        requestId,
      },
      { status: error.status, headers },
    );
  }

  if (error instanceof MissingConfigError) {
    return NextResponse.json(
      {
        code: "SERVICE_UNAVAILABLE",
        message: "Hệ thống chưa được cấu hình kết nối máy chủ.",
        requestId,
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      code: "INTERNAL_ERROR",
      message: "Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.",
      requestId,
    },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
