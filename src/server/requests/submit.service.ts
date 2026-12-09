import "server-only";
import { createSignedBrowserToken, verifySignedBrowserToken } from "@/lib/auth/browser-token";
import { DEFAULT_EVENT_ID, getServerSupabaseEnv } from "@/lib/supabase/env";
import { createServiceRoleClient } from "@/lib/supabase/server";
import {
  canonicalizeRequestPayload,
  computeCanonicalPayloadHash,
  submitRequestSchema,
  type RequestReceiptDTO,
} from "@/shared/contracts";
import { AppError } from "@/server/errors";
import { zodFieldErrors } from "@/server/http";

export interface SubmitOutcomeResult {
  receipt: RequestReceiptDTO;
  status: 200 | 201;
  newCookieValue?: string;
}

export async function submitSongRequest(params: {
  rawBody: unknown;
  browserCookieValue: string | undefined;
}): Promise<SubmitOutcomeResult> {
  const parsed = submitRequestSchema.safeParse(params.rawBody);
  if (!parsed.success) {
    throw new AppError(400, "VALIDATION_ERROR", "Thông tin gửi bài chưa hợp lệ.", {
      fieldErrors: zodFieldErrors(parsed.error),
    });
  }

  const { browserTokenSecret } = getServerSupabaseEnv();
  const verified = verifySignedBrowserToken(params.browserCookieValue, browserTokenSecret);

  let tokenHash: string;
  let newCookieValue: string | undefined;

  if (verified.valid) {
    tokenHash = verified.tokenHash;
  } else {
    const created = createSignedBrowserToken(browserTokenSecret);
    tokenHash = created.tokenHash;
    newCookieValue = created.cookieValue;
  }

  const canonical = canonicalizeRequestPayload(parsed.data);
  const payloadHash = await computeCanonicalPayloadHash(canonical);

  const supabase = createServiceRoleClient();
  const { data, error } = await supabase.rpc("rpc_submit_song_request", {
    p_event_id: DEFAULT_EVENT_ID,
    p_idempotency_key: parsed.data.idempotency_key,
    p_payload_hash: payloadHash,
    p_title: canonical.title,
    p_artist: canonical.artist,
    p_reference_url: canonical.reference_url,
    p_nickname: canonical.nickname,
    p_suggested_track_id: canonical.selected_track_id,
    p_browser_token_hash: tokenHash,
  });

  if (error || !Array.isArray(data) || data.length === 0) {
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Không thể lưu lựa chọn lúc này. Vui lòng thử lại.");
  }

  const row = data[0] as {
    outcome: string;
    request_id: string | null;
    received_at: string | null;
    retry_after_seconds: number | null;
  };

  switch (row.outcome) {
    case "created":
      return {
        status: 201,
        newCookieValue,
        receipt: {
          request_id: row.request_id!,
          received_at: row.received_at!,
          replayed: false,
        },
      };

    case "replayed":
      return {
        status: 200,
        newCookieValue,
        receipt: {
          request_id: row.request_id!,
          received_at: row.received_at!,
          replayed: true,
        },
      };

    case "conflict":
      throw new AppError(
        409,
        "IDEMPOTENCY_CONFLICT",
        "Mã gửi này đã được dùng cho một nội dung khác. Hãy chọn gửi như lựa chọn mới.",
      );

    case "submissions_closed":
      throw new AppError(
        409,
        "SUBMISSIONS_CLOSED",
        "Cổng gửi bài hiện đang tạm đóng.",
      );

    case "suggested_track_unavailable":
      throw new AppError(
        409,
        "SUGGESTED_TRACK_UNAVAILABLE",
        "Bài hát bạn chọn từ gợi ý hiện không còn công khai.",
      );

    case "rate_limited": {
      const retryAfter = Math.max(1, row.retry_after_seconds ?? 60);
      throw new AppError(
        429,
        "RATE_LIMITED",
        `Bạn đã gửi nhiều lần liên tiếp. Vui lòng thử lại sau ${retryAfter} giây.`,
        { retryAfterSeconds: retryAfter },
      );
    }

    default:
      throw new AppError(500, "INTERNAL_ERROR", "Không thể xử lý yêu cầu.");
  }
}
