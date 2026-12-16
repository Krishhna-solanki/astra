import "server-only";
import type { Locale } from "@/lib/i18n/config";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Article } from "@/types/article";
import type { NewsCardData } from "@/types/news";
import { dbSource } from "./db-source";
import { mockSource } from "./mock-source";
import type { SiteCategory } from "./source";

/**
 * News data access — the only place pages get article data from.
 *
 * With Supabase configured, everything comes from the database (published
 * stories only). Without it, the site shows the demo stories from src/lib/mock.
 *
 * Language: each story is returned in the requested language when an English
 * version exists, otherwise in Hindi (per story, never mixed).
 */

export { CATEGORY_SLUGS, isCategorySlug, type CategorySlug } from "@/lib/routes";
import type { CategorySlug } from "@/lib/routes";
export type { SiteCategory };

const source = isSupabaseConfigured ? dbSource : mockSource;

/** "database" or "demo" — pages use it to hide demo-only sections. */
export const newsMode = source.mode;

/** All categories in menu order (hidden ones included, flagged). */
export function getCategories(): Promise<SiteCategory[]> {
  return source.categories();
}

/** Category label in a language (as set in the admin panel). */
export async function getCategoryName(slug: string, lang: Locale): Promise<string> {
  const c = (await getCategories()).find((x) => x.slug === slug);
  return c ? c[lang] : slug;
}

export function getArticle(slug: string, locale: Locale): Promise<Article | null> {
  return source.article(slug, locale);
}

/** Slugs to pre-render at build time. Never empty (the build needs one sample). */
export async function getArticleSlugs(): Promise<string[]> {
  const slugs = await source.slugs();
  return slugs.length ? slugs : ["astra"];
}

export interface ArticleList {
  items: NewsCardData[];
  total: number;
  page: number;
  pageCount: number;
}

/** Newest-first list, optionally for one category, paginated. */
export async function listArticles({
  locale,
  category,
  page = 1,
  pageSize = 12,
}: {
  locale: Locale;
  category?: CategorySlug;
  page?: number;
  pageSize?: number;
}): Promise<ArticleList> {
  const wanted = Math.max(1, Math.floor(page));
  let res = await source.cards({ category, limit: pageSize, offset: (wanted - 1) * pageSize }, locale);
  const pageCount = Math.max(1, Math.ceil(res.total / pageSize));
  // Asked past the end (e.g. ?page=99): show the last page.
  if (wanted > pageCount) res = await source.cards({ category, limit: pageSize, offset: (pageCount - 1) * pageSize }, locale);
  return { items: res.items, total: res.total, page: Math.min(wanted, pageCount), pageCount };
}

/** Same-category stories first, then the latest, excluding the current one. */
export async function getRelated(article: Article, locale: Locale, count = 4): Promise<NewsCardData[]> {
  const [same, latest] = await Promise.all([
    source.cards({ category: article.category.slug as CategorySlug, limit: count + 1, offset: 0 }, locale),
    source.cards({ limit: count + 5, offset: 0 }, locale),
  ]);
  const out = new Map<string, NewsCardData>();
  for (const c of [...same.items, ...latest.items]) if (c.slug !== article.slug && !out.has(c.slug)) out.set(c.slug, c);
  return [...out.values()].slice(0, count);
}

export function getTrending(locale: Locale): Promise<NewsCardData[]> {
  return source.trending(locale);
}

/** Recent cards for the homepage, newest first. */
export function getHomeCards(locale: Locale): Promise<NewsCardData[]> {
  return source.homeCards(locale);
}
