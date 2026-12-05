import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { localizePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export type AdFormat = "leaderboard" | "rectangle";

/**
 * Advertisement placement with a fixed size, so the layout never jumps when
 * an ad loads.
 *
 * Until advertisers are booked (managed from the admin in Step 5), each slot
 * shows an Astra house ad that links to the Contact page.
 *
 *  leaderboard — 970×90 desktop, 320×100 mobile (between sections)
 *  rectangle   — 300×250 (sidebar)
 */
export function AdSlot({
  format,
  locale,
  t,
  className,
}: {
  format: AdFormat;
  locale: Locale;
  t: Dictionary["home"];
  className?: string;
}) {
  const href = localizePath(locale, "/contact");

  return (
    <aside aria-label={t.adLabel} className={cn("flex flex-col items-center gap-1", className)}>
      <span className="text-[0.65rem] font-semibold tracking-[0.2em] text-silver-400 uppercase">{t.adLabel}</span>

      {format === "leaderboard" ? (
        <Link
          href={href}
          className="surface-cinematic group flex h-[100px] w-full max-w-[970px] items-center gap-4 overflow-hidden rounded-md pr-4 text-white ring-1 ring-white/10 md:h-[90px] md:pr-6"
        >
          <CinematicLogo shape="square" decorative className="h-full shrink-0" sizes="100px" />
          <div className="min-w-0 flex-1">
            <p className="font-headline line-clamp-2 text-base leading-snug md:text-lg">{t.adHouseTitle}</p>
            <p className="text-sm text-white/65 max-md:hidden">{t.adHouseBody}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-flame-600 px-3 py-2 text-sm font-semibold transition-colors group-hover:bg-flame-700 max-sm:hidden">
            {t.adHouseCta}
            <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        </Link>
      ) : (
        <Link
          href={href}
          className="surface-cinematic group flex h-[250px] w-[300px] max-w-full flex-col overflow-hidden rounded-md text-white ring-1 ring-white/10"
        >
          <CinematicLogo shape="wide" decorative className="w-full shrink-0" sizes="300px" />
          <div className="flex flex-1 flex-col justify-center gap-2 p-4">
            <p className="font-headline text-base leading-snug">{t.adHouseTitle}</p>
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-gold-400 group-hover:text-gold-200">
              {t.adHouseCta}
              <ArrowRight className="size-4" aria-hidden="true" />
            </span>
          </div>
        </Link>
      )}
    </aside>
  );
}
