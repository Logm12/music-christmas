export const EVENT_DEFAULTS = {
  NAME: "Secret Playlist — 29.12.2026",
  SHORT_DATE: "29.12.26",
  DISPLAY_DATE: "29.12.2026",
  EYEBROW: "GIÁNG SINH 2026",
  QUESTION: "Nếu chỉ được chọn một bài hát để kể về năm 2026 của bạn, đó sẽ là bài nào?",
  INTRO: "Mỗi bài hát là một lựa chọn được gửi đến từ khán giả cho đêm nhạc 29.12.2026.",
  TIMEZONE: "Asia/Ho_Chi_Minh",
} as const;

export const FIELD_LIMITS = {
  TITLE_MIN: 1,
  TITLE_MAX: 160,
  ARTIST_MIN: 1,
  ARTIST_MAX: 120,
  VERSION_MAX: 80,
  REFERENCE_URL_MAX: 1000,
  NICKNAME_MAX: 40,
  INTERNAL_NOTE_MAX: 500,
  EVENT_TITLE_MAX: 120,
  EVENT_INTRO_MAX: 500,
} as const;

export const AUDIO_LIMITS = {
  MAX_BYTES: 20 * 1024 * 1024, // 20 MiB = 20,971,520 bytes
  MAX_DURATION_SECONDS: 900, // 15 minutes
  CHECK_LEASE_SECONDS: 90,
  ANALYSIS_TIMEOUT_MS: 25_000,
} as const;

export const RATE_LIMIT_CONFIG = {
  MAX_NEW_REQUESTS: 5,
  WINDOW_SECONDS: 600, // 10 minutes
  BROWSER_COOKIE_NAME: "sp_browser_token",
  BROWSER_COOKIE_MAX_AGE_SECONDS: 60 * 60 * 24 * 30, // 30 days
} as const;

export const PLAYBACK_CONFIG = {
  URL_TTL_SECONDS: 3600, // 60 minutes
  REFRESH_THRESHOLD_SECONDS: 1200, // 20 minutes
  METADATA_CACHE_TTL_SECONDS: 30,
  PUBLIC_PLAYLIST_CACHE_TAG: "public-playlist",
} as const;

export const GOOGLE_SHEETS_DEFAULTS = {
  SPREADSHEET_ID: "12NK_nMq9MaHw16tbjtmGfxLVZqq73wMrSjASP7a2yaY",
  GID: "541033544",
  SHEET_NAME: "Câu trả lời biểu mẫu 1",
  DEFAULT_COLUMN: "K",
  EXPECTED_HEADER:
    "Nếu chỉ được chọn 1 bài hát để kể về năm 2026 của bạn, đó sẽ là bài nào (Tên bài hát và nghệ sĩ nhé)",
  REFRESH_INTERVAL_MS: 90_000,
  CACHE_TTL_MS: 60_000,
  FETCH_TIMEOUT_MS: 8_000,
  METADATA_TIMEOUT_MS: 4_500,
  METADATA_CONCURRENCY: 4,
  METADATA_CACHE_TTL_MS: 24 * 60 * 60 * 1000,
} as const;

export const PUBLIC_COPY = {
  EMPTY_PLAYLIST: "Playlist đang được chuẩn bị. Gửi bài hát của bạn cho đêm nhạc.",
  PLAYLIST_CLOSED: "Playlist đang tạm đóng",
  SUBMISSIONS_CLOSED: "Cổng gửi bài hiện đang tạm đóng. Bạn vẫn có thể nghe playlist nếu đang mở.",
  SUBMIT_SUCCESS: "Đã nhận lựa chọn của bạn. BTC sẽ kiểm tra và đăng bài khi âm thanh sẵn sàng.",
  SUBMIT_NETWORK_ERROR: "Chưa xác nhận được việc gửi. Bạn có thể thử lại.",
  PLAYLIST_LOAD_ERROR: "Không tải được danh sách bài hát lúc này. Vui lòng thử lại.",
  SEARCH_EMPTY: "Chưa tìm thấy bài này.",
  CTA_OPEN: "Mở tại đây",
  CTA_COLLAPSE: "Thu gọn",
  PLAYLIST_HEADING: "Những bài hát của năm 2026",
  PLAYLIST_SUBTITLE: "Mỗi bài hát là một câu chuyện được gửi đến đêm nhạc.",
  SHOW_ALL: "Hiện tất cả",
  COLLAPSE_LIST: "Thu gọn danh sách",
  SEARCH_PLACEHOLDER: "Tìm bài hát hoặc nghệ sĩ...",
  SEARCH_EMPTY_V2: "Không tìm thấy bài hát phù hợp.",
  EMPTY_PLAYLIST_V2: "Chưa có bài hát nào được gửi đến.",
  PLAYLIST_ERROR_V2: "Chưa thể tải danh sách bài hát. Vui lòng thử lại.",
  MISSING_AUDIO_BADGE: "Chưa có bản phát",
} as const;
