"use client";

import Link from "next/link";
import { useState } from "react";
import { Pause, Play, Zap } from "lucide-react";
import { localizePath } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import type { BreakingItem } from "@/types/media";

/**
 * Scrolling breaking-news strip.
 * - Pauses on hover/keyboard focus, and with the pause button (WCAG 2.2.2).
 * - With "reduce motion" turned on, it becomes a plain swipeable row.
 */
export function BreakingTicker({
  items,
  t,
}: {
  items: BreakingItem[];
  t: Dictionary["home"];
}) {
  const [paused, setPaused] = useState(false);
  if (items.length === 0) return null;

  const list = (copy: number) =>
    items.map((item) => (
      <li
        key={`${copy}-${item.id}`}
        // second copy makes the loop seamless; hidden from screen readers
        lang={item.lang}
        aria-hidden={copy === 1 ? true : undefined}
        className={cn("flex shrink-0 items-center", copy === 1 && "motion-reduce:hidden")}
      >
        <Link
          href={localizePath(item.lang, item.href)}
          tabIndex={copy === 0 ? undefined : -1}
          className="px-5 font-semibold whitespace-nowrap text-navy-900 hover:text-flame-600"
        >
          {item.text}
        </Link>
        <span className="size-1.5 rotate-45 bg-flame-600" aria-hidden="true" />
      </li>
    ));

  return (
    <section aria-label={t.breaking} className="border-b border-silver-200 bg-white">
      <div className="mx-auto flex h-11 max-w-site items-stretch">
        <div className="relative flex shrink-0 items-center gap-1.5 bg-flame-600 pr-4 pl-4 text-sm font-extrabold tracking-wide text-white uppercase sm:pl-6 lg:pl-8">
          <Zap className="size-4 fill-current" aria-hidden="true" />
          {t.breaking}
          {/* angled edge */}
          <span className="absolute inset-y-0 -right-3 w-3 bg-flame-600 [clip-path:polygon(0_0,100%_50%,0_100%)]" aria-hidden="true" />
        </div>

        <div
          className="group relative flex min-w-0 flex-1 items-center overflow-hidden pl-4 motion-reduce:no-scrollbar motion-reduce:overflow-x-auto"
        >
          <ul
            className={cn(
              "flex w-max animate-ticker group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:animate-none",
              paused && "[animation-play-state:paused]",
            )}
          >
            {list(0)}
            {list(1)}
          </ul>
          <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-linear-to-r from-white" aria-hidden="true" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-white" aria-hidden="true" />
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? t.playTicker : t.pauseTicker}
          aria-pressed={paused}
          className="grid w-11 shrink-0 place-items-center border-l border-silver-200 text-navy-800 hover:bg-silver-50 motion-reduce:hidden sm:mr-2 lg:mr-4"
        >
          {paused ? <Play className="size-4" aria-hidden="true" /> : <Pause className="size-4" aria-hidden="true" />}
        </button>
      </div>
    </section>
  );
}
