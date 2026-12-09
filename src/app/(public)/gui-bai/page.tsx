import { getPublicPlaylist } from "@/server/catalog/playlist.service";
import type { PublicTrackDTO } from "@/shared/contracts";
import { SubmitRequestForm } from "@/features/requests/SubmitRequestForm";

export const dynamic = "force-dynamic";

export default async function SubmitSongPage() {
  let publishedTracks: PublicTrackDTO[] = [];
  let acceptingRequests = true;

  try {
    const playlist = await getPublicPlaylist();
    publishedTracks = playlist.tracks;
    acceptingRequests = playlist.event.accepting_requests;
  } catch {
    // Allow form to render even if playlist metadata query fails; server POST remains authoritative.
  }

  return (
    <SubmitRequestForm
      publishedTracks={publishedTracks}
      acceptingRequests={acceptingRequests}
    />
  );
}
