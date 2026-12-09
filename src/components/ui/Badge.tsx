import React from "react";

export type BadgeTone = "neutral" | "accent" | "danger" | "gold";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-[var(--sp-muted)] text-[var(--sp-secondary)] border-[var(--sp-line)]",
  accent: "bg-[var(--sp-action)] text-[var(--sp-action-ink)] border-transparent",
  danger: "bg-[var(--sp-muted)] text-[var(--sp-red)] border-[var(--sp-line)]",
  gold: "bg-[var(--sp-evergreen)] text-[#e1bf7b] border-[#e1bf7b]/30",
};

export function Badge({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={[
        "inline-flex items-center rounded-[5px] border px-2 py-0.5 text-[11px] font-semibold leading-tight",
        TONE_CLASSES[tone],
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </span>
  );
}
