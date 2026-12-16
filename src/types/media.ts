import type { Locale } from "@/lib/i18n/config";

/** Summary of a video for listings (built from src/lib/data/videos.ts). */
export interface VideoCardData {
  slug: string;
  lang: Locale;
  title: string;
  category: { slug: string; name: string };
  /** Poster image. Optional: falls back to the cinematic brand logo. */
  thumbnail?: string;
  /** "4:32" */
  duration: string;
  publishedAt: string;
  /** e.g. Interview, Ground report — shown as a label. */
  kind?: string;
}

/** Summary of an Astra Short (vertical reel). Separate from articles. */
export interface ShortCardData {
  id: string;
  lang: Locale;
  title: string;
  category: { slug: string; name: string };
  poster?: string;
  duration: string;
}

/** Summary of a photo gallery album. */
export interface GalleryCardData {
  slug: string;
  lang: Locale;
  title: string;
  cover: string;
  count: number;
  publishedAt: string;
}

export interface BreakingItem {
  id: string;
  /** Language the text is in (English page falls back to Hindi per item). */
  lang: Locale;
  text: string;
  /** Language-neutral path, e.g. /news/slug. */
  href: string;
}
