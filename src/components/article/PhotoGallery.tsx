"use client";

import { SmartImage as Image } from "@/components/ui/SmartImage";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, Expand, Images, X } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types/article";

const MAX_TILES = 7;

/**
 * Photo grid + full-screen viewer.
 * Viewer: arrow keys, swipe, Esc to close; uses the native <dialog> so focus
 * stays inside while it is open and returns to the photo afterwards.
 */
export function PhotoGallery({
  images,
  title,
  t,
}: {
  images: MediaItem[];
  title?: string;
  t: Dictionary["article"];
}) {
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const swipeStart = useRef<number | null>(null);
  const count = images.length;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index !== null && !dialog.open) dialog.showModal();
    if (index === null && dialog.open) dialog.close();
  }, [index]);

  if (count === 0) return null;

  const go = (delta: number) => setIndex((i) => (i === null ? i : (i + delta + count) % count));
  const shown = images.slice(0, MAX_TILES);
  const hidden = count - shown.length;
  const current = index !== null ? images[index] : null;

  function onPointerDown(e: PointerEvent) {
    swipeStart.current = e.clientX;
  }
  function onPointerUp(e: PointerEvent) {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  }

  return (
    <section className="flex flex-col gap-3" aria-label={title ?? t.mediaSection}>
      {title && (
        <h3 className="font-headline flex items-center gap-2 text-lg text-navy-900">
          <Images className="size-5 text-flame-600" aria-hidden="true" />
          {title}
          <span className="font-english text-sm font-medium text-silver-500">({count})</span>
        </h3>
      )}

      <ul
        className={cn(
          "grid gap-2",
          count === 1 ? "grid-cols-1" : count === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3",
        )}
      >
        {shown.map((img, i) => {
          const lead = count >= 3 && i === 0;
          const isLastWithMore = hidden > 0 && i === shown.length - 1;
          return (
            <li key={img.id} className={cn(lead && "col-span-2 row-span-2")}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                className="group relative block aspect-4/3 w-full overflow-hidden rounded-md bg-silver-100"
                aria-label={`${t.openPhoto}: ${img.alt ?? img.caption ?? ""} (${i + 1}/${count})`}
              >
                <Image
                  src={img.url}
                  alt=""
                  fill
                  sizes={lead ? "(min-width: 1024px) 520px, 100vw" : "(min-width: 1024px) 260px, 50vw"}
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {isLastWithMore ? (
                  <span className="absolute inset-0 grid place-items-center bg-ink/65 font-english text-2xl font-bold text-white">
                    +{hidden + 1}
                  </span>
                ) : (
                  <span className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-full bg-black/55 text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    <Expand className="size-4" aria-hidden="true" />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <dialog
        ref={dialogRef}
        aria-label={t.photoViewer}
        onClose={() => setIndex(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        className="m-0 h-dvh max-h-none w-dvw max-w-none bg-ink p-0 text-white backdrop:bg-black/80"
      >
        {current && (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 px-4 py-3">
              <span className="font-english text-sm text-white/70 tabular-nums" aria-live="polite">
                {index! + 1} / {count}
              </span>
              <button
                type="button"
                onClick={() => setIndex(null)}
                className="grid size-11 place-items-center rounded-full hover:bg-white/10"
                aria-label={t.close}
                autoFocus
              >
                <X className="size-6" aria-hidden="true" />
              </button>
            </div>

            <div className="relative min-h-0 flex-1 touch-pan-y select-none" onPointerDown={onPointerDown} onPointerUp={onPointerUp}>
              <Image
                key={current.id}
                src={current.url}
                alt={current.alt ?? ""}
                fill
                sizes="100vw"
                className="object-contain"
              />
              {count > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    className="absolute top-1/2 left-2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/50 hover:bg-black/75 sm:left-4"
                    aria-label={t.previous}
                  >
                    <ChevronLeft className="size-7" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => go(1)}
                    className="absolute top-1/2 right-2 grid size-12 -translate-y-1/2 place-items-center rounded-full bg-black/50 hover:bg-black/75 sm:right-4"
                    aria-label={t.next}
                  >
                    <ChevronRight className="size-7" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {(current.caption || current.credit) && (
              <p className="mx-auto max-w-3xl px-4 py-4 text-center text-sm text-white/85">
                {current.caption}
                {current.credit && <span className="ml-2 text-white/50">{t.credit}: {current.credit}</span>}
              </p>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}
