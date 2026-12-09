import "server-only";
import { revalidateTag } from "next/cache";
import { PLAYBACK_CONFIG } from "@/shared/contracts";

export function invalidatePublicPlaylistCache(): void {
  try {
    revalidateTag(PLAYBACK_CONFIG.PUBLIC_PLAYLIST_CACHE_TAG);
  } catch {
    // No-op when invoked outside a Next.js request context (e.g., Vitest).
  }
}
