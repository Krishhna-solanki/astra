import "server-only";
import { getCategories, getHomeCards, getTrending, newsMode } from "@/lib/data/news";
import type { Locale } from "@/lib/i18n/config";
import { getShorts, listVideos, toShortCard, toVideoCard } from "@/lib/data/videos";
import { breakingItems, galleries, type Tx } from "@/lib/mock/home-data";
import type { BreakingItem, GalleryCardData } from "@/types/media";
import type { NewsCardData } from "@/types/news";

/**
 * Homepage data access.
 *
 * Stories come from src/lib/data/news.ts (database when connected, demo
 * otherwise). Each item is in the reader's language when an English version
 * exists, else Hindi (its card then renders with Hindi typography and links).
 *
 * Videos and Shorts come from src/lib/data/videos.ts (Step 8). Photo
 * galleries have no table yet, so they are shown only in demo mode.
 */

/** Pick the requested language, falling back to Hindi. */
function pick(tx: Tx, locale: Locale): { text: string; lang: Locale } {
  if (locale === "en" && tx.en) return { text: tx.en, lang: "en" };
  return { text: tx.hi, lang: "hi" };
}

/** Sections with their own place on the homepage; the rest get small blocks. */
const FEATURED_SECTIONS = ["madhya-pradesh", "india", "politics", "local"];

export async function getHomepageData(locale: Locale) {
  const [byDate, trending, categories, videoPage, shortList] = await Promise.all([
    getHomeCards(locale),
    getTrending(locale),
    getCategories(),
    listVideos({ locale, pageSize: 5 }),
    getShorts(locale, 10),
  ]);
  const demo = newsMode === "demo";
  const visible = new Set(categories.filter((c) => c.visible).map((c) => c.slug as string));
  const names = Object.fromEntries(categories.map((c) => [c.slug, c[locale]])) as Record<string, string>;
  const withImage = byDate.filter((a) => a.image);
  const inCategory = (slug: string) => (visible.has(slug) ? byDate.filter((a) => a.category.slug === slug) : []);

  // Lead story = latest breaking story with a photo (else the latest story); then 3 top stories from other sections.
  const featured: NewsCardData | undefined = withImage.find((a) => a.flags?.breaking) ?? withImage[0] ?? byDate[0];
  const topStories = (withImage.length ? withImage : byDate)
    .filter((a) => a !== featured && a.category.slug !== featured?.category.slug)
    .slice(0, 3);
  const shown = new Set<NewsCardData>([...(featured ? [featured] : []), ...topStories]);

  const breaking: BreakingItem[] = demo
    ? breakingItems.map((b) => {
        const { text, lang } = pick(b.text, locale);
        return { id: b.id, href: b.href, text, lang };
      })
    : byDate
        .filter((a) => a.flags?.breaking)
        .slice(0, 6)
        .map((a) => ({ id: a.slug, href: `/news/${a.slug}`, text: a.title, lang: a.lang }));

  const galleryCards: GalleryCardData[] = demo
    ? galleries.map((g) => {
        const { text, lang } = pick(g.title, locale);
        return { slug: g.slug, lang, title: text, cover: g.cover, count: g.count, publishedAt: g.publishedAt };
      })
    : [];

  return {
    breaking,
    featured,
    topStories,
    latest: byDate.filter((a) => !shown.has(a)).slice(0, 7),
    trending,
    /** Category names as set in the admin panel. */
    names,
    sections: {
      madhyaPradesh: inCategory("madhya-pradesh").filter((a) => !shown.has(a)),
      india: inCategory("india"),
      politics: inCategory("politics"),
      local: inCategory("local"),
    },
    categoryBlocks: categories
      .filter((c) => c.visible && !FEATURED_SECTIONS.includes(c.slug))
      .map((c) => ({ slug: c.slug, items: inCategory(c.slug).slice(0, 3) })),
    videos: videoPage.items.map(toVideoCard),
    shorts: shortList.map(toShortCard),
    galleries: galleryCards,
  };
}

export type HomepageData = Awaited<ReturnType<typeof getHomepageData>>;
