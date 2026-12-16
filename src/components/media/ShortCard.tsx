import { SmartImage as Image } from "@/components/ui/SmartImage";
import Link from "next/link";
import { Play } from "lucide-react";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { localizePath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import type { ShortCardData } from "@/types/media";

/**
 * Vertical (9:16) preview tile for an Astra Short. Opens the Shorts player
 * at this short (the vertical feed at /shorts).
 */
export function ShortCard({ short, className }: { short: ShortCardData; className?: string }) {
  const href = `${localizePath(short.lang, "/shorts")}?v=${encodeURIComponent(short.id)}`;

  return (
    <article
      lang={short.lang}
      className={cn("group relative aspect-9/16 overflow-hidden rounded-xl bg-ink shadow-lg shadow-navy-950/20", className)}
    >
      {short.poster ? (
        <Image
          src={short.poster}
          alt=""
          fill
          sizes="(min-width: 1024px) 200px, 45vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <CinematicLogo decorative className="absolute inset-0 h-full" sizes="200px" />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/20 to-ink/30" />
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-2.5">
        <span className="rounded-sm bg-flame-600 px-1.5 py-0.5 text-[0.7rem] font-bold text-white">
          {short.category.name}
        </span>
        <span className="inline-flex items-center gap-1 rounded-sm bg-black/60 px-1.5 py-0.5 font-english text-[0.7rem] font-semibold text-white tabular-nums">
          <Play className="size-3 fill-current" aria-hidden="true" />
          {short.duration}
        </span>
      </div>
      <h3 className="font-headline absolute inset-x-0 bottom-0 p-3 text-[0.98rem] leading-snug text-white">
        <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
          {short.title}
        </Link>
      </h3>
    </article>
  );
}
