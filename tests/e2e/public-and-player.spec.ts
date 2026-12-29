import { expect, test } from "@playwright/test";
import { generateValidMp3Buffer } from "../fixtures/audio/generate-mp3";
import {
  PUBLIC_COPY,
  type PublicPlaylistDTO,
  type PublicTrackDTO,
} from "../../src/shared/contracts";

function makeTrack(overrides: Partial<PublicTrackDTO> & { id: string; title: string; artist: string }): PublicTrackDTO {
  return {
    artists: [overrides.artist],
    album: "Album 2026",
    artworkUrl: null,
    audioUrl: null,
    duration: 4,
    playable: false,
    version_label: null,
    selection_count: 1,
    duration_seconds: 4,
    sort_order: 1,
    published_at: "2026-12-20T10:00:00.000Z",
    cover_tone: "a",
    cover_mark: "01",
    ...overrides,
  };
}

const SAMPLE_TRACKS: PublicTrackDTO[] = [
  makeTrack({
    id: "sp-phai-lon-roi-orange",
    title: "Phải lớn rồi",
    artist: "Orange",
    audioUrl: "http://127.0.0.1:3100/__test-audio/track-1.mp3",
    playable: true,
    sort_order: 1,
    cover_tone: "a",
    cover_mark: "01",
  }),
  makeTrack({
    id: "sp-chua-co-ban-phat",
    title: "Bài chưa có bản phát",
    artist: "Nghệ sĩ B",
    artworkUrl: "http://127.0.0.1:3100/__test-img/broken.jpg",
    audioUrl: null,
    playable: false,
    sort_order: 2,
    cover_tone: "b",
    cover_mark: "02",
  }),
  makeTrack({
    id: "sp-tim-em-hngle",
    title: "Tìm Em (feat. Bảo Anh)",
    artist: "Hngle",
    artists: ["Hngle", "Bảo Anh"],
    audioUrl: "http://127.0.0.1:3100/__test-audio/track-3.mp3",
    playable: true,
    sort_order: 3,
    cover_tone: "c",
    cover_mark: "03",
  }),
  makeTrack({
    id: "sp-midnight-city-m83",
    title: "Midnight City",
    artist: "M83",
    audioUrl: "http://127.0.0.1:3100/__test-audio/track-4.mp3",
    playable: true,
    sort_order: 4,
    cover_tone: "a",
    cover_mark: "04",
  }),
  makeTrack({
    id: "sp-who-knows-daniel-caesar",
    title: "Who Knows",
    artist: "Daniel Caesar",
    playable: false,
    sort_order: 5,
    cover_tone: "b",
    cover_mark: "05",
  }),
  makeTrack({
    id: "sp-mat-ket-noi-duong-domic",
    title: "Mất Kết Nối",
    artist: "Dương Domic",
    playable: false,
    sort_order: 6,
    cover_tone: "c",
    cover_mark: "06",
  }),
  makeTrack({
    id: "sp-cho-anh-nhe-hoang-dung",
    title: "Chờ Anh Nhé",
    artist: "Hoàng Dũng",
    playable: false,
    sort_order: 7,
    cover_tone: "a",
    cover_mark: "07",
  }),
  makeTrack({
    id: "sp-she-will-be-loved-maroon-5",
    title: "She Will Be Loved",
    artist: "Maroon 5",
    playable: false,
    sort_order: 8,
    cover_tone: "b",
    cover_mark: "08",
  }),
];

const SAMPLE_PLAYLIST: PublicPlaylistDTO = {
  event: {
    title: "Secret Playlist — 29.12.2026",
    event_date_label: "29.12.26",
    intro_text: "Mỗi bài hát là một câu chuyện được gửi đến đêm nhạc.",
    accepting_requests: true,
    playlist_enabled: true,
  },
  tracks: SAMPLE_TRACKS,
  fetched_at: "2026-12-20T12:00:00.000Z",
  source: "google_sheets",
};

async function installAudioRoutes(page: import("@playwright/test").Page) {
  const mp3Buffer = Buffer.from(generateValidMp3Buffer(4));
  await page.route("**/__test-audio/*.mp3", async (route) => {
    const range = route.request().headers()["range"];
    if (range && range.startsWith("bytes=")) {
      const [startStr, endStr] = range.replace("bytes=", "").split("-");
      const start = Number(startStr) || 0;
      const end = endStr ? Math.min(Number(endStr), mp3Buffer.length - 1) : mp3Buffer.length - 1;
      const slice = mp3Buffer.subarray(start, end + 1);
      await route.fulfill({
        status: 206,
        headers: {
          "Content-Type": "audio/mpeg",
          "Accept-Ranges": "bytes",
          "Content-Range": `bytes ${start}-${end}/${mp3Buffer.length}`,
          "Content-Length": String(slice.length),
        },
        body: slice,
      });
      return;
    }

    await route.fulfill({
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Accept-Ranges": "bytes",
        "Content-Length": String(mp3Buffer.length),
      },
      body: mp3Buffer,
    });
  });

  await page.route("**/__test-img/broken.jpg", async (route) => {
    await route.fulfill({ status: 404, body: "Not found" });
  });
}

test.describe("Secret Playlist 2026 — Inline Reveal, Search, Carousel & Player E2E", () => {
  test("preserves homepage, removes 3 legacy elements, shows single 'Mở tại đây' CTA with no initial error", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.goto("/");

    // Preserved identity
    await expect(page.getByText("GIÁNG SINH 2026")).toBeVisible();
    await expect(page.getByRole("heading", { name: /Secret\s*Playlist\./i })).toBeVisible();
    await expect(page.getByText("MỘT ĐÊM NHẠC · NHIỀU CÂU CHUYỆN")).toBeVisible();

    // 3 removed elements must NOT appear
    await expect(page.getByText("Gửi bài hát của bạn")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Nghe", exact: true })).toHaveCount(0);
    await expect(page.getByText(PUBLIC_COPY.PLAYLIST_LOAD_ERROR)).toHaveCount(0);

    // Exactly ONE primary CTA
    const cta = page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN });
    await expect(cta).toHaveCount(1);
    await expect(cta).toBeVisible();
    await expect(cta).toHaveAttribute("aria-expanded", "false");
    expect(consoleErrors).toEqual([]);
  });

  test("expands inline, handles carousel, Show All grid, Vietnamese accent-insensitive search & clear", async ({
    page,
  }) => {
    await installAudioRoutes(page);
    await page.route("**/api/playlist", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(SAMPLE_PLAYLIST),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");

    await page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN }).click();
    await expect(page.getByRole("button", { name: PUBLIC_COPY.CTA_COLLAPSE })).toHaveAttribute(
      "aria-expanded",
      "true",
    );

    const section = page.getByTestId("dark-playlist-section");
    await expect(section.getByRole("heading", { name: PUBLIC_COPY.PLAYLIST_HEADING })).toBeVisible();
    await expect(section.getByTestId("playlist-count")).toContainText("8 bài hát");
    await expect(section.getByText("Phải lớn rồi")).toBeVisible();
    await expect(section.getByText(PUBLIC_COPY.MISSING_AUDIO_BADGE).first()).toBeVisible();

    // Verify broken artwork fell back cleanly to Secret Playlist cover
    const fallbackCover = section.locator('[data-track-id="sp-chua-co-ban-phat"] [role="img"]');
    await expect(fallbackCover).toBeVisible();

    // Carousel navigation next & prev
    const nextBtn = page.getByRole("button", { name: "Cuộn tiếp theo" });
    await expect(nextBtn).toBeVisible();
    await nextBtn.click();
    await expect(page.getByRole("button", { name: "Cuộn về trước" })).toBeVisible();

    // Show All -> responsive grid + search
    await page.getByRole("button", { name: PUBLIC_COPY.SHOW_ALL }).click();
    await expect(page.getByTestId("playlist-grid")).toBeVisible();
    const searchInput = page.getByPlaceholder(PUBLIC_COPY.SEARCH_PLACEHOLDER);

    // Unaccented Vietnamese search
    await searchInput.fill("phai lon roi");
    await expect(page.getByTestId("music-card")).toHaveCount(1);
    await expect(section.getByText("Phải lớn rồi")).toBeVisible();

    // Accented Vietnamese search
    await searchInput.fill("Mất Kết Nối");
    await expect(page.getByTestId("music-card")).toHaveCount(1);
    await expect(section.getByText("Mất Kết Nối")).toBeVisible();

    // Empty search
    await searchInput.fill("khong ton tai xyz");
    await expect(page.getByText(PUBLIC_COPY.SEARCH_EMPTY_V2)).toBeVisible();

    // Clear search
    await page.getByRole("button", { name: "Xóa tìm kiếm" }).click();
    await expect(page.getByTestId("music-card")).toHaveCount(8);

    // Return to carousel
    await page.getByRole("button", { name: PUBLIC_COPY.COLLAPSE_LIST }).click();
    await expect(page.getByTestId("music-carousel")).toBeVisible();
  });

  test("plays audio, skips unplayable tracks, supports shuffle/repeat/volume/mute, keeps single <audio> across collapse/reopen", async ({
    page,
  }) => {
    await installAudioRoutes(page);
    await page.route("**/api/playlist", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(SAMPLE_PLAYLIST),
      });
    });

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN }).click();
    await expect(page.getByTestId("music-card").first()).toBeVisible();

    // Verify strictly 1 <audio> element
    await expect(page.locator("audio")).toHaveCount(1);

    // Play track 1
    await page.getByRole("button", { name: "Phát Phải lớn rồi" }).click();
    const playerBar = page.getByTestId("audio-player-bar");
    await expect(playerBar).toBeVisible();
    await expect(playerBar).toContainText("Phải lớn rồi");

    // Verify real playback advances currentTime
    await expect
      .poll(async () => page.evaluate(() => document.querySelector("audio")?.currentTime ?? 0), {
        timeout: 5000,
      })
      .toBeGreaterThan(0.05);

    // Pause & Resume
    await playerBar.getByRole("button", { name: "Tạm dừng" }).click();
    await expect(playerBar.getByRole("button", { name: "Phát nhạc" })).toBeVisible();
    await playerBar.getByRole("button", { name: "Phát nhạc" }).click();

    // Shuffle & Repeat mode cycle (off -> all -> one -> off)
    const shuffleBtn = playerBar.getByRole("button", { name: "Phát ngẫu nhiên" });
    await shuffleBtn.click();
    await expect(shuffleBtn).toHaveAttribute("aria-pressed", "true");
    await shuffleBtn.click();
    await expect(shuffleBtn).toHaveAttribute("aria-pressed", "false");

    const repeatBtn = playerBar.locator("button[data-repeat-mode]");
    await expect(repeatBtn).toHaveAttribute("data-repeat-mode", "off");
    await repeatBtn.click();
    await expect(repeatBtn).toHaveAttribute("data-repeat-mode", "all");
    await repeatBtn.click();
    await expect(repeatBtn).toHaveAttribute("data-repeat-mode", "one");
    await repeatBtn.click();
    await expect(repeatBtn).toHaveAttribute("data-repeat-mode", "off");

    // Mute & unmute + volume
    await playerBar.getByRole("button", { name: "Tắt tiếng" }).click();
    await expect(playerBar.getByRole("button", { name: "Bật tiếng" })).toBeVisible();
    await playerBar.getByRole("button", { name: "Bật tiếng" }).click();

    // Next skips unplayable track #2 and lands on playable track #3 ("Tìm Em")
    await playerBar.getByRole("button", { name: "Bài tiếp theo" }).click();
    await expect(playerBar).toContainText("Tìm Em");

    // Collapse playlist while playing -> playback must continue!
    await page.getByRole("button", { name: PUBLIC_COPY.CTA_COLLAPSE }).click();
    await expect(page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN })).toBeVisible();
    await expect(playerBar).toContainText("Tìm Em");
    const isPausedAfterCollapse = await page.evaluate(() => document.querySelector("audio")?.paused);
    expect(isPausedAfterCollapse).toBe(false);

    // Reopen playlist -> active track preserved
    await page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN }).click();
    await expect(page.locator('[data-track-id="sp-tim-em-hngle"]')).toHaveAttribute(
      "data-active",
      "true",
    );

    // Typing Space inside search must NOT pause playback
    await page.getByRole("button", { name: PUBLIC_COPY.SHOW_ALL }).click();
    const searchInput = page.getByPlaceholder(PUBLIC_COPY.SEARCH_PLACEHOLDER);
    await searchInput.focus();
    await searchInput.type("tim em");
    const pausedAfterTypingSpace = await page.evaluate(
      () => document.querySelector("audio")?.paused,
    );
    expect(pausedAfterTypingSpace).toBe(false);

    // Clicking anywhere on a playable card (outside circular button) toggles playback
    await page.getByRole("button", { name: "Xóa tìm kiếm" }).click();
    const midnightCard = page.locator('[data-track-id="sp-midnight-city-m83"]');
    await midnightCard.locator("h3").click();
    await expect(playerBar).toContainText("Midnight City");
  });

  test("tapping FallbackCoverArt card play button on mobile touch viewport succeeds without pointer interception", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    try {
      await installAudioRoutes(page);
      const fallbackPlayablePlaylist: PublicPlaylistDTO = {
        ...SAMPLE_PLAYLIST,
        tracks: [
          makeTrack({
            id: "sp-fallback-touch-test",
            title: "Đưa Em Về Nhà",
            artist: "Chưa rõ nghệ sĩ",
            artworkUrl: null,
            audioUrl: "http://127.0.0.1:3100/__test-audio/track-1.mp3",
            playable: true,
            sort_order: 1,
            cover_tone: "a",
            cover_mark: "01",
          }),
        ],
      };
      await page.route("**/api/playlist", async (route) => {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(fallbackPlayablePlaylist),
        });
      });

      await page.goto("/");
      await page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN }).tap();
      const card = page.locator('[data-track-id="sp-fallback-touch-test"]');
      await expect(card).toBeVisible();
      await card.getByRole("button", { name: "Phát Đưa Em Về Nhà" }).tap();
      await expect(page.getByTestId("audio-player-bar")).toContainText("Đưa Em Về Nhà");
    } finally {
      await context.close();
    }
  });

  test("handles playlist API failure inside expanded panel without restoring old homepage error", async ({
    page,
  }) => {
    await page.route("**/api/playlist", async (route) => {
      await route.fulfill({ status: 503, contentType: "application/json", body: "{}" });
    });

    await page.goto("/");
    // Before clicking CTA, NO error box is visible
    await expect(page.getByText(PUBLIC_COPY.PLAYLIST_LOAD_ERROR)).toHaveCount(0);
    await expect(page.getByText(PUBLIC_COPY.PLAYLIST_ERROR_V2)).toHaveCount(0);

    await page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN }).click();
    await expect(page.getByText(PUBLIC_COPY.PLAYLIST_ERROR_V2)).toBeVisible();
    await expect(page.getByRole("button", { name: "Thử lại" })).toBeVisible();
  });

  test("preserves idempotency_key and payload across lost-response reload and retry on /gui-bai", async ({
    page,
  }) => {
    const seenKeys: string[] = [];
    let attempt = 0;

    await page.route("**/api/requests", async (route) => {
      attempt += 1;
      const body = route.request().postDataJSON() as { idempotency_key: string; title: string };
      seenKeys.push(body.idempotency_key);

      if (attempt === 1) {
        await route.abort("failed");
        return;
      }
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          request_id: "99999999-9999-4999-8999-999999999999",
          received_at: "2026-12-20T12:00:00.000Z",
          replayed: false,
        }),
      });
    });

    await page.goto("/gui-bai");
    await page.getByLabel(/Tên bài hát/).fill("<script>alert('xss')</script> Đêm Giáng Sinh");
    await page.getByLabel(/Nghệ sĩ/).fill("Ca Sĩ Thử Nghiệm");
    await page.getByRole("button", { name: /Gửi lựa chọn của tôi/ }).click();

    await expect(page.getByText(PUBLIC_COPY.SUBMIT_NETWORK_ERROR)).toBeVisible();

    await page.reload();
    await expect(page.getByText(PUBLIC_COPY.SUBMIT_NETWORK_ERROR)).toBeVisible();
    await page.getByRole("button", { name: /Thử gửi lại/ }).click();

    await expect(page.getByText(PUBLIC_COPY.SUBMIT_SUCCESS)).toBeVisible();
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBe(seenKeys[1]);
  });

  test("checks zero horizontal overflow across all 10 mandated responsive viewports", async ({
    page,
  }) => {
    await installAudioRoutes(page);
    await page.route("**/api/playlist", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(SAMPLE_PLAYLIST),
      });
    });

    const viewports = [
      { width: 320, height: 568 },
      { width: 375, height: 812 },
      { width: 390, height: 844 },
      { width: 430, height: 932 },
      { width: 768, height: 1024 },
      { width: 1024, height: 768 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 },
      { width: 1920, height: 1080 },
      { width: 2560, height: 1440 },
    ];

    await page.goto("/");
    await page.getByRole("button", { name: PUBLIC_COPY.CTA_OPEN }).click();
    await expect(page.getByTestId("music-card").first()).toBeVisible();

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Horizontal overflow at ${vp.width}x${vp.height}`).toBe(false);
    }
  });
});
