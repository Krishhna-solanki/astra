"use client";

import { SmartImage as Image } from "@/components/ui/SmartImage";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, Pause, Play, Share2, Volume2, VolumeX } from "lucide-react";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import { youTubeId, youTubeThumbnail } from "@/lib/video";

export interface FeedShort {
  slug: string;
  lang: Locale;
  title: string;
  category: { slug: string; name: string };
  source: "upload" | "youtube";
  url: string;
  poster?: string;
  duration: string;
}

export interface FeedLabels {
  feed: string;
  mute: string;
  unmute: string;
  play: string;
  pause: string;
  previous: string;
  next: string;
  share: string;
  copied: string;
  tapForSound: string;
  videoUnsupported: string;
}

/**
 * Vertical Shorts feed: one Short per screen, scroll (or swipe) to the next.
 * - The Short in view plays by itself, muted (browsers only allow muted
 *   autoplay). Tap the video to pause / play, the speaker button for sound.
 * - YouTube Shorts load YouTube only when the reader taps play.
 * - The address bar follows the Short in view (?v=<slug>), so a shared or
 *   reloaded link opens the same Short.
 */
export function ShortsFeed({ items, labels }: { items: FeedShort[]; labels: FeedLabels }) {
  const wanted = useSearchParams().get("v");
  const start = Math.max(0, items.findIndex((s) => s.slug === wanted));
  const [active, setActive] = useState(start);
  const [muted, setMuted] = useState(true);
  const wrap = useRef<HTMLDivElement>(null);
  const feed = useRef<HTMLDivElement>(null);
  const slides = useRef<(HTMLElement | null)[]>([]);

  // Fit the feed under the sticky menu, opened at the Short in the link.
  useEffect(() => {
    const w = wrap.current;
    if (w) {
      // Explicit maths: the page's scroll-padding (for anchor links) must not apply here.
      const menu = parseFloat(getComputedStyle(w).scrollMarginTop) || 0;
      window.scrollTo({ top: w.getBoundingClientRect().top + window.scrollY - menu, behavior: "instant" });
    }
    const el = slides.current[start];
    if (el && feed.current) feed.current.scrollTo({ top: el.offsetTop, behavior: "instant" });
    // Only on first render: later ?v= changes come from this feed itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Track which Short fills the screen.
  useEffect(() => {
    const root = feed.current;
    if (!root) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
        }
      },
      { root, threshold: 0.6 },
    );
    slides.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [items.length]);

  // Keep the link in the address bar on the Short in view.
  useEffect(() => {
    const slug = items[active]?.slug;
    if (!slug) return;
    const url = new URL(window.location.href);
    if (url.searchParams.get("v") === slug) return;
    url.searchParams.set("v", slug);
    window.history.replaceState(window.history.state, "", url);
  }, [active, items]);

  const go = useCallback((index: number) => {
    const el = slides.current[index];
    if (el && feed.current) feed.current.scrollTo({ top: el.offsetTop, behavior: "smooth" });
  }, []);

  // Arrow keys / j k move between Shorts on desktop.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        go(Math.min(items.length - 1, active + 1));
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        go(Math.max(0, active - 1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, go, items.length]);

  return (
    <div ref={wrap} className="relative scroll-mt-[3.25rem]">
      <div
        ref={feed}
        aria-label={labels.feed}
        className="no-scrollbar relative h-[calc(100dvh-3.25rem)] snap-y snap-mandatory overflow-y-auto"
      >
        {items.map((s, i) => (
          <section
            key={s.slug}
            ref={(el) => {
              slides.current[i] = el;
            }}
            data-index={i}
            data-slug={s.slug}
            aria-roledescription="short"
            aria-label={s.title}
            className="flex h-full snap-start snap-always items-center justify-center py-3"
          >
            <ShortSlide short={s} active={i === active} near={Math.abs(i - active) <= 1} muted={muted} setMuted={setMuted} labels={labels} />
          </section>
        ))}
      </div>

      <div className="absolute top-1/2 right-4 hidden -translate-y-1/2 flex-col gap-3 md:flex">
        <button
          type="button"
          onClick={() => go(active - 1)}
          disabled={active === 0}
          aria-label={labels.previous}
          className="grid size-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronUp className="size-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => go(active + 1)}
          disabled={active >= items.length - 1}
          aria-label={labels.next}
          className="grid size-11 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronDown className="size-6" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function ShortSlide({
  short,
  active,
  near,
  muted,
  setMuted,
  labels,
}: {
  short: FeedShort;
  active: boolean;
  /** Load the video file only for the Short in view and its neighbours. */
  near: boolean;
  muted: boolean;
  setMuted: (m: boolean) => void;
  labels: FeedLabels;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [ytOpen, setYtOpen] = useState(false);
  const ytId = short.source === "youtube" ? youTubeId(short.url) : null;
  const poster = short.poster ?? (ytId ? youTubeThumbnail(ytId) : undefined);

  // Play the Short in view; pause (and rewind) the others.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (active) {
      v.play().then(
        () => setPaused(false),
        () => setPaused(true),
      );
    } else {
      v.pause();
      v.currentTime = 0;
    }
  }, [active]);

  // A YouTube Short closes again when scrolled away.
  const showYt = ytOpen && active;

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      v.play().then(() => setPaused(false), () => setPaused(true));
    } else {
      v.pause();
      setPaused(true);
    }
  }

  return (
    <div
      lang={short.lang}
      className="relative aspect-9/16 h-full max-h-full max-w-full overflow-hidden rounded-xl bg-ink shadow-2xl shadow-black/50"
    >
      {short.source === "upload" ? (
        <video
          ref={video}
          src={near ? short.url : undefined}
          poster={poster}
          muted={muted}
          loop
          playsInline
          preload={near ? "auto" : "none"}
          onClick={toggle}
          className="absolute inset-0 size-full cursor-pointer object-cover"
          aria-label={short.title}
        >
          {labels.videoUnsupported}
        </video>
      ) : showYt && ytId ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&playsinline=1&loop=1&playlist=${ytId}`}
          title={short.title}
          allow="autoplay; encrypted-media; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button type="button" onClick={() => setYtOpen(true)} aria-label={`${labels.play}: ${short.title}`} className="absolute inset-0 size-full">
          {poster ? (
            <Image src={poster} alt="" fill sizes="(min-width: 768px) 420px, 100vw" className="object-cover" />
          ) : (
            <CinematicLogo decorative className="absolute inset-0 h-full" sizes="420px" />
          )}
          <span className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-flame-600 text-white shadow-xl">
            <Play className="ml-1 size-7 fill-current" aria-hidden="true" />
          </span>
        </button>
      )}

      {/* Pause indicator for uploads */}
      {short.source === "upload" && paused && (
        <button
          type="button"
          onClick={toggle}
          aria-label={labels.play}
          className="absolute top-1/2 left-1/2 grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white"
        >
          <Play className="ml-1 size-7 fill-current" aria-hidden="true" />
        </button>
      )}

      {/* Top bar: category, duration, sound */}
      {!showYt && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-linear-to-b from-black/60 to-transparent p-3">
          <span className="rounded-sm bg-flame-600 px-2 py-0.5 text-xs font-bold text-white">{short.category.name}</span>
          {short.source === "upload" && (
            <span className="pointer-events-auto flex items-center gap-2">
              {!paused && (
                <button
                  type="button"
                  onClick={toggle}
                  aria-label={labels.pause}
                  className="grid size-9 place-items-center rounded-full bg-black/50 text-white"
                >
                  <Pause className="size-4 fill-current" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setMuted(!muted)}
                aria-label={muted ? labels.unmute : labels.mute}
                aria-pressed={!muted}
                className={cn("flex h-9 items-center gap-1.5 rounded-full bg-black/50 px-2.5 text-white", muted && "pr-3")}
              >
                {muted ? <VolumeX className="size-4" aria-hidden="true" /> : <Volume2 className="size-4" aria-hidden="true" />}
                {muted && active && <span className="text-xs font-semibold">{labels.tapForSound}</span>}
              </button>
            </span>
          )}
        </div>
      )}

      {/* Bottom: title and share */}
      {!showYt && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end gap-3 bg-linear-to-t from-black/85 via-black/40 to-transparent p-4 pt-16">
          <div className="min-w-0 flex-1">
            <h2 className="font-headline text-lg leading-snug text-white">{short.title}</h2>
            <p className="mt-1 font-english text-xs text-white/70 tabular-nums">{short.duration}</p>
          </div>
          <ShareShort short={short} labels={labels} />
        </div>
      )}
    </div>
  );
}

/** Phone share sheet where available, else copies the link. */
function ShareShort({ short, labels }: { short: FeedShort; labels: FeedLabels }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = new URL(localizePath(short.lang, "/shorts"), window.location.origin);
    url.searchParams.set("v", short.slug);
    const link = url.toString();
    if (navigator.share) {
      try {
        await navigator.share({ title: short.title, url: link });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(labels.share, link);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      aria-label={copied ? labels.copied : labels.share}
      className="pointer-events-auto flex shrink-0 flex-col items-center gap-1 text-white"
    >
      <span className="grid size-11 place-items-center rounded-full bg-white/15 backdrop-blur">
        {copied ? <Check className="size-5" aria-hidden="true" /> : <Share2 className="size-5" aria-hidden="true" />}
      </span>
      <span className="text-[0.7rem] font-semibold">{copied ? labels.copied : labels.share}</span>
    </button>
  );
}

/** Shown while the feed reads the link (?v=). */
export function ShortsFeedSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="flex h-[calc(100dvh-3.25rem)] items-center justify-center py-3">
      <div className="aspect-9/16 h-full animate-pulse rounded-xl bg-white/10" />
    </div>
  );
}
