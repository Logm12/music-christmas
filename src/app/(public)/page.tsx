import { PlaylistView } from "@/features/tracks/PlaylistView";

export const dynamic = "force-dynamic";

export default function HomePage() {
  // Homepage renders cleanly and immediately independent of /api/playlist.
  // Playlist data loads when the visitor clicks "Mở tại đây".
  return <PlaylistView />;
}
