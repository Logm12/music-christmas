"use client";

import React from "react";
import { usePlayer } from "./PlayerProvider";

/**
 * Reserves bottom space whenever the fixed AudioPlayerBar is active
 * so it never covers the last row of music cards or the footer.
 */
export function PlayerSpacingShell({ children }: { children: React.ReactNode }) {
  const { currentTrack } = usePlayer();
  return (
    <div
      className={`relative z-10 min-h-screen transition-[padding] duration-300 ${
        currentTrack ? "pb-[160px] md:pb-[112px]" : "pb-6"
      }`}
    >
      {children}
    </div>
  );
}
