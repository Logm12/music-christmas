import { PLAYBACK_CONFIG, type PlaybackDTO, type PublicTrackDTO } from "@/shared/contracts";

export function isClientPlaybackFresh(playback: PlaybackDTO, nowMs = Date.now()): boolean {
  const expiresMs = new Date(playback.expires_at).getTime();
  if (Number.isNaN(expiresMs)) return false;
  return expiresMs - nowMs > PLAYBACK_CONFIG.REFRESH_THRESHOLD_SECONDS * 1000;
}

export function shouldRestoreSeekPosition(
  previousAssetId: string | null,
  nextAssetId: string,
  previousTime: number,
): boolean {
  return (
    Boolean(previousAssetId) &&
    previousAssetId === nextAssetId &&
    Number.isFinite(previousTime) &&
    previousTime > 0.5
  );
}

export function getNextQueueIndex(currentIndex: number | null, queueLength: number): number | null {
  if (queueLength <= 0) return null;
  if (currentIndex === null) return 0;
  const nextIdx = currentIndex + 1;
  return nextIdx < queueLength ? nextIdx : null;
}

export function getPreviousQueueIndex(currentIndex: number | null, queueLength: number): number | null {
  if (queueLength <= 0 || currentIndex === null) return null;
  return currentIndex > 0 ? currentIndex - 1 : 0;
}

export function createQueueSnapshot(
  tracks: PublicTrackDTO[],
  selectedTrack: PublicTrackDTO,
): { snapshot: PublicTrackDTO[]; index: number } {
  const existingIdx = tracks.findIndex((item) => item.id === selectedTrack.id);
  if (existingIdx >= 0) {
    return { snapshot: [...tracks], index: existingIdx };
  }
  return { snapshot: [selectedTrack, ...tracks], index: 0 };
}
