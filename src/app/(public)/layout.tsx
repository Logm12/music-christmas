import React from "react";
import { FullPlayerSheet } from "@/components/player/FullPlayerSheet";
import { MiniPlayer } from "@/components/player/MiniPlayer";
import { PlayerProvider } from "@/components/player/PlayerProvider";
import { PublicHeader } from "@/components/ui/PublicHeader";
import { SnowfallAmbient } from "@/components/ui/SnowfallAmbient";

export default function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <PlayerProvider>
      <SnowfallAmbient />
      <div className="relative z-10 flex min-h-screen justify-center px-0 py-0 sm:px-4 sm:py-6">
        <div className="relative flex w-full max-w-[440px] flex-col overflow-hidden bg-[var(--sp-paper)] sm:rounded-[24px] sm:border sm:border-[var(--sp-line)] sm:shadow-[0_12px_44px_var(--sp-shadow)]">
          <PublicHeader />
          <main className="flex-1">{children}</main>
          <MiniPlayer />
          <footer className="px-4 py-4 pb-[calc(18px+var(--sp-safe-bottom))] text-center text-[9px] tracking-[1.7px] text-[var(--sp-secondary)]">
            MỘT ĐÊM NHẠC · NHIỀU CÂU CHUYỆN
          </footer>
          <FullPlayerSheet />
        </div>
      </div>
    </PlayerProvider>
  );
}
