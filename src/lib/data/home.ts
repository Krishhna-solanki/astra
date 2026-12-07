import "server-only";
import { categoryName, getAllCards } from "@/lib/data/news";
import type { Locale } from "@/lib/i18n/config";
import { breakingItems, galleries, shorts, trendingSlugs, videos, type Tx } from "@/lib/mock/home-data";
import type { BreakingItem, GalleryCardData, ShortCardData, VideoCardData } from "@/types/media";
import type { NewsCardData } from "@/types/news";

/**
 * Homepage data access.
 *
 * Returns content in the reader's language. Every item is resolved on its own:
 * if an English version exists the English page shows it; if not, the item
 * falls back to Hindi (and its card renders with Hindi typography and links).
 * Article cards come from src/lib/data/news.ts, so counts and images always
 * match the article pages.
 *
 * Step 5: the same function signature will query Supabase, so pages won't change.
 */

/** Pick the requested language, falling back to Hindi. */
function pick(tx: Tx, locale: Locale): { text: string; lang: Locale } {
  if (locale === "en" && tx.en) return { text: tx.en, lang: "en" };
  return { text: tx.hi, lang: "hi" };
}

function category(slug: string, lang: Locale) {
  return { slug, name: categoryName(slug, lang) };
}

export async function getHomepageData(locale: Locale) {
  const byDate = await getAllCards(locale);
  const withImage = byDate.filter((a) => a.image);
  const inCategory = (slug: string) => byDate.filter((a) => a.category.slug === slug);
  const bySlug = new Map(byDate.map((a) => [a.slug, a]));

  // Lead story = latest breaking article with a photo; then 3 top stories from other sections.
  const featured = withImage.find((a) => a.flags?.breaking) ?? withImage[0];
  const topStories = withImage
    .filter((a) => a !== featured && a.category.slug !== featured.category.slug)
    .slice(0, 3);
  const shown = new Set<NewsCardData>([featured, ...topStories]);

  const breaking: BreakingItem[] = breakingItems.map((b) => {
    const { text, lang } = pick(b.text, locale);
    return { id: b.id, href: b.href, text, lang };
  });

  const videoCards: VideoCardData[] = videos.map((v) => {
    const { text, lang } = pick(v.title, locale);
    return {
      slug: v.slug,
      lang,
      title: text,
      category: category(v.category, lang),
      kind: v.kind ? (lang === "en" ? v.kind.en : v.kind.hi) : undefined,
      thumbnail: v.thumbnail,
      duration: v.duration,
      publishedAt: v.publishedAt,
    };
  });

  const shortCards: ShortCardData[] = shorts.map((s) => {
    const { text, lang } = pick(s.title, locale);
    return { id: s.id, lang, title: text, category: category(s.category, lang), poster: s.poster, duration: s.duration };
  });

  const galleryCards: GalleryCardData[] = galleries.map((g) => {
    const { text, lang } = pick(g.title, locale);
    return { slug: g.slug, lang, title: text, cover: g.cover, count: g.count, publishedAt: g.publishedAt };
  });

  return {
    breaking,
    featured,
    topStories,
    latest: byDate.filter((a) => !shown.has(a)).slice(0, 7),
    trending: trendingSlugs.map((s) => bySlug.get(s)).filter((a): a is NewsCardData => Boolean(a)),
    sections: {
      madhyaPradesh: inCategory("madhya-pradesh").filter((a) => !shown.has(a)),
      india: inCategory("india"),
      politics: inCategory("politics"),
      local: inCategory("local"),
    },
    categoryBlocks: (
      ["business", "sports", "entertainment", "technology", "education", "health", "international"] as const
    ).map((slug) => ({ slug, items: inCategory(slug).slice(0, 3) })),
    videos: videoCards,
    shorts: shortCards,
    galleries: galleryCards,
  };
}

export type HomepageData = Awaited<ReturnType<typeof getHomepageData>>;
