import React from "react";

export type ButtonVariant = "primary" | "soft" | "ghost" | "danger";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--sp-action)] text-[var(--sp-action-ink)] hover:opacity-95 border border-transparent",
  soft: "bg-[var(--sp-muted)] text-[var(--sp-ink)] hover:opacity-90 border border-[var(--sp-line)]",
  ghost:
    "bg-transparent text-[var(--sp-secondary)] hover:text-[var(--sp-ink)] border border-transparent",
  danger:
    "bg-[var(--sp-red)] text-[var(--sp-red-ink)] hover:opacity-95 border border-transparent",
};

export function Button({
  variant = "primary",
  fullWidth = false,
  className = "",
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={[
        "sp-touch-target inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[8px] px-3.5 py-2.5 text-[13px] font-semibold leading-snug transition-opacity disabled:cursor-not-allowed disabled:opacity-50",
        VARIANT_CLASSES[variant],
        fullWidth ? "w-full" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    >
      {children}
    </button>
  );
}
