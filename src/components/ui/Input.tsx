import React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(function Input(
  { hasError = false, className = "", ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={[
        "block min-h-[44px] w-full rounded-[7px] border bg-[var(--sp-field)] px-3 py-2.5 text-[16px] font-normal text-[var(--sp-ink)] placeholder:text-[var(--sp-secondary)] placeholder:opacity-90",
        hasError ? "border-[var(--sp-red)]" : "border-[var(--sp-line)]",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      {...props}
    />
  );
});
