import type { Locale } from "@/lib/i18n/config";
import type { NewsCardData } from "@/types/news";

/**
 * Full article model used by the article page.
 *
 * One article can hold any mix of media: several photos, several videos
 * (uploaded files or YouTube links) and text — or text only. Media items live
 * in `media` (ordered); the body places them between paragraphs by id.
 * Media not placed in the body is shown in a "Photos & videos" section.
 * This mirrors the planned `articles` / `article_translations` /
 * `article_media` tables (Step 5).
 */

export type MediaType = "image" | "video";

/** Where a video comes from. Images are always "upload". */
export type MediaSource = "upload" | "youtube";

export interface MediaItem {
  id: string;
  type: MediaType;
  source: MediaSource;
  /** Image URL, video file URL, or the YouTube watch/short URL. */
  url: string;
  /** Poster for videos (optional — YouTube provides its own). */
  thumbnail?: string;
  caption?: string;
  alt?: string;
  credit?: string;
  /** Display order within the article. */
  order: number;
}

/** Inline formatting from the editor: bold, italic, underline, strike, links, line breaks. */
export type InlineMark = "b" | "i" | "u" | "s";
export type Inline = { text: string; marks?: InlineMark[]; href?: string } | { br: true };

/**
 * `text` is always the plain text (reading time, summaries). `rich`, when present,
 * carries the editor's formatting — built by a strict parser, never raw HTML.
 */
export type ArticleBlock =
  | { type: "paragraph"; text: string; rich?: Inline[] }
  | { type: "heading"; text: string; level?: 2 | 3; rich?: Inline[] }
  | { type: "quote"; text: string; cite?: string; rich?: Inline[] }
  | { type: "list"; ordered: boolean; items: Inline[][] }
  /** A single photo or video placed between paragraphs. */
  | { type: "media"; mediaId: string }
  /** Several photos shown as a gallery with a full-screen viewer. */
  | { type: "gallery"; mediaIds: string[]; title?: string };

export interface Reporter {
  id: string;
  name: string;
  role: string;
}

export interface Article {
  slug: string;
  /** Language this version is written in (English falls back to Hindi). */
  lang: Locale;
  title: string;
  subtitle?: string;
  excerpt?: string;
  category: { slug: string; name: string };
  /** Cover can be a photo or a video; absent for text-only stories. */
  cover?: MediaItem;
  media: MediaItem[];
  body: ArticleBlock[];
  reporter: Reporter;
  tags: string[];
  publishedAt: string;
  updatedAt?: string;
  readingMinutes: number;
  flags?: { breaking?: boolean; exclusive?: boolean };
  /** Card summary of this article (for lists, related news). */
  card: NewsCardData;
}
