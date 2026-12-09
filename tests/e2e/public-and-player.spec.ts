import { expect, test } from "@playwright/test";
import { generateValidMp3Buffer } from "../fixtures/audio/generate-mp3";
import { PUBLIC_COPY, type PublicPlaylistDTO, type PublicTrackDTO } from "../../src/shared/contracts";

const SAMPLE_TRACKS: PublicTrackDTO[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    title: "Một mùa đông nữa",
    artist: "Nghệ sĩ A",
    version_label: null,
    selection_count: 12,
    duration_seconds: 4,
    sort_order: 1,
    published_at: "2026-12-20T10:00:00.000Z",
    cover_tone: "a",
    cover_mark: "01",
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    title: "Gửi năm vừa qua",
    artist: "Nghệ sĩ B",
    version_label: "Acoustic",
    selection_count: 8,
    duration_seconds: 4,
    sort_order: 2,
    published_at: "2026-12-20T10:05:00.000Z",
    cover_tone: "b",
    cover_mark: "02",
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    title: "Đêm cuối năm",
    artist: "Nghệ sĩ C",
    version_label: null,
    selection_count: 5,
    duration_seconds: 4,
    sort_order: 3,
    published_at: "2026-12-20T10:10:00.000Z",
    cover_tone: "c",
    cover_mark: "03",
  },
];

const SAMPLE_PLAYLIST: PublicPlaylistDTO = {
  event: {
    title: "Secret Playlist — 29.12.2026",
    event_date_label: "29.12.26",
    intro_text: "Mỗi bài hát là một lựa chọn được gửi đến từ khán giả.",
    accepting_requests: true,
    playlist_enabled: true,
  },
  tracks: SAMPLE_TRACKS,
  fetched_at: "2026-12-20T12:00:00.000Z",
};

test.describe("Public UI, Form Retry, Responsive & Real Audio Player (TIP-009)", () => {
  test("renders genuine backend error state when unconfigured (no fake demo fallback)", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByText(PUBLIC_COPY.PLAYLIST_LOAD_ERROR)).toBeVisible();
    await expect(page.getByRole("button", { name: "Phát playlist" })).toBeDisabled();
  });

  test("handles empty and playlist-closed states cleanly", async ({ page }) => {
    await page.route("**/api/playlist", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ...SAMPLE_PLAYLIST,
          event: { ...SAMPLE_PLAYLIST.event, playlist_enabled: false },
          tracks: [],
        }),
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Thử tải lại" }).click();
    await expect(page.getByText(PUBLIC_COPY.PLAYLIST_CLOSED)).toBeVisible();
    await expect(page.getByRole("button", { name: "Phát playlist" })).toBeDisabled();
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

    // Reload page and confirm key + payload survived and retry succeeds with same key
    await page.reload();
    await expect(page.getByText(PUBLIC_COPY.SUBMIT_NETWORK_ERROR)).toBeVisible();
    await page.getByRole("button", { name: /Thử gửi lại/ }).click();

    await expect(page.getByText(PUBLIC_COPY.SUBMIT_SUCCESS)).toBeVisible();
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBe(seenKeys[1]);
  });

  test("plays real MP3 audio, preserves single <audio> across / <-> /gui-bai, handles A->B race & Escape, and checks 360/390/768/1280 viewports", async ({
    page,
  }) => {
    const mp3Buffer = Buffer.from(generateValidMp3Buffer(4));

    await page.route("**/api/playlist", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(SAMPLE_PLAYLIST),
      });
    });

    await page.route("**/api/tracks/*/playback", async (route) => {
      const url = route.request().url();
      const match = url.match(/\/api\/tracks\/([^/]+)\/playback/);
      const trackId = match?.[1] ?? SAMPLE_TRACKS[0].id;

      // Delay track 1 response to test rapid A -> B selection generation race
      if (trackId === SAMPLE_TRACKS[0].id) {
        await new Promise((r) => setTimeout(r, 150));
      }

      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          track_id: trackId,
          asset_id: `asset-${trackId}`,
          asset_version: 1,
          url: `http://127.0.0.1:3100/__test-audio/${trackId}.mp3`,
          expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
          duration_seconds: 4,
        }),
      });
    });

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

    await page.setViewportSize({ width: 360, height: 780 });
    await page.goto("/");
    await page.getByRole("button", { name: "Thử tải lại" }).click();

    await expect(page.getByText("Một mùa đông nữa")).toBeVisible();
    await page.screenshot({
      path: "docs/verification/screenshots/public-playlist-360.png",
      fullPage: false,
    });

    // Tag the single <audio> DOM node to prove it is NOT recreated across route transitions
    await page.evaluate(() => {
      const audio = document.querySelector("audio");
      if (audio) audio.setAttribute("data-sp-instance", "singleton-1");
    });

    // Rapid A -> B selection race: click track 1 (slow) then track 2 (fast); track 2 must win
    await page.getByRole("button", { name: "Phát bài Một mùa đông nữa" }).click();
    await page.getByRole("button", { name: "Phát bài Gửi năm vừa qua" }).click();

    const miniPlayer = page.getByTestId("mini-player");
    await expect(miniPlayer).toContainText("Gửi năm vừa qua");

    // Verify real HTML5 audio playback advances currentTime
    await expect
      .poll(async () => page.evaluate(() => document.querySelector("audio")?.currentTime ?? 0), {
        timeout: 5000,
      })
      .toBeGreaterThan(0.05);

    // Navigate / -> /gui-bai -> / and verify same <audio> instance & continuing playback
    await page.getByRole("link", { name: /Gửi bài hát của bạn/ }).click();
    await expect(page).toHaveURL(/\/gui-bai$/);
    const sameInstanceOnSubmit = await page.evaluate(
      () => document.querySelector("audio")?.getAttribute("data-sp-instance"),
    );
    expect(sameInstanceOnSubmit).toBe("singleton-1");

    await page.getByRole("link", { name: /Về playlist/ }).click();
    await expect(page).toHaveURL(/\/$/);
    const sameInstanceBack = await page.evaluate(
      () => document.querySelector("audio")?.getAttribute("data-sp-instance"),
    );
    expect(sameInstanceBack).toBe("singleton-1");

    // Open full player sheet, verify dialog & Escape closes cleanly
    await page.getByRole("button", { name: /Mở trình phát đầy đủ/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);

    // Check 360, 390, 768, 1280 viewports for zero horizontal overflow
    for (const width of [360, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(overflow, `Horizontal overflow at ${width}px`).toBe(false);
    }

    // Navigating to /admin/login unmounts public PlayerProvider and stops audio
    await page.goto("/admin/login");
    await expect(page.locator("audio")).toHaveCount(0);
  });

  test("handles 404/expired audio error with bounded retry and reduced-motion cleanly", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });

    await page.route("**/api/playlist", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(SAMPLE_PLAYLIST),
      });
    });

    let playbackCalls = 0;
    await page.route("**/api/tracks/*/playback", async (route) => {
      playbackCalls += 1;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          track_id: SAMPLE_TRACKS[0].id,
          asset_id: "asset-broken",
          asset_version: 1,
          url: "http://127.0.0.1:3100/__test-audio/missing.mp3",
          expires_at: new Date(Date.now() + 3600 * 1000).toISOString(),
          duration_seconds: 4,
        }),
      });
    });

    await page.route("**/__test-audio/missing.mp3", async (route) => {
      await route.fulfill({ status: 404, body: "Not Found" });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Thử tải lại" }).click();
    await page.getByRole("button", { name: "Phát bài Một mùa đông nữa" }).click();

    const miniPlayer = page.getByTestId("mini-player");
    await expect(miniPlayer.getByRole("button", { name: "Thử phát lại" })).toBeVisible({
      timeout: 5000,
    });
    expect(playbackCalls).toBeLessThanOrEqual(2);
  });
});
