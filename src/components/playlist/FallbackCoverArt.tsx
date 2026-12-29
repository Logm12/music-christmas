import React from "react";
import { Music2 } from "lucide-react";
import type { CoverTone } from "@/shared/contracts";

const PALETTES: Record<
  CoverTone,
  { bg: string; accent: string; ring: string; text: string }
> = {
  a: {
    bg: "from-[#123b30] via-[#1c4f41] to-[#0b231d]",
    accent: "text-[#e1bf7b]",
    ring: "border-[#e1bf7b]/25",
    text: "text-[#fffaf0]",
  },
  b: {
    bg: "from-[#5c1f27] via-[#7c2b35] to-[#2b0f13]",
    accent: "text-[#f2d1a0]",
    ring: "border-[#f2d1a0]/25",
    text: "text-[#fffaf0]",
  },
  c: {
    bg: "from-[#1c2b2f] via-[#2b4248] to-[#10191b]",
    accent: "text-[#8fd3b6]",
    ring: "border-[#8fd3b6]/25",
    text: "text-[#fffaf0]",
  },
};

function getInitials(title: string): string {
  const words = title
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "SP";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
}

export function FallbackCoverArt({
  title,
  artist,
  tone = "a",
  compact = false,
}: {
  title: string;
  artist?: string;
  tone?: CoverTone;
  compact?: boolean;
}) {
  const palette = PALETTES[tone] ?? PALETTES.a;
  const initials = getInitials(title);

  return (
    <div
      role="img"
      aria-label={`Ảnh bìa minh họa cho ${title}${artist ? ` - ${artist}` : ""}`}
      className={`isolate pointer-events-none relative flex aspect-square h-full w-full select-none flex-col items-center justify-center overflow-hidden bg-gradient-to-br ${
        compact ? "" : "pb-3 sm:pb-0"
      } ${palette.bg}`}
    >
      {/* Subtle vinyl groove rings */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[10%] rounded-full border ${palette.ring}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-[22%] rounded-full border ${palette.ring}`}
      />
      {!compact ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute right-2.5 top-2.5 opacity-60 ${palette.accent}`}
        >
          <Music2 className="h-4 w-4" />
        </span>
      ) : null}

      <span
        className={`sp-serif relative z-10 font-normal tracking-tight ${palette.text} ${
          compact ? "text-[14px]" : "text-[34px] sm:text-[40px]"
        }`}
      >
        {initials}
      </span>

      {!compact ? (
        <span
          className={`relative z-10 mt-1.5 px-2 text-center text-[8px] font-semibold uppercase tracking-[1.6px] opacity-80 ${palette.accent}`}
        >
          Secret Playlist · 2026
        </span>
      ) : null}
    </div>
  );
}
