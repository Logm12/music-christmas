import { describe, expect, it } from "vitest";
import {
  cleanRawSubmission,
  isInvalidSubmission,
  normalizeSongSubmissions,
  parseSongSubmission,
  splitArtists,
} from "@/server/catalog/song-normalizer";
import { formatDuration, normalizeSearchText } from "@/shared/contracts";

describe("Song Normalization & Cleaning Pipeline", () => {
  it("cleans emojis, smart quotes, zero-width chars, and extra whitespace", () => {
    expect(cleanRawSubmission("  a little dream of me ✨✨✨  ")).toBe("a little dream of me");
    expect(cleanRawSubmission("  “Mất Kết Nối”  ")).toBe("Mất Kết Nối");
    expect(cleanRawSubmission("  “Mất Kết Nối” – Dương Domic  ")).toContain("Mất Kết Nối");
  });

  it("rejects invalid responses, numbers, emails, and phone numbers", () => {
    expect(isInvalidSubmission("0")).toBe(true);
    expect(isInvalidSubmission("khong co")).toBe(true);
    expect(isInvalidSubmission("không có")).toBe(true);
    expect(isInvalidSubmission("   ")).toBe(true);
    expect(isInvalidSubmission("user@example.com")).toBe(true);
    expect(isInvalidSubmission("0912345678")).toBe(true);
    expect(isInvalidSubmission("Phải lớn rồi - Orange")).toBe(false);
  });

  it("parses multiple dash styles, missing spaces, parenthesized artists, and 'Bài X - của Y'", () => {
    const a = parseSongSubmission("Phải lớn rồi - Orange");
    expect(a?.title).toBe("Phải lớn rồi");
    expect(a?.artists).toEqual(["Orange"]);

    const b = parseSongSubmission("Hết thương cạn nhớ-Đức Phúc");
    expect(b?.title).toBe("Hết thương cạn nhớ");
    expect(b?.artists).toEqual(["Đức Phúc"]);

    const c = parseSongSubmission("Tìm em- Hngle, Bảo Anh");
    expect(c?.title).toBe("Tìm em");
    expect(c?.artists).toEqual(["Hngle", "Bảo Anh"]);

    const d = parseSongSubmission("“Mất Kết Nối” – Dương Domic");
    expect(d?.title).toBe("Mất Kết Nối");
    expect(d?.artists).toEqual(["Dương Domic"]);

    const e = parseSongSubmission("Người tình mùa đông ( Hà Anh Tuấn)");
    expect(e?.title).toBe("Người tình mùa đông");
    expect(e?.artists).toEqual(["Hà Anh Tuấn"]);

    const f = parseSongSubmission("Bài Thanh Tân - của Vương Bình ");
    expect(f?.title).toBe("Thanh Tân");
    expect(f?.artists).toEqual(["Vương Bình"]);
  });

  it("does not break hyphenated artist tokens like G-Dragon and handles bilingual titles", () => {
    const g = parseSongSubmission("G-Dragon - 무제(無題) (UNTITLED, 2014)");
    expect(g?.title).toBe("무제(無題) (Untitled, 2014)");
    expect(g?.artists).toEqual(["G-DRAGON"]);
  });

  it("splits featured/multiple artists accurately", () => {
    expect(splitArtists("Thảo Tâm ft. Công Dương")).toEqual(["Thảo Tâm", "Công Dương"]);
    expect(splitArtists("Hngle, Bảo Anh")).toEqual(["Hngle", "Bảo Anh"]);
    expect(splitArtists("của Vương Bình")).toEqual(["Vương Bình"]);
  });

  it("deduplicates #7 and #18 into sp-a-little-dream-of-me, maps Nhạc của Haisam to Thế Thôi, and keeps versions separate", () => {
    const res = normalizeSongSubmissions([
      "a little dream of me ✨✨✨",
      "A little dream of me",
      "A little dream of me- Công Dương, Thảo Tâm",
      " A LITTLE DREAM OF ME - Thảo Tâm ft. Công Dương",
      "Nhạc của Haisam",
      "Nếu ngày ấy - Soobin Hoàng Sơn",
      "Nếu ngày ấy -Soobin",
      "Người tình mùa đông (Live Version) - Hà Anh Tuấn",
      "Người tình mùa đông (Acoustic) - Hà Anh Tuấn",
      "khong co",
      "0",
    ]);

    expect(res.totalNonEmpty).toBe(11);
    expect(res.validSubmissions).toBe(9);
    expect(res.invalidSubmissions).toBe(2);
    expect(res.duplicateSubmissions).toBe(4);
    expect(res.uniqueSongs).toHaveLength(5);

    // #7 and #18 merged into single track with explicit ID
    expect(res.uniqueSongs[0].id).toBe("sp-a-little-dream-of-me");
    expect(res.uniqueSongs[0].selectionCount).toBe(4);
    // Hải Sâm mapped to Thế Thôi keeping stable ID
    expect(res.uniqueSongs[1].id).toBe("sp-nhac-cua-hai-sam-hai-sam");
    expect(res.uniqueSongs[1].title).toBe("Thế Thôi");
    expect(res.uniqueSongs[1].artists).toEqual(["Hải Sâm"]);
    expect(res.uniqueSongs[2].selectionCount).toBe(2);
    // Live vs Acoustic kept separate
    expect(res.uniqueSongs[3].versionLabel).toBe("Live Version");
    expect(res.uniqueSongs[4].versionLabel).toBe("Acoustic");
  });

  it("keeps unconfigured no-artist and with-artist submissions separate", () => {
    const res = normalizeSongSubmissions(
      ["Giấc Mơ Trưa", "Giấc Mơ Trưa - Thùy Chi"],
      {},
    );
    expect(res.uniqueSongs).toHaveLength(2);
  });

  it("generates deterministic stable IDs and handles Vietnamese accent-insensitive search & duration formatting", () => {
    const run1 = normalizeSongSubmissions(["Phải lớn rồi - Orange"]);
    const run2 = normalizeSongSubmissions(["Phải lớn rồi - Orange"]);
    expect(run1.uniqueSongs[0].id).toBe(run2.uniqueSongs[0].id);
    expect(run1.uniqueSongs[0].id).toBe("sp-phai-lon-roi-orange");

    expect(normalizeSearchText("Phải lớn rồi")).toContain("phai lon roi");
    expect(normalizeSearchText("Đêm đông")).toBe("dem dong");
    expect(formatDuration(219)).toBe("3:39");
    expect(formatDuration(null)).toBe("—:—");
  });
});
