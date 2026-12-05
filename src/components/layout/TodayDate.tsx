"use client";

import { useSyncExternalStore } from "react";
import { formatLongDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";

const subscribe = () => () => {};

/**
 * Today's date in IST. Rendered on the client only, so the page itself can be
 * statically cached without baking in a stale date.
 */
export function TodayDate({ locale }: { locale: Locale }) {
  const text = useSyncExternalStore(
    subscribe,
    () => formatLongDate(new Date(), locale),
    () => "",
  );
  return (
    <span className="min-w-40" suppressHydrationWarning>
      {text}
    </span>
  );
}
