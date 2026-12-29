import "server-only";
import fs from "fs";
import path from "path";
import rawAudioMap from "./authorized-audio.json";

export interface AuthorizedAudioEntry {
  audioUrl?: string;
  fileName?: string;
  durationSeconds?: number;
  mimeType?: string;
}

export interface ResolvedAudioAsset {
  audioUrl: string | null;
  playable: boolean;
  durationSeconds: number | null;
  mimeType: string | null;
}

const AUTHORIZED_AUDIO_MAP = rawAudioMap as Record<string, AuthorizedAudioEntry>;

function isSafeAudioUrl(url: string): boolean {
  if (url.startsWith("/")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function resolveAuthorizedAudio(
  songId: string,
  options?: {
    audioMap?: Record<string, AuthorizedAudioEntry>;
    baseUrl?: string;
    publicAudioDir?: string;
  },
): ResolvedAudioAsset {
  const map = options?.audioMap ?? AUTHORIZED_AUDIO_MAP;
  const entry = map[songId];
  const baseUrl = (options?.baseUrl ?? process.env.AUTHORIZED_AUDIO_BASE_URL ?? "").trim();
  const publicAudioDir =
    options?.publicAudioDir ?? path.join(process.cwd(), "public", "audio");

  if (entry?.audioUrl && isSafeAudioUrl(entry.audioUrl)) {
    return {
      audioUrl: entry.audioUrl,
      playable: true,
      durationSeconds:
        typeof entry.durationSeconds === "number" && entry.durationSeconds > 0
          ? entry.durationSeconds
          : null,
      mimeType: entry.mimeType ?? "audio/mpeg",
    };
  }

  if (entry?.fileName) {
    const safeFile = path.basename(entry.fileName);
    if (baseUrl && isSafeAudioUrl(baseUrl)) {
      const joined = `${baseUrl.replace(/\/+$/, "")}/${encodeURIComponent(safeFile)}`;
      return {
        audioUrl: joined,
        playable: true,
        durationSeconds: entry.durationSeconds ?? null,
        mimeType: entry.mimeType ?? "audio/mpeg",
      };
    }

    const localPath = path.join(publicAudioDir, safeFile);
    if (fs.existsSync(localPath)) {
      return {
        audioUrl: `/audio/${encodeURIComponent(safeFile)}`,
        playable: true,
        durationSeconds: entry.durationSeconds ?? null,
        mimeType: entry.mimeType ?? "audio/mpeg",
      };
    }
  }

  // Convention check: public/audio/<stable-id>.mp3
  const defaultFile = `${songId}.mp3`;
  if (fs.existsSync(path.join(publicAudioDir, defaultFile))) {
    return {
      audioUrl: `/audio/${encodeURIComponent(defaultFile)}`,
      playable: true,
      durationSeconds: entry?.durationSeconds ?? null,
      mimeType: "audio/mpeg",
    };
  }

  return {
    audioUrl: null,
    playable: false,
    durationSeconds: null,
    mimeType: null,
  };
}
