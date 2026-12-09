import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Quản trị BTC — Secret Playlist",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-[var(--sp-paper)] text-[var(--sp-ink)]">
      <div className="mx-auto w-full max-w-4xl px-4 py-6 sm:px-6">{children}</div>
    </div>
  );
}
