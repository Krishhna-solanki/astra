import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { CATEGORY_SLUGS, isCategorySlug, type CategorySlug } from "@/lib/routes";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/config";
import { youTubeId, youTubeThumbnail } from "@/lib/video";
import type { Article, MediaItem } from "@/types/article";
import type { NewsCardData } from "@/types/news";
import { htmlPlainText, htmlToBlocks } from "./html";
import type { NewsSource, SiteCategory } from "./source";

/**
 * Published news from Supabase (Step 7).
 *
 * Reads go through the public database functions news_cards / news_article /
 * news_categories (published stories only, bylines as names only).
 * Results are cached by Next.js and tagged, so the admin panel can refresh
 * the site the moment a story is published (see /api/revalidate). Without
 * that call, cached pages still refresh within a few minutes.
 */

export const NEWS_TAG = "news";
export const CATEGORIES_TAG = "categories";
/** Fallback refresh if an on-demand refresh is missed: check every 5 minutes, drop after an hour. */
export const LIFE = { stale: 60, revalidate: 300, expire: 3600 };

/* ------------------------------------------------------------------ raw rows */

type Tx = { title: string; excerpt: string; chars?: number; subtitle?: string; bodyHtml?: string };
type RawMedia = {
  id?: string;
  type: "image" | "video";
  source: "upload" | "youtube";
  url: string;
  thumbnail: string | null;
  alt: string | null;
  caption?: string | null;
  credit?: string | null;
};
interface RawCard {
  slug: string;
  category: string;
  publishedAt: string;
  updatedAt: string;
  breaking: boolean;
  exclusive: boolean;
  author: string | null;
  hi: Tx;
  en: Tx | null;
  cover: RawMedia | null;
  images: number;
  videos: number;
}
interface RawArticle extends Omit<RawCard, "author" | "cover" | "images" | "videos"> {
  tags: string[];
  author: { key: string; name: string; district: string | null };
  coverMediaId: string | null;
  media: (RawMedia & { id: string })[];
}
type RawCategory = { slug: string; hi: string; en: string; visible: boolean };

/* ------------------------------------------------------------------ fetchers (cached) */

let client: SupabaseClient | null = null;
function db() {
  client ??= createClient(supabaseUrl!, supabaseKey!, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return client;
}

export async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(`Supabase ${fn} failed: ${error.message}`);
  return data as T;
}

async function fetchCards(category: string | null, limit: number, offset: number) {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife(LIFE);
  return rpc<{ total: number; items: RawCard[] }>("news_cards", { p_category: category, p_limit: limit, p_offset: offset });
}

async function fetchArticle(slug: string) {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife(LIFE);
  return rpc<RawArticle | null>("news_article", { p_slug: slug });
}

async function fetchCategories() {
  "use cache";
  cacheTag(CATEGORIES_TAG);
  cacheLife(LIFE);
  return rpc<RawCategory[]>("news_categories");
}

/* ------------------------------------------------------------------ mapping */

const pickLang = (locale: Locale, en: unknown): Locale => (locale === "en" && en ? "en" : "hi");

function categoryOf(cats: SiteCategory[], slug: string, lang: Locale) {
  const c = cats.find((x) => x.slug === slug);
  return { slug, name: c ? c[lang] : slug };
}

function posterOf(m: { type: string; source: string; url: string; thumbnail?: string | null } | null | undefined) {
  if (!m) return undefined;
  if (m.type === "image") return m.url;
  if (m.thumbnail) return m.thumbnail;
  const id = m.source === "youtube" ? youTubeId(m.url) : null;
  return id ? youTubeThumbnail(id) : undefined;
}

/** About 6 characters per word, 200 words a minute. */
const minutesFor = (chars = 0) => Math.max(1, Math.round(chars / 6 / 200));

function toCard(r: RawCard, locale: Locale, cats: SiteCategory[]): NewsCardData {
  const lang = pickLang(locale, r.en);
  const tx = (lang === "en" ? r.en : r.hi)!;
  const src = posterOf(r.cover);
  return {
    slug: r.slug,
    lang,
    title: tx.title,
    excerpt: tx.excerpt || undefined,
    category: categoryOf(cats, r.category, lang),
    image: src ? { src, alt: r.cover?.alt || tx.title } : undefined,
    publishedAt: r.publishedAt,
    reporter: r.author || undefined,
    readingMinutes: minutesFor(tx.chars),
    media: { images: r.images, videos: r.videos },
    flags: { breaking: r.breaking, exclusive: r.exclusive },
  };
}

function toArticle(r: RawArticle, locale: Locale, cats: SiteCategory[]): Article {
  const lang = pickLang(locale, r.en);
  const tx = (lang === "en" ? r.en : r.hi)!;
  const body = htmlToBlocks(tx.bodyHtml ?? "");
  const plain = htmlPlainText(tx.bodyHtml ?? "");
  const media: MediaItem[] = r.media.map((m, order) => ({
    id: m.id,
    type: m.type,
    source: m.source,
    url: m.url,
    thumbnail: m.thumbnail ?? undefined,
    caption: m.caption ?? undefined,
    alt: m.alt ?? undefined,
    credit: m.credit ?? undefined,
    order,
  }));
  const cover = media.find((m) => m.id === r.coverMediaId);
  const category = categoryOf(cats, r.category, lang);
  const excerpt = tx.excerpt || (plain.length > 200 ? `${plain.slice(0, 197).trimEnd()}…` : plain) || undefined;
  const coverSrc = posterOf(cover);
  const images = media.filter((m) => m.type === "image").length;
  const flags = { breaking: r.breaking, exclusive: r.exclusive };
  const brand = getDictionary(lang).brand.full;
  return {
    slug: r.slug,
    lang,
    title: tx.title,
    subtitle: tx.subtitle || undefined,
    excerpt,
    category,
    cover,
    media,
    body,
    reporter: { id: r.author.key, name: r.author.name, role: r.author.district ? `${brand} · ${r.author.district}` : brand },
    tags: r.tags,
    publishedAt: r.publishedAt,
    updatedAt: r.updatedAt !== r.publishedAt && r.updatedAt > r.publishedAt ? r.updatedAt : undefined,
    readingMinutes: minutesFor(plain.length),
    flags,
    card: {
      slug: r.slug,
      lang,
      title: tx.title,
      excerpt,
      category,
      image: coverSrc ? { src: coverSrc, alt: cover?.alt || tx.title } : undefined,
      publishedAt: r.publishedAt,
      reporter: r.author.name,
      media: { images, videos: media.length - images },
      flags,
    },
  };
}

const byNewest = (a: { publishedAt: string }, b: { publishedAt: string }) => b.publishedAt.localeCompare(a.publishedAt);

/* ------------------------------------------------------------------ source */

async function categories(): Promise<SiteCategory[]> {
  const rows = await fetchCategories();
  return rows
    .filter((r): r is RawCategory & { slug: CategorySlug } => isCategorySlug(r.slug))
    .map((r) => ({ slug: r.slug, hi: r.hi, en: r.en, visible: r.visible }));
}

export const dbSource: NewsSource = {
  mode: "database",
  categories,
  async cards({ category, limit, offset }, locale) {
    const [page, cats] = await Promise.all([fetchCards(category ?? null, limit, offset), categories()]);
    return { total: page.total, items: page.items.map((r) => toCard(r, locale, cats)) };
  },
  async article(slug, locale) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 100) return null;
    const [raw, cats] = await Promise.all([fetchArticle(slug), categories()]);
    return raw ? toArticle(raw, locale, cats) : null;
  },
  async slugs() {
    return (await fetchCards(null, 30, 0)).items.map((r) => r.slug);
  },
  async homeCards(locale) {
    const [latest, cats, ...perCategory] = await Promise.all([
      fetchCards(null, 40, 0),
      categories(),
      ...CATEGORY_SLUGS.map((slug) => fetchCards(slug, 6, 0)),
    ]);
    const seen = new Map<string, RawCard>();
    for (const r of [latest, ...perCategory].flatMap((p) => p.items)) seen.set(r.slug, r);
    return [...seen.values()].map((r) => toCard(r, locale, cats)).sort(byNewest);
  },
  async trending(locale) {
    // No reader counts yet: highlighted (breaking/exclusive) stories first, then the newest.
    const [page, cats] = await Promise.all([fetchCards(null, 30, 0), categories()]);
    const cards = page.items.map((r) => toCard(r, locale, cats));
    const hot = (c: NewsCardData) => (c.flags?.breaking || c.flags?.exclusive ? 0 : 1);
    return cards.sort((a, b) => hot(a) - hot(b) || byNewest(a, b)).slice(0, 5);
  },
};
