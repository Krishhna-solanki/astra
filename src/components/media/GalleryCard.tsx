import { SmartImage as Image } from "@/components/ui/SmartImage";
import Link from "next/link";
import { Images } from "lucide-react";
import { localizePath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import type { GalleryCardData } from "@/types/media";

/** Photo album tile: cover photo, title over a gradient, photo count. */
export function GalleryCard({
  gallery,
  photosLabel,
  large,
  className,
}: {
  gallery: GalleryCardData;
  photosLabel: string;
  large?: boolean;
  className?: string;
}) {
  return (
    <article lang={gallery.lang} className={cn("group relative overflow-hidden rounded-lg bg-navy-950", className)}>
      <Image
        src={gallery.cover}
        alt=""
        fill
        sizes={large ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"}
        className="object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-linear-to-t from-ink/90 via-ink/10 to-transparent" />
      <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
        <Images className="size-3.5" aria-hidden="true" />
        {gallery.count} {photosLabel}
      </span>
      <h3
        className={cn(
          "font-headline absolute inset-x-0 bottom-0 p-4 text-white group-hover:text-gold-200",
          large ? "text-xl sm:text-2xl" : "text-base",
        )}
      >
        <Link
          href={localizePath(gallery.lang, `/photos/${gallery.slug}`)}
          className="after:absolute after:inset-0 focus-visible:outline-none"
        >
          {gallery.title}
        </Link>
      </h3>
    </article>
  );
}
