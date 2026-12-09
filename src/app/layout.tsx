import type { Metadata, Viewport } from "next";
import { EVENT_DEFAULTS } from "@/shared/contracts";
import "./globals.css";

export const metadata: Metadata = {
  title: EVENT_DEFAULTS.NAME,
  description: EVENT_DEFAULTS.QUESTION,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fffaf0" },
    { media: "(prefers-color-scheme: dark)", color: "#102924" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[var(--sp-paper)] text-[var(--sp-ink)] antialiased">
        {children}
      </body>
    </html>
  );
}
