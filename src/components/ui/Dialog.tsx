"use client";

import React, { useEffect, useRef } from "react";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  returnFocusTo?: HTMLElement | null;
  children: React.ReactNode;
}

export function Dialog({
  open,
  onClose,
  ariaLabel,
  returnFocusTo,
  children,
}: DialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      returnFocusTo ?? (document.activeElement as HTMLElement | null);

    const frame = window.requestAnimationFrame(() => {
      const focusable = panelRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable) {
        focusable.focus();
      } else {
        panelRef.current?.focus();
      }
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose, returnFocusTo]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-0 sm:p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        className="relative flex h-full w-full max-w-[440px] flex-col justify-center overflow-y-auto bg-[var(--sp-paper)] px-6 py-7 pb-[calc(28px+var(--sp-safe-bottom))] shadow-2xl sm:h-auto sm:max-h-[92vh] sm:rounded-[24px] sm:border sm:border-[var(--sp-line)]"
      >
        {children}
      </div>
    </div>
  );
}
