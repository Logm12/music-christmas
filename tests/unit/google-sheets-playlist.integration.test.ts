import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fetchMusicColumnFromGoogleSheets,
  isMatchingMusicHeader,
  parseGvizPayload,
} from "@/server/catalog/google-sheets.service";
import {
  clearPlaylistCacheForTests,
  getPublicPlaylist,
} from "@/server/catalog/playlist.service";
import { GOOGLE_SHEETS_DEFAULTS } from "@/shared/contracts";

function makeGvizText(header: string, rows: string[], colId = "K"): string {
  const payload = {
    version: "0.6",
    status: "ok",
    table: {
      cols: [{ id: colId, label: "", type: "string" }],
      rows: [{ c: [{ v: header }] }, ...rows.map((v) => ({ c: [{ v }] }))],
    },
  };
  return `/*O_o*/\ngoogle.visualization.Query.setResponse(${JSON.stringify(payload)});`;
}

describe("Google Sheets & Playlist Integration", () => {
  beforeEach(() => {
    clearPlaylistCacheForTests();
  });

  it("parses gviz/tq JSON payload and rejects HTML auth redirects", () => {
    const ok = parseGvizPayload(makeGvizText(GOOGLE_SHEETS_DEFAULTS.EXPECTED_HEADER, ["Phải lớn rồi - Orange"]));
    expect(ok.status).toBe("ok");
    expect(ok.table?.rows).toHaveLength(2);

    expect(() => parseGvizPayload("<!DOCTYPE html><html>accounts.google.com</html>")).toThrow();
    expect(() => parseGvizPayload("not valid json")).toThrow();
    expect(() => parseGvizPayload("")).toThrow();
  });

  it("fetches column K with headers=0 and extracts sanitized responses", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      expect(url).toContain("headers=0");
      expect(url).toContain("select+K");
      return new Response(
        makeGvizText(GOOGLE_SHEETS_DEFAULTS.EXPECTED_HEADER, [
          "Phải lớn rồi - Orange",
          "0",
          "Tìm em- Hngle, Bảo Anh",
        ]),
        { status: 200 },
      );
    });

    const result = await fetchMusicColumnFromGoogleSheets({ fetchImpl: mockFetch });
    expect(result.column).toBe("K");
    expect(result.rawResponses).toEqual(["Phải lớn rồi - Orange", "0", "Tìm em- Hngle, Bảo Anh"]);
    expect(isMatchingMusicHeader(result.header, GOOGLE_SHEETS_DEFAULTS.EXPECTED_HEADER)).toBe(true);
  });

  it("recovers automatically when music column shifts (reads ONLY row 1 headers A1:AZ1)", async () => {
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("select+K")) {
        return new Response(makeGvizText("Họ và tên:", ["WRONG"]), { status: 200 });
      }
      if (url.includes("range=A1%3AAZ1")) {
        const headersPayload = {
          version: "0.6",
          status: "ok",
          table: {
            cols: [{ id: "A" }, { id: "L" }],
            rows: [
              {
                c: [
                  { v: "Dấu thời gian" },
                  { v: GOOGLE_SHEETS_DEFAULTS.EXPECTED_HEADER },
                ],
              },
            ],
          },
        };
        return new Response(
          `/*O_o*/\ngoogle.visualization.Query.setResponse(${JSON.stringify(headersPayload)});`,
          { status: 200 },
        );
      }
      if (url.includes("select+L")) {
        return new Response(
          makeGvizText(GOOGLE_SHEETS_DEFAULTS.EXPECTED_HEADER, ["Midnight City - M83"], "L"),
          { status: 200 },
        );
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const result = await fetchMusicColumnFromGoogleSheets({ fetchImpl: mockFetch });
    expect(result.column).toBe("L");
    expect(result.rawResponses).toEqual(["Midnight City - M83"]);
  });

  it("handles 401/403, 429 rate limits, and timeouts cleanly", async () => {
    await expect(
      fetchMusicColumnFromGoogleSheets({
        fetchImpl: vi.fn(async () => new Response("Forbidden", { status: 403 })),
      }),
    ).rejects.toThrow();

    await expect(
      fetchMusicColumnFromGoogleSheets({
        fetchImpl: vi.fn(async () => new Response("Too Many Requests", { status: 429 })),
      }),
    ).rejects.toThrow();

    await expect(
      fetchMusicColumnFromGoogleSheets({
        fetchImpl: vi.fn(async () => {
          const err = new Error("aborted");
          err.name = "AbortError";
          throw err;
        }),
      }),
    ).rejects.toThrow();
  });

  it("returns sanitized DTO with zero PII and survives metadata provider failures", async () => {
    const sheetsFetch = vi.fn(async () =>
      new Response(
        makeGvizText(GOOGLE_SHEETS_DEFAULTS.EXPECTED_HEADER, [
          "Phải lớn rồi - Orange",
          "Bài thử nghiệm mới - Nghệ sĩ mới",
          "test@email.com",
          "0912345678",
        ]),
        { status: 200 },
      ),
    );
    const failingMetaFetch = vi.fn(async () => new Response("Error", { status: 500 }));

    const playlist = await getPublicPlaylist({
      forceRefresh: true,
      allowSnapshotFallback: false,
      fetchImpl: sheetsFetch,
      metadataFetchImpl: failingMetaFetch,
    });

    expect(playlist.tracks).toHaveLength(2);
    expect(playlist.tracks[0].title).toBe("Phải lớn rồi");
    expect(playlist.tracks[0].artist).toBe("Orange");
    expect(playlist.tracks[0].artworkUrl).toBeNull();
    expect(playlist.tracks[0].playable).toBe(true);
    expect(playlist.tracks[0].audioUrl).toBe("/music/sp-phai-lon-roi-orange.mp3");

    expect(playlist.tracks[1].playable).toBe(false);
    expect(playlist.tracks[1].audioUrl).toBeNull();
    expect(JSON.stringify(playlist)).not.toContain("test@email.com");
    expect(JSON.stringify(playlist)).not.toContain("0912345678");
  });

  it("falls back to sanitized snapshot on upstream failure when allowed", async () => {
    const failingFetch = vi.fn(async () => new Response("Down", { status: 503 }));
    const playlist = await getPublicPlaylist({
      forceRefresh: true,
      allowSnapshotFallback: true,
      fetchImpl: failingFetch,
    });

    expect(playlist.source).toBe("snapshot");
    expect(playlist.tracks.length).toBeGreaterThan(0);
  });
});
