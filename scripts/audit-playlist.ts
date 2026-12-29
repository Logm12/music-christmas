import fs from "fs";
import path from "path";
import { validateMp3Buffer } from "../src/lib/storage/mp3-validator";
import { buildLivePlaylistFromGoogleSheets } from "../src/server/catalog/playlist.service";

function buildAuthorizedAudioMap(): Record<
  string,
  { audioUrl: string; fileName: string; durationSeconds?: number; mimeType: string }
> {
  const map: Record<
    string,
    { audioUrl: string; fileName: string; durationSeconds?: number; mimeType: string }
  > = {};

  const dirs: Array<{ dir: string; urlPrefix: string }> = [
    { dir: path.join(process.cwd(), "public", "music"), urlPrefix: "/music" },
    { dir: path.join(process.cwd(), "public", "audio"), urlPrefix: "/audio" },
  ];

  for (const { dir, urlPrefix } of dirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs
      .readdirSync(dir)
      .filter((f) => f.toLowerCase().endsWith(".mp3"))
      .sort();

    for (const fileName of files) {
      const id = path.basename(fileName, path.extname(fileName));
      if (map[id]) continue;
      const fullPath = path.join(dir, fileName);
      const buf = fs.readFileSync(fullPath);
      const validation = validateMp3Buffer(new Uint8Array(buf));
      map[id] = {
        audioUrl: `${urlPrefix}/${encodeURIComponent(fileName)}`,
        fileName,
        ...(validation.valid ? { durationSeconds: validation.durationSeconds } : {}),
        mimeType: "audio/mpeg",
      };
    }
  }

  return map;
}

async function main() {
  // 1. Scan & validate local authorized MP3 files and update authorized-audio.json
  const audioMap = buildAuthorizedAudioMap();
  const audioMapPath = path.join(process.cwd(), "src", "server", "catalog", "authorized-audio.json");
  fs.writeFileSync(audioMapPath, `${JSON.stringify(audioMap, null, 2)}\n`, "utf8");
  console.log(`Updated authorized-audio.json with ${Object.keys(audioMap).length} MP3 files.`);

  console.log("Fetching live Google Sheets column K and enriching metadata (read-only)...");
  const { playlist, audit } = await buildLivePlaylistFromGoogleSheets();

  // Inject freshly scanned audioMap durations/URLs into snapshot immediately (since JSON import was cached at module load)
  const patchedTracks = playlist.tracks.map((track) => {
    const entry = audioMap[track.id];
    if (!entry) return track;
    return {
      ...track,
      audioUrl: entry.audioUrl,
      playable: true,
      duration: entry.durationSeconds ?? track.duration,
      duration_seconds: entry.durationSeconds ?? track.duration_seconds,
    };
  });

  const patchedPlaylist = {
    ...playlist,
    tracks: patchedTracks,
  };

  // 2. Write sanitized public playlist snapshot (zero raw form responses, zero PII)
  const snapshotPath = path.join(process.cwd(), "src", "server", "catalog", "playlist-snapshot.json");
  const snapshotPayload = {
    ...patchedPlaylist,
    source: "snapshot" as const,
  };
  fs.writeFileSync(snapshotPath, `${JSON.stringify(snapshotPayload, null, 2)}\n`, "utf8");

  // 3. Write updated audio manifest for event owner
  const playableCount = patchedTracks.filter((t) => t.playable).length;
  const missingSongs = patchedTracks.filter((t) => !t.playable);
  const manifestLines = [
    "# Danh sách tệp âm thanh sự kiện (Audio Manifest)",
    "",
    `Cập nhật lúc: ${playlist.fetched_at}`,
    `Tổng số bài hát duy nhất: ${patchedTracks.length}`,
    `Đã có bản phát được cấp phép: ${playableCount}`,
    `Chưa có bản phát: ${missingSongs.length}`,
    "",
    "## Trạng thái thư viện âm thanh",
    "",
    missingSongs.length === 0
      ? "Tất cả bài hát trong playlist đều đã có tệp MP3 hợp lệ trong `public/music/` và đã được ánh xạ trong `src/server/catalog/authorized-audio.json`."
      : "Các bài hát dưới đây chưa có tệp MP3 trong `public/music/`.",
    "",
    "| # | ID ổn định | Tên bài hát | Nghệ sĩ | Nguồn phát | Ảnh bìa |",
    "|---|-----------|-------------|---------|------------|---------|",
    ...patchedTracks.map(
      (s, i) =>
        `| ${i + 1} | \`${s.id}\` | ${s.title.replace(/\|/g, "\\|")} | ${s.artist.replace(/\|/g, "\\|")} | ${s.audioUrl ? `\`${s.audioUrl}\`` : "Chưa có"} | ${s.artworkUrl ? "Có" : "Fallback"} |`,
    ),
    "",
  ];

  const manifestPath = path.join(process.cwd(), "docs", "operations", "MISSING_AUDIO_MANIFEST.md");
  fs.writeFileSync(manifestPath, `${manifestLines.join("\n")}\n`, "utf8");

  console.log("=== AUDIT SUMMARY ===");
  console.log(
    JSON.stringify(
      {
        totalNonEmpty: audit.totalNonEmpty,
        validSubmissions: audit.validSubmissions,
        invalidSubmissions: audit.invalidSubmissions,
        duplicateSubmissions: audit.duplicateSubmissions,
        uniqueSongs: patchedTracks.length,
        verifiedMetadataMatches: audit.verifiedMetadataMatches,
        ambiguousMatches: audit.ambiguousMatches,
        availableArtwork: patchedTracks.filter((t) => Boolean(t.artworkUrl)).length,
        playableTracks: playableCount,
        missingAudioTracks: missingSongs.length,
        invalidEntries: audit.invalidEntries,
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("Audit failed:", error);
  process.exit(1);
});
