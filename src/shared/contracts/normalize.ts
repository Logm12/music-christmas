import { EVENT_DEFAULTS } from "./constants";

/**
 * Normalizes Vietnamese text for search & matching:
 * NFD decomposition -> strip combining diacritics -> đ/Đ to d -> lowercase -> collapse whitespace.
 */
export function normalizeSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeRequiredText(value: string): string {
  return value.trim();
}

export function normalizeOptionalText(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export interface CanonicalRequestPayload {
  title: string;
  artist: string;
  reference_url: string | null;
  nickname: string | null;
  selected_track_id: string | null;
}

export function canonicalizeRequestPayload(input: {
  title: string;
  artist: string;
  reference_url?: string | null;
  nickname?: string | null;
  selected_track_id?: string | null;
}): CanonicalRequestPayload {
  return {
    title: normalizeRequiredText(input.title),
    artist: normalizeRequiredText(input.artist),
    reference_url: normalizeOptionalText(input.reference_url),
    nickname: normalizeOptionalText(input.nickname),
    selected_track_id: normalizeOptionalText(input.selected_track_id),
  };
}

export async function computeCanonicalPayloadHash(payload: CanonicalRequestPayload): Promise<string> {
  const serialized = JSON.stringify([
    payload.title,
    payload.artist,
    payload.reference_url,
    payload.nickname,
    payload.selected_track_id,
  ]);
  const bytes = new TextEncoder().encode(serialized);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export function formatVietnamDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: EVENT_DEFAULTS.TIMEZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatDuration(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "—:—";
  }
  const rounded = Math.floor(seconds);
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}
