import React from "react";
import { Sparkles } from "lucide-react";

export interface VinylArtProps {
  size?: "hero" | "sheet";
  spinning?: boolean;
  showRibbon?: boolean;
}

export function VinylArt({
  size = "hero",
  spinning = false,
  showRibbon = true,
}: VinylArtProps) {
  const discClasses =
    size === "hero" ? "w-[164px] sm:w-[184px]" : "w-[220px] sm:w-[250px]";
  const labelTextSize = size === "hero" ? "text-[26px]" : "text-[34px]";

  return (
    <div
      aria-hidden="true"
      className={[
        "relative aspect-square select-none",
        discClasses,
        size === "hero" ? "-rotate-[13deg]" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={[
          "relative grid aspect-square w-full place-items-center rounded-full border border-[#63715c] shadow-[0_8px_20px_rgba(0,0,0,0.28)]",
          spinning ? "sp-vinyl-spinning" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={{
          background:
            "repeating-radial-gradient(circle at center, #131d1a 0 2px, #28322b 3px, #131d1a 4px, #131d1a 7px)",
        }}
      >
        <div
          className="pointer-events-none absolute inset-[9%] rounded-full"
          style={{
            background:
              "conic-gradient(from 20deg, transparent 0 25%, rgba(236,230,197,0.14) 30%, transparent 35% 72%, rgba(236,230,197,0.14) 78%, transparent 85%)",
          }}
        />
        <div className="relative z-10 flex aspect-square w-[36%] flex-col items-center justify-center rounded-full border border-[#d58b70] bg-[#a02d39] text-[#fff0d1]">
          <span className={`sp-serif leading-none ${labelTextSize}`}>29</span>
          <small className="mt-0.5 text-[8px] tracking-[3px]">DEC</small>
        </div>
      </div>

      {showRibbon ? (
        <>
          <div className="pointer-events-none absolute left-[-9px] right-[-16px] top-[48%] h-[18px] rotate-45 bg-[#a02d39] shadow-[0_2px_5px_rgba(0,0,0,0.25)]" />
          <span className="pointer-events-none absolute -top-3.5 left-4 rotate-[13deg] text-[#e1bf7b]">
            <Sparkles className="h-6 w-6" />
          </span>
        </>
      ) : null}
    </div>
  );
}
