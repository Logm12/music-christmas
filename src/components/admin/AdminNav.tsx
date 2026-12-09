"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Sparkles } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/Button";

const NAV_ITEMS = [
  { href: "/admin/yeu-cau", label: "Yêu cầu" },
  { href: "/admin/bai-hat", label: "Bài hát" },
  { href: "/admin/cai-dat", label: "Cài đặt" },
];

export function AdminNav({ adminEmail }: { adminEmail: string | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      const supabase = createBrowserSupabaseClient();
      await supabase.auth.signOut();
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  };

  return (
    <header className="mb-6 border-b border-[var(--sp-line)] pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--sp-red)]" aria-hidden="true" />
          <span className="text-[11px] font-bold tracking-[1.5px]">SECRET PLAYLIST · BTC</span>
          {adminEmail ? (
            <span className="text-[12px] text-[var(--sp-secondary)]">({adminEmail})</span>
          ) : null}
        </div>

        <Button
          variant="ghost"
          onClick={() => void handleSignOut()}
          className="min-h-[40px] px-2.5 py-1.5 text-[12px]"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Đăng xuất</span>
        </Button>
      </div>

      <nav aria-label="Điều hướng quản trị" className="mt-4 flex flex-wrap gap-2">
        {NAV_ITEMS.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={[
                "inline-flex min-h-[42px] items-center rounded-[8px] px-3.5 py-2 text-[13px] font-semibold transition-colors",
                active
                  ? "bg-[var(--sp-action)] text-[var(--sp-action-ink)]"
                  : "bg-[var(--sp-muted)] text-[var(--sp-ink)] hover:opacity-90",
              ].join(" ")}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
