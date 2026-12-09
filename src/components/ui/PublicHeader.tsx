import Link from "next/link";
import { Sparkles } from "lucide-react";
import { EVENT_DEFAULTS } from "@/shared/contracts";

export function PublicHeader({
  dateLabel = EVENT_DEFAULTS.SHORT_DATE,
}: {
  dateLabel?: string;
}) {
  return (
    <header className="flex min-h-[60px] items-center gap-2.5 px-5 py-4 text-[11px] font-bold tracking-[1.5px] text-[var(--sp-ink)]">
      <Link
        href="/"
        className="inline-flex items-center gap-2.5 rounded-md focus-visible:outline-3 focus-visible:outline-[var(--sp-gold)]"
      >
        <span className="flex text-[var(--sp-red)]" aria-hidden="true">
          <Sparkles className="h-[18px] w-[18px]" />
        </span>
        <span>SECRET PLAYLIST</span>
      </Link>
      <span className="ml-auto text-[10px] font-semibold tracking-[1px] text-[var(--sp-secondary)]">
        {dateLabel}
      </span>
    </header>
  );
}
