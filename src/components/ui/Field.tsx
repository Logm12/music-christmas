import React from "react";

export interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  optionalLabel?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

export function Field({
  id,
  label,
  required = false,
  optionalLabel,
  hint,
  error,
  children,
}: FieldProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-[13px] font-semibold leading-snug text-[var(--sp-ink)]">
          {label}
          {required ? (
            <span className="ml-1 text-[var(--sp-red)]" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {optionalLabel ? (
          <span className="text-[11px] font-normal text-[var(--sp-secondary)]">{optionalLabel}</span>
        ) : null}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-[12px] font-medium text-[var(--sp-red)]">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-[11px] leading-relaxed text-[var(--sp-secondary)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
