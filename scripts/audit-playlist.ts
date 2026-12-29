import fs from "fs";
import path from "path";
import { buildLivePlaylistFromGoogleSheets } from "../src/server/catalog/playlist.service";

async function main() {
  console.log("Fetching live Google Sheets column K and enriching metadata (read-only)...");
  const { playlist, audit } = await buildLivePlaylistFromGoogleSheets();

  // 1. Write sanitized public playlist snapshot (zero raw form responses, zero PII)
  const snapshotPath = path.join(process.cwd(), "src", "server", "catalog", "playlist-snapshot.json");
  const snapshotPayload = {
    ...playlist,
    source: "snapshot" as const,
  };
  fs.writeFileSync(snapshotPath, `${JSON.stringify(snapshotPayload, null, 2)}\n`, "utf8");

  // 2. Write concise missing-audio manifest for event owner
  const missingSongs = audit.songs.filter((s) => !s.playable);
  const manifestLines = [
    "# Danh sách tệp âm thanh còn thiếu (Missing-Audio Manifest)",
    "",
    `Cập nhật lúc: ${playlist.fetched_at}`,
    `Tổng số bài hát duy nhất: ${audit.uniqueSongs}`,
    `Đã có bản phát được cấp phép: ${audit.playableTracks}`,
    `Chưa có bản phát: ${audit.missingAudioTracks}`,
    "",
    "## Cách bật phát nhạc (2 bước đơn giản)",
    "",
    "1. Đặt các tệp MP3 được cấp phép vào thư mục `public/audio/` với đúng tên tệp `<id>.mp3` như bảng dưới đây (hoặc tải lên CDN/Storage riêng và đặt biến môi trường `AUTHORIZED_AUDIO_BASE_URL`).",
    "2. Hoặc khai báo URL trực tiếp trong `src/server/catalog/authorized-audio.json` theo mẫu:",
    "",
    "```json",
    "{",
    '  "sp-phai-lon-roi-orange": {',
    '    "audioUrl": "https://your-authorized-storage.example/phai-lon-roi.mp3",',
    '    "durationSeconds": 219',
    "  }",
    "}",
    "```",
    "",
    "> Lưu ý: Hệ thống không sử dụng bản xem trước 30 giây từ iTunes hoặc nguồn phát trái phép. Bài hát chưa có bản phát vẫn hiển thị đầy đủ thông tin, ảnh bìa và trạng thái \"Chưa có bản phát\".",
    "",
    "## Danh sách chi tiết",
    "",
    "| # | ID ổn định | Tên bài hát | Nghệ sĩ | Tên tệp mong đợi | Ảnh bìa |",
    "|---|-----------|-------------|---------|------------------|---------|",
    ...missingSongs.map(
      (s, i) =>
        `| ${i + 1} | \`${s.id}\` | ${s.title.replace(/\|/g, "\\|")} | ${s.artist.replace(/\|/g, "\\|")} | \`public/audio/${s.id}.mp3\` | ${s.hasArtwork ? "Có" : "Fallback"} |`,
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
        uniqueSongs: audit.uniqueSongs,
        verifiedMetadataMatches: audit.verifiedMetadataMatches,
        ambiguousMatches: audit.ambiguousMatches,
        availableArtwork: audit.availableArtwork,
        playableTracks: audit.playableTracks,
        missingAudioTracks: audit.missingAudioTracks,
        invalidEntries: audit.invalidEntries,
      },
      null,
      2,
    ),
  );
  console.log(`Saved sanitized snapshot -> ${snapshotPath}`);
  console.log(`Saved missing-audio manifest -> ${manifestPath}`);
}

main().catch((error) => {
  console.error("Audit failed:", error);
  process.exit(1);
});
