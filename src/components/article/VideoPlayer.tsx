"use client";

import { SmartImage as Image } from "@/components/ui/SmartImage";
import { useState } from "react";
import { Play } from "lucide-react";
import { youTubeEmbedUrl, youTubeId, youTubeThumbnail } from "@/lib/video";
import type { MediaItem } from "@/types/article";

/**
 * Plays an article video.
 * - Uploaded file (Cloudinary): native <video> with controls.
 * - YouTube link: shows the thumbnail first and loads YouTube only when the
 *   reader presses play — faster page and no YouTube cookies before that.
 */
export function VideoPlayer({
  media,
  labels,
  preload,
}: {
  media: MediaItem;
  labels: { playVideo: string; videoUnsupported: string };
  preload?: boolean;
}) {
  const [playing, setPlaying] = useState(false);
  const title = media.caption ?? labels.playVideo;

  if (media.source === "youtube") {
    const id = youTubeId(media.url);
    if (!id) {
      return (
        <a href={media.url} target="_blank" rel="noopener noreferrer" className="block rounded-md bg-ink p-6 text-white underline">
          {title}
        </a>
      );
    }
    if (playing) {
      return (
        <iframe
          src={youTubeEmbedUrl(id)}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="aspect-video w-full rounded-md bg-ink"
        />
      );
    }
    return (
      <button
        type="button"
        onClick={() => setPlaying(true)}
        className="group relative block aspect-video w-full overflow-hidden rounded-md bg-ink"
        aria-label={`${labels.playVideo}: ${title}`}
      >
        <Image
          src={media.thumbnail ?? youTubeThumbnail(id)}
          alt=""
          fill
          sizes="(min-width: 1024px) 760px, 100vw"
          preload={preload}
          className="object-cover opacity-90 transition-opacity group-hover:opacity-100"
        />
        <span className="absolute inset-0 bg-linear-to-t from-ink/60 to-transparent" aria-hidden="true" />
        <span
          className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-flame-600 text-white shadow-xl shadow-black/40 transition-transform group-hover:scale-110"
          aria-hidden="true"
        >
          <Play className="ml-1 size-7 fill-current" />
        </span>
        <span className="absolute right-3 bottom-3 rounded-sm bg-black/70 px-2 py-0.5 font-english text-xs font-semibold text-white">
          YouTube
        </span>
      </button>
    );
  }

  return (
    <video
      controls
      playsInline
      preload="metadata"
      poster={media.thumbnail}
      className="aspect-video w-full rounded-md bg-ink"
      aria-label={title}
    >
      <source src={media.url} />
      {labels.videoUnsupported}
    </video>
  );
}
