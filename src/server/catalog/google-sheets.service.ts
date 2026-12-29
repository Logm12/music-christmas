import "server-only";
import { GOOGLE_SHEETS_DEFAULTS, normalizeSearchText } from "@/shared/contracts";
import { AppError } from "@/server/errors";

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  gid: string;
  sheetName: string;
  column: string;
  expectedHeader: string;
  apiKey?: string;
}

export interface GoogleSheetsColumnResult {
  header: string;
  column: string;
  rawResponses: string[];
  totalNonEmpty: number;
}

interface GvizCell {
  v?: string | number | boolean | null;
  f?: string | null;
}

interface GvizResponse {
  status?: string;
  errors?: Array<{ reason?: string; message?: string; detailed_message?: string }>;
  table?: {
    cols?: Array<{ id?: string; label?: string; type?: string }>;
    rows?: Array<{ c?: Array<GvizCell | null> }>;
  };
}

export function getGoogleSheetsConfig(): GoogleSheetsConfig {
  return {
    spreadsheetId:
      process.env.GOOGLE_SHEETS_SPREADSHEET_ID?.trim() || GOOGLE_SHEETS_DEFAULTS.SPREADSHEET_ID,
    gid: process.env.GOOGLE_SHEETS_GID?.trim() || GOOGLE_SHEETS_DEFAULTS.GID,
    sheetName: process.env.GOOGLE_SHEETS_SHEET_NAME?.trim() || GOOGLE_SHEETS_DEFAULTS.SHEET_NAME,
    column: (process.env.GOOGLE_SHEETS_COLUMN?.trim() || GOOGLE_SHEETS_DEFAULTS.DEFAULT_COLUMN)
      .toUpperCase()
      .replace(/[^A-Z]/g, ""),
    expectedHeader:
      process.env.GOOGLE_SHEETS_EXPECTED_HEADER?.trim() || GOOGLE_SHEETS_DEFAULTS.EXPECTED_HEADER,
    apiKey: process.env.GOOGLE_SHEETS_API_KEY?.trim() || undefined,
  };
}

export function parseGvizPayload(text: string): GvizResponse {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new AppError(502, "SERVICE_UNAVAILABLE", "Phản hồi từ Google Sheets rỗng.");
  }

  // Google redirects private sheets to an HTML sign-in page
  if (trimmed.startsWith("<!DOCTYPE") || trimmed.startsWith("<html") || trimmed.includes("accounts.google.com")) {
    throw new AppError(
      401,
      "UNAUTHORIZED",
      "Không có quyền truy cập Google Sheets (cần xác thực hoặc cấp quyền đọc).",
    );
  }

  const startIdx = trimmed.indexOf("{");
  const endIdx = trimmed.lastIndexOf("}");
  if (startIdx === -1 || endIdx <= startIdx) {
    throw new AppError(502, "SERVICE_UNAVAILABLE", "Dữ liệu Google Sheets không đúng định dạng.");
  }

  try {
    const parsed = JSON.parse(trimmed.slice(startIdx, endIdx + 1)) as GvizResponse;
    if (parsed.status !== "ok" || !parsed.table) {
      throw new AppError(502, "SERVICE_UNAVAILABLE", "Truy vấn Google Sheets không thành công.");
    }
    return parsed;
  } catch (err) {
    if (err instanceof AppError) throw err;
    throw new AppError(502, "SERVICE_UNAVAILABLE", "Không thể phân tích phản hồi Google Sheets.");
  }
}

export function extractCellString(cell: GvizCell | null | undefined): string {
  if (!cell) return "";
  if (typeof cell.v === "string") return cell.v.trim();
  if (typeof cell.f === "string") return cell.f.trim();
  if (typeof cell.v === "number" || typeof cell.v === "boolean") return String(cell.v).trim();
  return "";
}

export function isMatchingMusicHeader(headerText: string, expectedHeader?: string): boolean {
  const norm = normalizeSearchText(headerText);
  if (!norm) return false;
  if (expectedHeader) {
    const expectedNorm = normalizeSearchText(expectedHeader);
    if (norm === expectedNorm) return true;
  }
  return (
    norm.includes("neu chi duoc chon 1 bai hat") &&
    (norm.includes("nam 2026") || norm.includes("ten bai hat"))
  );
}

function buildGvizUrl(params: {
  spreadsheetId: string;
  gid: string;
  tq?: string;
  range?: string;
}): string {
  const url = new URL(`https://docs.google.com/spreadsheets/d/${params.spreadsheetId}/gviz/tq`);
  url.searchParams.set("tqx", "out:json");
  // CRITICAL: headers=0 prevents Google from collapsing rows 1..25 into row 0 when a cell contains "0"
  url.searchParams.set("headers", "0");
  url.searchParams.set("gid", params.gid);
  if (params.tq) {
    url.searchParams.set("tq", params.tq);
  }
  if (params.range) {
    url.searchParams.set("range", params.range);
  }
  return url.toString();
}

async function fetchTextWithTimeout(
  url: string,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: "GET",
      cache: "no-store",
      signal: controller.signal,
      headers: {
        Accept: "application/json, text/plain;q=0.9",
      },
    });

    if (response.status === 401 || response.status === 403) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Google Sheets từ chối quyền truy cập. Kiểm tra cấu hình chia sẻ hoặc API key.",
      );
    }

    if (response.status === 429) {
      throw new AppError(
        429,
        "RATE_LIMITED",
        "Google Sheets đang giới hạn tần suất truy cập. Vui lòng thử lại sau.",
        { retryAfterSeconds: 30 },
      );
    }

    if (!response.ok) {
      throw new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        `Không thể kết nối Google Sheets (HTTP ${response.status}).`,
      );
    }

    return await response.text();
  } catch (err) {
    if (err instanceof AppError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new AppError(504, "SERVICE_UNAVAILABLE", "Hết thời gian chờ phản hồi từ Google Sheets.");
    }
    throw new AppError(503, "SERVICE_UNAVAILABLE", "Lỗi mạng khi tải dữ liệu từ Google Sheets.");
  } finally {
    clearTimeout(timer);
  }
}

function columnIndexToLetter(index: number): string {
  let result = "";
  let n = index;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

async function fetchViaSheetsApiV4(
  config: GoogleSheetsConfig,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<GoogleSheetsColumnResult> {
  const range = encodeURIComponent(`'${config.sheetName}'!${config.column}1:${config.column}`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
    config.spreadsheetId,
  )}/values/${range}?key=${encodeURIComponent(config.apiKey!)}`;

  const rawText = await fetchTextWithTimeout(url, fetchImpl, timeoutMs);
  let json: { values?: string[][] };
  try {
    json = JSON.parse(rawText) as { values?: string[][] };
  } catch {
    throw new AppError(502, "SERVICE_UNAVAILABLE", "Dữ liệu Sheets API không đúng định dạng.");
  }

  const values = json.values ?? [];
  const header = (values[0]?.[0] ?? "").trim();
  if (!isMatchingMusicHeader(header, config.expectedHeader)) {
    // Only fetch row 1 headers to locate shifted column (never participant rows)
    const headerRange = encodeURIComponent(`'${config.sheetName}'!A1:AZ1`);
    const headerUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      config.spreadsheetId,
    )}/values/${headerRange}?key=${encodeURIComponent(config.apiKey!)}`;
    const headerRaw = await fetchTextWithTimeout(headerUrl, fetchImpl, timeoutMs);
    const headerJson = JSON.parse(headerRaw) as { values?: string[][] };
    const firstRow = headerJson.values?.[0] ?? [];
    const matchedIdx = firstRow.findIndex((cell) =>
      isMatchingMusicHeader(String(cell ?? ""), config.expectedHeader),
    );
    if (matchedIdx < 0) {
      throw new AppError(502, "SERVICE_UNAVAILABLE", "Cấu trúc cột dữ liệu bài hát không hợp lệ.");
    }
    const matchedCol = columnIndexToLetter(matchedIdx);
    return fetchViaSheetsApiV4({ ...config, column: matchedCol }, fetchImpl, timeoutMs);
  }

  const rawResponses = values
    .slice(1)
    .map((row) => String(row?.[0] ?? "").trim())
    .filter((value) => value.length > 0);

  return {
    header,
    column: config.column,
    rawResponses,
    totalNonEmpty: rawResponses.length,
  };
}

export async function fetchMusicColumnFromGoogleSheets(options?: {
  config?: Partial<GoogleSheetsConfig>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<GoogleSheetsColumnResult> {
  const baseConfig = getGoogleSheetsConfig();
  const config: GoogleSheetsConfig = {
    ...baseConfig,
    ...(options?.config ?? {}),
  };
  const fetchImpl = options?.fetchImpl ?? fetch;
  const timeoutMs = options?.timeoutMs ?? GOOGLE_SHEETS_DEFAULTS.FETCH_TIMEOUT_MS;

  if (!config.column || !/^[A-Z]+$/.test(config.column)) {
    throw new AppError(400, "VALIDATION_ERROR", "Cấu hình cột Google Sheets không hợp lệ.");
  }

  if (config.apiKey) {
    return fetchViaSheetsApiV4(config, fetchImpl, timeoutMs);
  }

  const primaryUrl = buildGvizUrl({
    spreadsheetId: config.spreadsheetId,
    gid: config.gid,
    tq: `select ${config.column}`,
  });

  const primaryRaw = await fetchTextWithTimeout(primaryUrl, fetchImpl, timeoutMs);
  const parsed = parseGvizPayload(primaryRaw);
  const rows = parsed.table?.rows ?? [];

  if (rows.length === 0) {
    throw new AppError(502, "SERVICE_UNAVAILABLE", "Bảng dữ liệu Google Sheets không có dòng tiêu đề.");
  }

  let activeColumn = config.column;
  let activeRows = rows;
  let header = extractCellString(rows[0]?.c?.[0]);

  if (!isMatchingMusicHeader(header, config.expectedHeader)) {
    // Strictly fetch ONLY row 1 headers (A1:AZ1) to discover shifted column — zero participant rows!
    const headersUrl = buildGvizUrl({
      spreadsheetId: config.spreadsheetId,
      gid: config.gid,
      range: "A1:AZ1",
    });
    const headersRaw = await fetchTextWithTimeout(headersUrl, fetchImpl, timeoutMs);
    const headersParsed = parseGvizPayload(headersRaw);
    const headerRowCells = headersParsed.table?.rows?.[0]?.c ?? [];
    const headerCols = headersParsed.table?.cols ?? [];

    let discoveredCol: string | null = null;
    for (let i = 0; i < headerRowCells.length; i += 1) {
      const cellText = extractCellString(headerRowCells[i]);
      if (isMatchingMusicHeader(cellText, config.expectedHeader)) {
        const colId = headerCols[i]?.id?.trim().toUpperCase();
        discoveredCol = colId && /^[A-Z]+$/.test(colId) ? colId : columnIndexToLetter(i);
        break;
      }
    }

    if (!discoveredCol) {
      throw new AppError(502, "SERVICE_UNAVAILABLE", "Cấu trúc cột dữ liệu bài hát không hợp lệ.");
    }

    activeColumn = discoveredCol;
    const discoveredUrl = buildGvizUrl({
      spreadsheetId: config.spreadsheetId,
      gid: config.gid,
      tq: `select ${activeColumn}`,
    });
    const discoveredRaw = await fetchTextWithTimeout(discoveredUrl, fetchImpl, timeoutMs);
    const discoveredParsed = parseGvizPayload(discoveredRaw);
    activeRows = discoveredParsed.table?.rows ?? [];
    header = extractCellString(activeRows[0]?.c?.[0]);
  }

  const rawResponses = activeRows
    .slice(1)
    .map((row) => extractCellString(row?.c?.[0]))
    .filter((value) => value.length > 0);

  return {
    header,
    column: activeColumn,
    rawResponses,
    totalNonEmpty: rawResponses.length,
  };
}
