import type { ErrorCode } from "@/shared/contracts";

export class AppError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly fieldErrors?: Record<string, string[]>;
  readonly retryAfterSeconds?: number;

  constructor(
    status: number,
    code: ErrorCode,
    message: string,
    options?: {
      fieldErrors?: Record<string, string[]>;
      retryAfterSeconds?: number;
    },
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.fieldErrors = options?.fieldErrors;
    this.retryAfterSeconds = options?.retryAfterSeconds;
  }
}

export function mapRpcException(message: string): AppError {
  if (message.includes("FORBIDDEN")) {
    return new AppError(403, "FORBIDDEN", "Tài khoản không có quyền thực hiện thao tác này.");
  }
  if (message.includes("NOT_FOUND")) {
    return new AppError(404, "NOT_FOUND", "Không tìm thấy dữ liệu yêu cầu.");
  }
  if (message.includes("REVISION_CONFLICT")) {
    return new AppError(
      409,
      "REVISION_CONFLICT",
      "Dữ liệu vừa được người khác cập nhật. Vui lòng tải lại trước khi lưu.",
    );
  }
  if (message.includes("ASSET_CHECK_IN_PROGRESS")) {
    return new AppError(
      409,
      "ASSET_CHECK_IN_PROGRESS",
      "Tệp âm thanh đang được kiểm tra ở một lượt khác. Vui lòng thử lại sau ít giây.",
    );
  }
  if (message.includes("ASSET_NOT_READY")) {
    return new AppError(
      422,
      "ASSET_NOT_READY",
      "Tệp âm thanh chưa đạt kiểm tra và xác nhận nghe thử.",
    );
  }
  if (message.includes("TRACK_NOT_PUBLISHABLE")) {
    return new AppError(
      422,
      "TRACK_NOT_PUBLISHABLE",
      "Bài hát chưa đủ điều kiện đăng: cần có tệp MP3 hợp lệ đã nghe thử và kích hoạt.",
    );
  }
  if (message.includes("VALIDATION_ERROR")) {
    return new AppError(400, "VALIDATION_ERROR", "Dữ liệu không hợp lệ.");
  }
  return new AppError(500, "INTERNAL_ERROR", "Lỗi xử lý máy chủ. Vui lòng thử lại.");
}
