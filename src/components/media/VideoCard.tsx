import { SmartImage as Image } from "@/components/ui/SmartImage";
import Link from "next/link";
import { Play } from "lucide-react";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { formatDateTime } from "@/lib/format";
import { localizePath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import type { VideoCardData } from "@/types/media";

/**
 * Video thumbnail card for dark (cinematic) sections. Videos without a poster
 * show the cinematic brand logo instead of an empty box.
 */
export function VideoCard({
  video,
  size = "md",
  sizes,
  className,
}: {
  video: VideoCardData;
  size?: "lg" | "md";
  sizes?: string;
  className?: string;
}) {
  const href = localizePath(video.lang, `/videos/${video.slug}`);
  const large = size === "lg";

  return (
    <article lang={video.lang} className={cn("group relative flex flex-col gap-3", className)}>
      <div className="relative aspect-video overflow-hidden rounded-md bg-ink ring-1 ring-white/10">
        {video.thumbnail ? (
          <Image
            src={video.thumbnail}
            alt=""
            fill
            sizes={sizes ?? (large ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 20vw, 50vw")}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <CinematicLogo shape="wide" decorative className="absolute inset-0" sizes="(min-width: 1024px) 30vw, 50vw" />
        )}
        <div className="absolute inset-0 bg-linear-to-t from-ink/80 via-transparent to-transparent" />
        <span
          className={cn(
            "absolute grid place-items-center rounded-full bg-flame-600 text-white shadow-lg shadow-black/40 transition-transform group-hover:scale-110",
            large ? "top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2" : "bottom-2 left-2 size-9",
          )}
          aria-hidden="true"
        >
          <Play className={cn("fill-current", large ? "ml-1 size-7" : "ml-0.5 size-4")} />
        </span>
        <span className="absolute right-2 bottom-2 rounded-sm bg-black/75 px-1.5 py-0.5 font-english text-xs font-semibold text-white tabular-nums">
          {video.duration}
        </span>
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs font-bold tracking-wide text-gold-400 uppercase">
          {video.kind ?? video.category.name}
        </span>
        <h3
          className={cn(
            "font-headline text-white group-hover:text-gold-200",
            large ? "text-xl sm:text-2xl" : "line-clamp-2 text-base",
          )}
        >
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            {video.title}
          </Link>
        </h3>
        <time dateTime={video.publishedAt} className="text-xs text-white/55">
          {formatDateTime(video.publishedAt, video.lang)}
        </time>
      </div>
    </article>
  );
}
