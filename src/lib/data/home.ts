import "server-only";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import {
  articles,
  breakingItems,
  galleries,
  reporterName,
  shorts,
  trendingSlugs,
  videos,
  type DemoArticle,
  type Tx,
} from "@/lib/mock/home-data";
import { primaryNav } from "@/lib/navigation";
import type { BreakingItem, GalleryCardData, ShortCardData, VideoCardData } from "@/types/media";
import type { NewsCardData } from "@/types/news";

/**
 * Homepage data access.
 *
 * Returns content in the reader's language. Every item is resolved on its own:
 * if an English version exists the English page shows it; if not, the item
 * falls back to Hindi (and its card renders with Hindi typography and links).
 *
 * Step 2: reads demo content from src/lib/mock.
 * Step 5: the same function signature will query Supabase, so pages won't change.
 */

/** Pick the requested language, falling back to Hindi. */
function pick(tx: Tx, locale: Locale): { text: string; lang: Locale } {
  if (locale === "en" && tx.en) return { text: tx.en, lang: "en" };
  return { text: tx.hi, lang: "hi" };
}

/** Category label in the given language, from the interface dictionary. */
function category(slug: string, lang: Locale) {
  const item = primaryNav.find((i) => i.href === `/${slug}`);
  return { slug, name: item ? getDictionary(lang).nav[item.key] : slug };
}

function toCard(a: DemoArticle, locale: Locale): NewsCardData {
  const { text: title, lang } = pick(a.title, locale);
  const excerpt = a.excerpt ? (lang === "en" ? a.excerpt.en : a.excerpt.hi) : undefined;
  return {
    slug: a.slug,
    lang,
    title,
    excerpt,
    category: category(a.category, lang),
    image: a.image
      ? { src: a.image, alt: lang === "en" ? `${title} (demo image)` : `${title} (डेमो चित्र)` }
      : undefined,
    publishedAt: a.publishedAt,
    reporter: lang === "en" ? reporterName.en : reporterName.hi,
    media: a.media,
    flags: a.flags,
  };
}

export async function getHomepageData(locale: Locale) {
  const cards = articles.map((a) => toCard(a, locale));

  const byDate = [...cards].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const withImage = byDate.filter((a) => a.image);
  const inCategory = (slug: string) => byDate.filter((a) => a.category.slug === slug);
  const bySlug = new Map(cards.map((a) => [a.slug, a]));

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
