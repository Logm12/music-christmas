import React from "react";
import { AudioPlayerBar } from "@/components/player/AudioPlayerBar";
import { PlayerProvider } from "@/components/player/PlayerProvider";
import { PlayerSpacingShell } from "@/components/player/PlayerSpacingShell";
import { SnowfallAmbient } from "@/components/ui/SnowfallAmbient";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <PlayerProvider>
      <SnowfallAmbient />
      <PlayerSpacingShell>
        <main className="w-full px-0 py-0 sm:px-4 sm:py-6">{children}</main>
      </PlayerSpacingShell>
      <AudioPlayerBar />
    </PlayerProvider>
  );
}
