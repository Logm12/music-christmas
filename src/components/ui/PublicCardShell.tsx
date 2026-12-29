import React from "react";
import { PublicHeader } from "./PublicHeader";

export function PublicCardShell({
  children,
  showHeader = true,
  showFooter = true,
  className = "",
}: {
  children: React.ReactNode;
  showHeader?: boolean;
  showFooter?: boolean;
  className?: string;
}) {
  return (
    <div
      className={`mx-auto flex w-full max-w-[440px] flex-col overflow-hidden bg-[var(--sp-paper)] sm:rounded-[24px] sm:border sm:border-[var(--sp-line)] sm:shadow-[0_12px_44px_var(--sp-shadow)] ${className}`}
    >
      {showHeader ? <PublicHeader /> : null}
      <div className="flex-1">{children}</div>
      {showFooter ? (
        <footer className="px-4 py-4 pb-[calc(18px+var(--sp-safe-bottom))] text-center text-[9px] tracking-[1.7px] text-[var(--sp-secondary)]">
          MỘT ĐÊM NHẠC · NHIỀU CÂU CHUYỆN
        </footer>
      ) : null}
    </div>
  );
}
