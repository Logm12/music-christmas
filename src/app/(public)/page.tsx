import { getPublicPlaylist } from "@/server/catalog/playlist.service";
import { PUBLIC_COPY, type PublicPlaylistDTO } from "@/shared/contracts";
import { PlaylistView } from "@/features/tracks/PlaylistView";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let initialData: PublicPlaylistDTO | null = null;
  let loadError: string | null = null;

  try {
    initialData = await getPublicPlaylist();
  } catch {
    loadError = PUBLIC_COPY.PLAYLIST_LOAD_ERROR;
  }

  return <PlaylistView initialData={initialData} loadError={loadError} />;
}
