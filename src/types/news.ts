import type { Locale } from "@/lib/i18n/config";

/**
 * The shape a news card needs. It is deliberately a *summary* of an article:
 * the full article model (translations, ordered media items, tags, SEO) is
 * defined with the database schema in Step 5.
 */
export interface NewsCardImage {
  src: string;
  alt: string;
}

export interface NewsCardData {
  slug: string;
  /** Language the headline/excerpt are written in — drives typography. */
  lang: Locale;
  title: string;
  excerpt?: string;
  category: { slug: string; name: string };
  /** Optional: articles can be text-only. */
  image?: NewsCardImage;
  publishedAt: string; // ISO 8601
  reporter?: string;
  readingMinutes?: number;
  /** Counts of media attached to the article — an article can have both. */
  media?: { images?: number; videos?: number };
  flags?: { breaking?: boolean; exclusive?: boolean };
}
