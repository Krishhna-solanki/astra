import { SmartImage as Image } from "@/components/ui/SmartImage";
import { VideoPlayer } from "@/components/article/VideoPlayer";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/article";

/** One photo or video with its caption and credit. */
export function ArticleMedia({
  media,
  t,
  preload,
  className,
}: {
  media: MediaItem;
  t: Dictionary["article"];
  preload?: boolean;
  className?: string;
}) {
  return (
    <figure className={cn("flex flex-col gap-2", className)}>
      {media.type === "image" ? (
        <div className="relative aspect-video overflow-hidden rounded-md bg-silver-100">
          <Image
            src={media.url}
            alt={media.alt ?? media.caption ?? ""}
            fill
            sizes="(min-width: 1024px) 760px, 100vw"
            preload={preload}
            className="object-cover"
          />
        </div>
      ) : (
        <VideoPlayer media={media} labels={{ playVideo: t.playVideo, videoUnsupported: t.videoUnsupported }} preload={preload} />
      )}
      {(media.caption || media.credit) && (
        <figcaption className="border-l-2 border-silver-300 pl-3 text-sm text-silver-600">
          {media.caption}
          {media.credit && (
            <span className="ml-1.5 text-silver-500">
              · {t.credit}: {media.credit}
            </span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
