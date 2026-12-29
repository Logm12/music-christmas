import "server-only";
import type { EventSettingsRow, TrackRow } from "@/lib/supabase/database.types";
import {
  COVER_TONES,
  EVENT_DEFAULTS,
  GOOGLE_SHEETS_DEFAULTS,
  type CoverTone,
  type PublicEventSettingsDTO,
  type PublicPlaylistDTO,
  type PublicTrackDTO,
} from "@/shared/contracts";
import { resolveAuthorizedAudio } from "./audio-library.service";
import { fetchMusicColumnFromGoogleSheets, type GoogleSheetsConfig } from "./google-sheets.service";
import { enrichSongsWithBoundedConcurrency, lookupSongMetadata } from "./metadata.service";
import { normalizeSongSubmissions, type NormalizedUniqueSong } from "./song-normalizer";
import rawSnapshot from "./playlist-snapshot.json";

export interface PlaylistAuditSummary {
  totalNonEmpty: number;
  validSubmissions: number;
  invalidSubmissions: number;
  duplicateSubmissions: number;
  uniqueSongs: number;
  verifiedMetadataMatches: number;
  ambiguousMatches: number;
  availableArtwork: number;
  playableTracks: number;
  missingAudioTracks: number;
  invalidEntries: string[];
  songs: Array<{
    id: string;
    title: string;
    artist: string;
    selectionCount: number;
    hasArtwork: boolean;
    playable: boolean;
    classification: string;
    album: string | null;
    durationSeconds: number | null;
  }>;
}

interface CacheEntry {
  data: PublicPlaylistDTO;
  cachedAtMs: number;
}

let lastKnownGoodCache: CacheEntry | null = null;

export function clearPlaylistCacheForTests(): void {
  lastKnownGoodCache = null;
}

export function getDefaultPublicEventSettings(): PublicEventSettingsDTO {
  return {
    title: EVENT_DEFAULTS.NAME,
    event_date_label: EVENT_DEFAULTS.SHORT_DATE,
    intro_text: EVENT_DEFAULTS.INTRO,
    accepting_requests: true,
    playlist_enabled: true,
  };
}

export function toPublicEventSettingsDTO(row: EventSettingsRow): PublicEventSettingsDTO {
  return {
    title: row.title,
    event_date_label: row.event_date_label,
    intro_text: row.intro_text,
    accepting_requests: row.accepting_requests,
    playlist_enabled: row.playlist_enabled,
  };
}

export function buildPublicTrackProjection(params: {
  tracks: TrackRow[];
  selectionCounts: Map<string, number>;
  assetDurations: Map<string, number | null>;
}): PublicTrackDTO[] {
  return params.tracks.map((track, index) => {
    const coverTone: CoverTone = COVER_TONES[index % COVER_TONES.length];
    const durationSeconds = track.active_asset_id
      ? (params.assetDurations.get(track.active_asset_id) ?? null)
      : null;

    return {
      id: track.id,
      title: track.title,
      artist: track.artist,
      artists: [track.artist],
      album: null,
      artworkUrl: null,
      audioUrl: null,
      duration: durationSeconds,
      playable: Boolean(track.active_asset_id && durationSeconds),
      version_label: track.version_label,
      selection_count: params.selectionCounts.get(track.id) ?? 0,
      duration_seconds: durationSeconds,
      sort_order: track.sort_order,
      published_at: track.published_at ?? track.created_at,
      cover_tone: coverTone,
      cover_mark: String(index + 1).padStart(2, "0"),
    };
  });
}

export function isValidPublicPlaylistDTO(candidate: unknown): candidate is PublicPlaylistDTO {
  if (!candidate || typeof candidate !== "object") return false;
  const obj = candidate as Partial<PublicPlaylistDTO>;
  if (!obj.event || typeof obj.event !== "object") return false;
  if (!Array.isArray(obj.tracks)) return false;
  if (typeof obj.fetched_at !== "string") return false;

  for (const track of obj.tracks) {
    if (!track || typeof track.id !== "string" || typeof track.title !== "string") {
      return false;
    }
  }
  return true;
}

function getSnapshotFallback(): PublicPlaylistDTO | null {
  const snapshot = rawSnapshot as unknown;
  if (isValidPublicPlaylistDTO(snapshot) && snapshot.tracks.length > 0) {
    return {
      ...snapshot,
      source: "snapshot",
    };
  }
  return null;
}

export async function buildLivePlaylistFromGoogleSheets(options?: {
  sheetsConfig?: Partial<GoogleSheetsConfig>;
  fetchImpl?: typeof fetch;
  metadataFetchImpl?: typeof fetch;
  skipMetadata?: boolean;
}): Promise<{ playlist: PublicPlaylistDTO; audit: PlaylistAuditSummary }> {
  const sheetData = await fetchMusicColumnFromGoogleSheets({
    config: options?.sheetsConfig,
    fetchImpl: options?.fetchImpl,
  });

  const normalized = normalizeSongSubmissions(sheetData.rawResponses);
  const fetchedAt = new Date().toISOString();

  const metadataResults = options?.skipMetadata
    ? normalized.uniqueSongs.map(() => null)
    : await enrichSongsWithBoundedConcurrency(
        normalized.uniqueSongs,
        GOOGLE_SHEETS_DEFAULTS.METADATA_CONCURRENCY,
        (song: NormalizedUniqueSong) =>
          lookupSongMetadata({
            title: song.title,
            artists: song.artists,
            searchQuery: song.searchQuery,
            skipMetadataLookup: song.skipMetadataLookup,
            fetchImpl: options?.metadataFetchImpl,
          }),
      );

  let verifiedMetadataMatches = 0;
  let ambiguousMatches = 0;
  let availableArtwork = 0;
  let playableTracks = 0;

  const auditSongs: PlaylistAuditSummary["songs"] = [];

  const tracks: PublicTrackDTO[] = normalized.uniqueSongs.map((song, index) => {
    const meta = metadataResults[index];
    const audio = resolveAuthorizedAudio(song.id);

    const displayTitle = song.preserveDisplayMeta ? song.title : (meta?.title ?? song.title);
    const displayArtists = song.preserveDisplayMeta
      ? song.artists
      : meta?.artists && meta.artists.length > 0
        ? meta.artists
        : song.artists;
    const artistDisplay =
      displayArtists.length > 0 ? displayArtists.join(", ") : "Chưa rõ nghệ sĩ";
    const durationSeconds = audio.durationSeconds ?? meta?.durationSeconds ?? null;
    const artworkUrl = meta?.artworkUrl ?? null;
    const coverTone: CoverTone = COVER_TONES[index % COVER_TONES.length];

    const classification = meta
      ? "verified_match"
      : song.classification === "partial_match"
        ? "partial_match"
        : "ambiguous_match";

    if (meta) verifiedMetadataMatches += 1;
    if (classification === "ambiguous_match") ambiguousMatches += 1;
    if (artworkUrl) availableArtwork += 1;
    if (audio.playable) playableTracks += 1;

    auditSongs.push({
      id: song.id,
      title: displayTitle,
      artist: artistDisplay,
      selectionCount: song.selectionCount,
      hasArtwork: Boolean(artworkUrl),
      playable: audio.playable,
      classification,
      album: meta?.album ?? null,
      durationSeconds,
    });

    // Strictly sanitized public DTO: no raw submissions, no internal classifications, no PII
    return {
      id: song.id,
      title: displayTitle,
      artist: artistDisplay,
      artists: displayArtists,
      album: meta?.album ?? null,
      artworkUrl,
      audioUrl: audio.audioUrl,
      duration: durationSeconds,
      playable: audio.playable,
      version_label: song.versionLabel,
      selection_count: song.selectionCount,
      duration_seconds: durationSeconds,
      sort_order: index + 1,
      published_at: fetchedAt,
      cover_tone: coverTone,
      cover_mark: String(index + 1).padStart(2, "0"),
    };
  });

  const playlist: PublicPlaylistDTO = {
    event: getDefaultPublicEventSettings(),
    tracks,
    fetched_at: fetchedAt,
    source: "google_sheets",
  };

  const audit: PlaylistAuditSummary = {
    totalNonEmpty: normalized.totalNonEmpty,
    validSubmissions: normalized.validSubmissions,
    invalidSubmissions: normalized.invalidSubmissions,
    duplicateSubmissions: normalized.duplicateSubmissions,
    uniqueSongs: normalized.uniqueSongs.length,
    verifiedMetadataMatches,
    ambiguousMatches,
    availableArtwork,
    playableTracks,
    missingAudioTracks: tracks.length - playableTracks,
    invalidEntries: normalized.invalidEntries,
    songs: auditSongs,
  };

  return { playlist, audit };
}

export async function getPublicPlaylist(options?: {
  forceRefresh?: boolean;
  allowSnapshotFallback?: boolean;
  fetchImpl?: typeof fetch;
  metadataFetchImpl?: typeof fetch;
  nowMs?: number;
  skipMetadata?: boolean;
}): Promise<PublicPlaylistDTO> {
  const nowMs = options?.nowMs ?? Date.now();
  const useCache = !options?.forceRefresh && !options?.fetchImpl;
  const allowSnapshotFallback = options?.allowSnapshotFallback ?? true;

  if (
    useCache &&
    lastKnownGoodCache &&
    nowMs - lastKnownGoodCache.cachedAtMs < GOOGLE_SHEETS_DEFAULTS.CACHE_TTL_MS
  ) {
    return {
      ...lastKnownGoodCache.data,
      source: "cache",
    };
  }

  try {
    const { playlist } = await buildLivePlaylistFromGoogleSheets({
      fetchImpl: options?.fetchImpl,
      metadataFetchImpl: options?.metadataFetchImpl,
      skipMetadata: options?.skipMetadata,
    });

    if (isValidPublicPlaylistDTO(playlist) && playlist.tracks.length > 0) {
      if (!options?.fetchImpl) {
        lastKnownGoodCache = {
          data: playlist,
          cachedAtMs: nowMs,
        };
      }
      return playlist;
    }

    // Do not overwrite a valid LKG cache with an unexpected empty upstream result
    if (lastKnownGoodCache && lastKnownGoodCache.data.tracks.length > 0) {
      return {
        ...lastKnownGoodCache.data,
        source: "cache",
      };
    }

    if (allowSnapshotFallback) {
      const snapshot = getSnapshotFallback();
      if (snapshot) return snapshot;
    }

    return playlist;
  } catch (error) {
    // 1. Prefer in-memory last-known-good cache
    if (lastKnownGoodCache && lastKnownGoodCache.data.tracks.length > 0) {
      return {
        ...lastKnownGoodCache.data,
        source: "cache",
      };
    }

    // 2. Cold-start fallback: sanitized build-time snapshot (no PII)
    if (allowSnapshotFallback) {
      const snapshot = getSnapshotFallback();
      if (snapshot) return snapshot;
    }

    throw error;
  }
}
