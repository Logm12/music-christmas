import {
  PLAYBACK_CONFIG,
  type PlaybackDTO,
  type PublicTrackDTO,
  type RepeatMode,
} from "@/shared/contracts";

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

export function isTrackPlayable(track: PublicTrackDTO | null | undefined): boolean {
  if (!track) return false;
  // Support legacy DTOs where `playable` may be undefined in older test fixtures
  if (typeof track.playable === "boolean") {
    return track.playable;
  }
  return Boolean(track.audioUrl);
}

export function findFirstPlayableIndex(queue: PublicTrackDTO[]): number | null {
  for (let i = 0; i < queue.length; i += 1) {
    if (isTrackPlayable(queue[i])) return i;
  }
  return null;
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

export function buildShuffleOrder(
  length: number,
  anchorIndex: number | null,
  rng: () => number = Math.random,
): number[] {
  if (length <= 0) return [];
  const indices = Array.from({ length }, (_, idx) => idx);

  if (anchorIndex !== null && anchorIndex >= 0 && anchorIndex < length) {
    const rest = indices.filter((i) => i !== anchorIndex);
    for (let i = rest.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    return [anchorIndex, ...rest];
  }

  for (let i = indices.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices;
}

export function getNextPlayableIndex(params: {
  queue: PublicTrackDTO[];
  currentIndex: number | null;
  repeatMode: RepeatMode;
  shuffle: boolean;
  shuffleOrder: number[];
  automatic?: boolean;
}): number | null {
  const { queue, currentIndex, repeatMode, shuffle, shuffleOrder, automatic = false } = params;
  if (queue.length === 0) return null;

  if (automatic && repeatMode === "one" && currentIndex !== null && isTrackPlayable(queue[currentIndex])) {
    return currentIndex;
  }

  const order =
    shuffle && shuffleOrder.length === queue.length
      ? shuffleOrder
      : Array.from({ length: queue.length }, (_, idx) => idx);

  const currentPos = currentIndex === null ? -1 : order.indexOf(currentIndex);
  const startPos = currentPos === -1 ? 0 : currentPos + 1;

  for (let pos = startPos; pos < order.length; pos += 1) {
    const idx = order[pos];
    if (isTrackPlayable(queue[idx])) {
      return idx;
    }
  }

  if (repeatMode === "all") {
    for (let pos = 0; pos < Math.min(startPos, order.length); pos += 1) {
      const idx = order[pos];
      if (isTrackPlayable(queue[idx])) {
        return idx;
      }
    }
  }

  return null;
}

export function getPreviousPlayableIndex(params: {
  queue: PublicTrackDTO[];
  currentIndex: number | null;
  repeatMode: RepeatMode;
  shuffle: boolean;
  shuffleOrder: number[];
}): number | null {
  const { queue, currentIndex, repeatMode, shuffle, shuffleOrder } = params;
  if (queue.length === 0) return null;

  const order =
    shuffle && shuffleOrder.length === queue.length
      ? shuffleOrder
      : Array.from({ length: queue.length }, (_, idx) => idx);

  const currentPos = currentIndex === null ? -1 : order.indexOf(currentIndex);
  const startPos = currentPos === -1 ? order.length - 1 : currentPos - 1;

  for (let pos = startPos; pos >= 0; pos -= 1) {
    const idx = order[pos];
    if (isTrackPlayable(queue[idx])) {
      return idx;
    }
  }

  if (repeatMode === "all") {
    for (let pos = order.length - 1; pos > Math.max(-1, startPos); pos -= 1) {
      const idx = order[pos];
      if (isTrackPlayable(queue[idx])) {
        return idx;
      }
    }
  }

  if (currentIndex !== null && isTrackPlayable(queue[currentIndex])) {
    return currentIndex;
  }

  return null;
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
