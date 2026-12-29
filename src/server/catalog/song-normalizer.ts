import { normalizeSearchText } from "@/shared/contracts";
import rawOverrides from "./song-overrides.json";

export type InternalSongClassification =
  | "verified_match"
  | "partial_match"
  | "ambiguous_match"
  | "invalid_response"
  | "duplicate_submission"
  | "missing_authorized_audio";

export interface SongOverrideEntry {
  id?: string;
  title?: string;
  artists?: string[];
  versionLabel?: string | null;
  searchQuery?: string;
  classification?: InternalSongClassification;
  skipMetadataLookup?: boolean;
  preserveDisplayMeta?: boolean;
}

const SONG_OVERRIDES: Record<string, SongOverrideEntry> = Object.fromEntries(
  Object.entries(rawOverrides as Record<string, SongOverrideEntry>).map(([key, value]) => [
    normalizeSearchText(key),
    value,
  ]),
);

const INVALID_EXACT_VALUES = new Set([
  "khong co",
  "ko co",
  "k co",
  "chua co",
  "khong",
  "ko",
  "none",
  "no",
  "n/a",
  "na",
  "nil",
  "null",
  "khong biet",
  "chua nghi ra",
  "bai nao cung duoc",
]);

const ARTIST_ALIAS_MAP: Record<string, string> = {
  "soobin hoang son": "soobin",
  "ng lam thao tam": "thao tam",
  "nguyen lam thao tam": "thao tam",
  "bui truong linh": "buitruonglinh",
  "cody nam vo": "codynamvo",
  "g dragon": "g-dragon",
  "grey d": "grey d",
};

const VERSION_KEYWORD_RE =
  /\b(live|remix|acoustic|cover|slowed|sped\s*up|instrumental|karaoke|ver(?:sion)?|ost|soundtrack|theme\s+song|demo|intro|outro)\b/i;

const HYPHENATED_PREFIX_TOKENS = new Set([
  "g",
  "m",
  "j",
  "k",
  "r",
  "t",
  "v",
  "x",
  "lo",
  "hi",
  "re",
  "co",
  "ex",
  "wi",
  "ti",
]);

const HYPHENATED_SUFFIX_TOKENS = new Set(["tp", "pop", "fi", "hop", "b", "d", "x", "z"]);

export interface ParsedSongSubmission {
  raw: string;
  cleaned: string;
  id?: string;
  title: string;
  artists: string[];
  versionLabel: string | null;
  searchQuery: string;
  skipMetadataLookup: boolean;
  preserveDisplayMeta?: boolean;
  initialClassification: InternalSongClassification;
}

export interface NormalizedUniqueSong {
  id: string;
  title: string;
  artists: string[];
  artistDisplay: string;
  versionLabel: string | null;
  selectionCount: number;
  searchQuery: string;
  skipMetadataLookup: boolean;
  preserveDisplayMeta?: boolean;
  classification: InternalSongClassification;
  firstIndex: number;
}

export interface NormalizationPipelineResult {
  totalNonEmpty: number;
  validSubmissions: number;
  invalidSubmissions: number;
  duplicateSubmissions: number;
  uniqueSongs: NormalizedUniqueSong[];
  invalidEntries: string[];
}

export function cleanRawSubmission(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\p{Extended_Pictographic}|\uFE0F/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[“”"']+|[“”"']+$/g, "")
    .trim();
}

export function isInvalidSubmission(cleaned: string): boolean {
  if (!cleaned) return true;
  if (/^[\d\s.,!?@#$%^&*()_+\-=/\\[\]{};:'"<>|~`]+$/.test(cleaned)) return true;

  const norm = normalizeSearchText(cleaned);
  if (!norm || norm.length < 2) return true;
  if (INVALID_EXACT_VALUES.has(norm)) return true;

  // Reject emails and phone numbers
  if (/\S+@\S+\.\S+/.test(cleaned)) return true;
  if (/^(?:\+?84|0)[\d\s.-]{8,12}$/.test(cleaned)) return true;

  return false;
}

function smartCapitalizeIfAllLower(text: string): string {
  const lettersOnly = text.replace(/[^\p{L}]/gu, "");
  if (!lettersOnly) return text;
  const isAllLower = lettersOnly === lettersOnly.toLocaleLowerCase("vi");
  if (!isAllLower) return text;

  return text
    .split(/\s+/)
    .map((word) => {
      if (!word) return word;
      const first = word.charAt(0).toLocaleUpperCase("vi");
      return first + word.slice(1);
    })
    .join(" ");
}

function stripSurroundingQuotes(text: string): string {
  return text.replace(/^[“”"']+|[“”"']+$/g, "").trim();
}

/**
 * Splits "Title - Artist" safely across -, –, —, | without breaking hyphenated
 * names such as "G-Dragon", "M-TP", "K-Pop", "Lo-fi", or "J-Hope".
 */
function splitTitleAndArtist(cleaned: string): { titlePart: string; artistPart: string | null } {
  // Priority 1: Explicit spaced dashes or pipe / en-dash / em-dash
  const spacedMatch = cleaned.match(/^(.+?)\s*[–—|]\s*(.+)$/);
  if (spacedMatch) {
    return {
      titlePart: stripSurroundingQuotes(spacedMatch[1]),
      artistPart: stripSurroundingQuotes(spacedMatch[2]),
    };
  }

  // Priority 2: ASCII hyphen with at least one surrounding space (e.g. "Tìm em- Hngle", "Nếu ngày ấy -Soobin")
  const hyphenSpacedMatch = cleaned.match(/^(.+?)(?:\s+-\s+|\s+-|-\s+)(.+)$/);
  if (hyphenSpacedMatch) {
    return {
      titlePart: stripSurroundingQuotes(hyphenSpacedMatch[1]),
      artistPart: stripSurroundingQuotes(hyphenSpacedMatch[2]),
    };
  }

  // Priority 3: Unspaced hyphen (e.g. "Hết thương cạn nhớ-Đức Phúc")
  // Avoid splitting tokens like "G-Dragon", "M-TP", "Lo-fi"
  const unspacedMatches = [...cleaned.matchAll(/-/g)];
  for (const match of unspacedMatches) {
    const idx = match.index ?? -1;
    if (idx <= 0 || idx >= cleaned.length - 1) continue;

    const leftAll = cleaned.slice(0, idx).trim();
    const rightAll = cleaned.slice(idx + 1).trim();
    const leftToken = (leftAll.split(/\s+/).pop() ?? "").toLowerCase();
    const rightToken = (rightAll.split(/\s+/)[0] ?? "").toLowerCase();

    if (HYPHENATED_PREFIX_TOKENS.has(leftToken) || HYPHENATED_SUFFIX_TOKENS.has(rightToken)) {
      continue;
    }

    if (leftAll.length >= 2 && rightAll.length >= 2) {
      return {
        titlePart: stripSurroundingQuotes(leftAll),
        artistPart: stripSurroundingQuotes(rightAll),
      };
    }
  }

  return { titlePart: cleaned, artistPart: null };
}

export function splitArtists(artistRaw: string | null): string[] {
  if (!artistRaw) return [];
  const cleaned = artistRaw
    .replace(/^(?:của|by|từ)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];

  return cleaned
    .split(/\s*(?:,|&|\b(?:ft|feat|featuring)\b\.?)\s*/i)
    .map((part) => stripSurroundingQuotes(part).replace(/\.$/, "").trim())
    .filter((part) => part.length > 0 && !/^\d+\s*pictures?$/i.test(part));
}

function extractVersionLabel(title: string): { baseTitle: string; versionLabel: string | null } {
  const match = title.match(/\(([^)]+)\)\s*$/);
  if (!match) return { baseTitle: title, versionLabel: null };

  const inside = match[1].trim();
  // Keep year/title parentheticals like "(Untitled, 2014)"
  if (!VERSION_KEYWORD_RE.test(inside) || /\buntitled\b/i.test(inside)) {
    return { baseTitle: title, versionLabel: null };
  }

  const baseTitle = title.slice(0, match.index).trim();
  if (!baseTitle) return { baseTitle: title, versionLabel: null };
  return { baseTitle, versionLabel: inside };
}

function extractTrailingParenthesizedArtist(cleaned: string): {
  titlePart: string;
  artistPart: string | null;
} {
  const match = cleaned.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!match) return { titlePart: cleaned, artistPart: null };

  const base = match[1].trim();
  const inside = match[2].trim();

  if (!base || !inside || VERSION_KEYWORD_RE.test(inside) || /^\d{4}$/.test(inside)) {
    return { titlePart: cleaned, artistPart: null };
  }

  return {
    titlePart: stripSurroundingQuotes(base),
    artistPart: stripSurroundingQuotes(inside),
  };
}

export function canonicalizeArtistKey(artist: string): string {
  const norm = normalizeSearchText(artist).replace(/\./g, "").trim();
  return ARTIST_ALIAS_MAP[norm] ?? norm;
}

export function buildSongDedupeKey(
  title: string,
  artists: string[],
  versionLabel: string | null,
): string {
  const titleKey = normalizeSearchText(title)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const versionKey = versionLabel ? normalizeSearchText(versionLabel) : "";

  if (artists.length === 0) {
    return `${titleKey}::__no_artist__::${versionKey}`;
  }

  const canonicalArtists = Array.from(new Set(artists.map(canonicalizeArtistKey)))
    .filter(Boolean)
    .sort();
  return `${titleKey}::${canonicalArtists.join("+")}::${versionKey}`;
}

export function createStableSongId(
  title: string,
  artists: string[],
  versionLabel: string | null,
): string {
  const parts = [title];
  if (artists.length > 0) parts.push(artists[0]);
  if (versionLabel) parts.push(versionLabel);

  const slug = normalizeSearchText(parts.join(" "))
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);

  if (!slug) {
    // Non-Latin fallback hash (deterministic FNV-1a 32-bit)
    const input = `${title}|${artists.join(",")}|${versionLabel ?? ""}`;
    let hash = 0x811c9dc5;
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 0x01000193);
    }
    return `sp-${(hash >>> 0).toString(16)}`;
  }

  return `sp-${slug}`;
}

export function parseSongSubmission(
  raw: string,
  overrides: Record<string, SongOverrideEntry> = SONG_OVERRIDES,
): ParsedSongSubmission | null {
  const cleaned = cleanRawSubmission(raw);
  if (isInvalidSubmission(cleaned)) return null;

  const overrideKey = normalizeSearchText(cleaned);
  const override = overrides[overrideKey];
  if (override && (override.title || override.artists || override.id)) {
    const title = override.title ?? cleaned;
    const artists = override.artists ?? [];
    const versionLabel = override.versionLabel ?? null;
    return {
      raw,
      cleaned,
      id: override.id,
      title,
      artists,
      versionLabel,
      searchQuery: override.searchQuery ?? `${title} ${artists.join(" ")}`.trim(),
      skipMetadataLookup: Boolean(override.skipMetadataLookup),
      preserveDisplayMeta: Boolean(override.preserveDisplayMeta),
      initialClassification:
        override.classification ?? (artists.length > 0 ? "partial_match" : "ambiguous_match"),
    };
  }

  // Strip optional trailing submitter phrase: "Hãy trao cho em từ Sweetiebooth"
  const withoutSubmitter = cleaned.replace(/\s+từ\s+[A-Za-z0-9_.\s]+$/i, (matched) => {
    const remainder = matched.replace(/^\s+từ\s+/i, "").trim();
    // Only strip short handle-like words without spaces
    return remainder.includes(" ") ? matched : "";
  });

  let { titlePart, artistPart } = splitTitleAndArtist(withoutSubmitter);
  if (!artistPart) {
    const paren = extractTrailingParenthesizedArtist(withoutSubmitter);
    titlePart = paren.titlePart;
    artistPart = paren.artistPart;
  }

  titlePart = titlePart.replace(/^Bài\s+/i, "").trim();
  const { baseTitle, versionLabel } = extractVersionLabel(titlePart);
  const title = smartCapitalizeIfAllLower(baseTitle);
  const artists = splitArtists(artistPart);

  return {
    raw,
    cleaned,
    title,
    artists,
    versionLabel,
    searchQuery: `${title} ${artists.join(" ")}`.trim(),
    skipMetadataLookup: artists.length === 0,
    initialClassification: artists.length > 0 ? "partial_match" : "ambiguous_match",
  };
}

export function normalizeSongSubmissions(
  rawResponses: string[],
  overrides: Record<string, SongOverrideEntry> = SONG_OVERRIDES,
): NormalizationPipelineResult {
  const uniqueMap = new Map<string, NormalizedUniqueSong>();
  const usedIds = new Set<string>();
  const invalidEntries: string[] = [];
  let validSubmissions = 0;
  let duplicateSubmissions = 0;

  for (let i = 0; i < rawResponses.length; i += 1) {
    const raw = rawResponses[i] ?? "";
    const parsed = parseSongSubmission(raw, overrides);
    if (!parsed) {
      invalidEntries.push(raw);
      continue;
    }

    validSubmissions += 1;
    const dedupeKey = buildSongDedupeKey(parsed.title, parsed.artists, parsed.versionLabel);
    const existing = uniqueMap.get(dedupeKey);

    if (existing) {
      existing.selectionCount += 1;
      duplicateSubmissions += 1;
      continue;
    }

    const baseId = parsed.id ?? createStableSongId(parsed.title, parsed.artists, parsed.versionLabel);
    let id = baseId;
    let suffix = 2;
    while (usedIds.has(id)) {
      id = `${baseId}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(id);

    uniqueMap.set(dedupeKey, {
      id,
      title: parsed.title,
      artists: parsed.artists,
      artistDisplay: parsed.artists.length > 0 ? parsed.artists.join(", ") : "Chưa rõ nghệ sĩ",
      versionLabel: parsed.versionLabel,
      selectionCount: 1,
      searchQuery: parsed.searchQuery,
      skipMetadataLookup: parsed.skipMetadataLookup,
      preserveDisplayMeta: Boolean(parsed.preserveDisplayMeta),
      classification: parsed.initialClassification,
      firstIndex: i,
    });
  }

  return {
    totalNonEmpty: rawResponses.filter((r) => r.trim().length > 0).length,
    validSubmissions,
    invalidSubmissions: invalidEntries.length,
    duplicateSubmissions,
    uniqueSongs: Array.from(uniqueMap.values()),
    invalidEntries,
  };
}
