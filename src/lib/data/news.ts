import "server-only";
import type { Locale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { articleDetails, DEMO_VIDEO, demoReporters, type DemoBlock, type DemoMedia } from "@/lib/mock/article-details";
import { articles as demoArticles, trendingSlugs, type DemoArticle, type Tx } from "@/lib/mock/home-data";
import { primaryNav } from "@/lib/navigation";
import { youTubeId, youTubeThumbnail } from "@/lib/video";
import type { Article, ArticleBlock, MediaItem } from "@/types/article";
import type { NewsCardData } from "@/types/news";

/**
 * News data access — the only place pages get article data from.
 *
 * Step 3: built from demo content in src/lib/mock.
 * Step 5: these functions query Supabase instead; signatures stay the same.
 *
 * Language: each article is returned in the requested language when an
 * English version exists, otherwise in Hindi (per article, never mixed).
 */

export { CATEGORY_SLUGS, isCategorySlug, type CategorySlug } from "@/lib/routes";
import type { CategorySlug } from "@/lib/routes";

/** Category label in a language, from the interface dictionary. */
export function categoryName(slug: string, lang: Locale): string {
  const item = primaryNav.find((i) => i.href === `/${slug}`);
  return item ? getDictionary(lang).nav[item.key] : slug;
}

/* ------------------------------------------------------------------ helpers */

const tx = (value: Tx | undefined, lang: Locale) =>
  value ? (lang === "en" ? (value.en ?? value.hi) : value.hi) : undefined;

/** An article has an English version when its title (and body, if written) exist in English. */
function articleLang(a: DemoArticle, locale: Locale): Locale {
  if (locale !== "en" || !a.title.en) return "hi";
  const detail = articleDetails[a.slug];
  if (detail && !detail.body.en) return "hi";
  return "en";
}

function toMediaItem(m: DemoMedia, order: number, lang: Locale): MediaItem {
  return {
    id: m.id,
    type: m.type,
    source: m.source,
    url: m.url,
    thumbnail: m.thumbnail,
    caption: tx(m.caption, lang),
    alt: tx(m.alt, lang),
    credit: m.credit,
    order,
  };
}

/** Demo stories without a written body get extra media generated from their counts. */
function generatedMedia(a: DemoArticle): DemoMedia[] {
  const extraImages = Math.max(0, (a.media?.images ?? (a.image ? 1 : 0)) - (a.image ? 1 : 0));
  const videos = a.media?.videos ?? 0;
  const items: DemoMedia[] = [];
  for (let i = 0; i < extraImages; i++) {
    items.push({
      id: `${a.slug}-img-${i + 2}`,
      type: "image",
      source: "upload",
      url: `https://picsum.photos/seed/astra-${a.slug}-${i + 2}/1600/1000`,
      caption: { hi: `संबंधित तस्वीर ${i + 2} (डेमो चित्र)`, en: `Related photo ${i + 2} (demo image)` },
      alt: { hi: `संबंधित तस्वीर ${i + 2}`, en: `Related photo ${i + 2}` },
    });
  }
  for (let i = 0; i < videos; i++) {
    const youtube = i % 2 === 0;
    items.push({
      id: `${a.slug}-vid-${i + 1}`,
      type: "video",
      source: youtube ? "youtube" : "upload",
      url: youtube ? DEMO_VIDEO.youtube : DEMO_VIDEO.file,
      thumbnail: youtube ? undefined : `https://picsum.photos/seed/astra-${a.slug}-v${i}/1280/720`,
      caption: { hi: "डेमो के लिए सैंपल वीडियो", en: "Sample video for demo" },
    });
  }
  return items;
}

function toBlocks(blocks: DemoBlock[]): ArticleBlock[] {
  return blocks.map((b) => ({ ...b }));
}

function generatedBody(a: DemoArticle, lang: Locale): ArticleBlock[] {
  const lead = tx(a.excerpt, lang) ?? tx(a.title, lang)!;
  const note =
    lang === "en"
      ? "This is a demo story. The full text of real stories will be written and published from the admin panel."
      : "यह एक डेमो खबर है। असली खबरों का पूरा टेक्स्ट एडमिन पैनल से लिखा और प्रकाशित किया जाएगा।";
  return [
    { type: "paragraph", text: lead },
    { type: "paragraph", text: note },
  ];
}

function readingMinutes(body: ArticleBlock[]): number {
  const words = body
    .map((b) => ("text" in b ? b.text : ""))
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Card image for a media item: the photo itself, or a video's poster. */
function cardImageSrc(m: MediaItem | undefined): string | undefined {
  if (!m) return undefined;
  if (m.type === "image") return m.url;
  if (m.thumbnail) return m.thumbnail;
  const id = m.source === "youtube" ? youTubeId(m.url) : null;
  return id ? youTubeThumbnail(id) : undefined;
}

/* ------------------------------------------------------------------ builders */

function buildArticle(a: DemoArticle, locale: Locale): Article {
  const lang = articleLang(a, locale);
  const detail = articleDetails[a.slug];
  const title = tx(a.title, lang)!;

  // Media: the card photo is media #1 unless a different cover (e.g. a video) is chosen.
  const extra = detail ? (detail.media ?? []) : generatedMedia(a);
  const coverPhoto: DemoMedia[] =
    a.image && !detail?.coverMediaId
      ? [{ id: `${a.slug}-cover`, type: "image", source: "upload", url: a.image, alt: a.title, caption: undefined }]
      : [];
  const media = [...coverPhoto, ...extra].map((m, i) => toMediaItem(m, i, lang));
  if (coverPhoto.length) media[0].alt = lang === "en" ? `${title} (demo image)` : `${title} (डेमो चित्र)`;

  const cover = detail?.coverMediaId ? media.find((m) => m.id === detail.coverMediaId) : coverPhoto.length ? media[0] : undefined;

  const body = detail ? toBlocks((lang === "en" ? detail.body.en : undefined) ?? detail.body.hi) : generatedBody(a, lang);

  const reporter = demoReporters[detail?.reporterId ?? "correspondent"];
  const images = media.filter((m) => m.type === "image").length;
  const videos = media.filter((m) => m.type === "video").length;
  const category = { slug: a.category, name: categoryName(a.category, lang) };
  const coverSrc = cardImageSrc(cover);

  const card: NewsCardData = {
    slug: a.slug,
    lang,
    title,
    excerpt: tx(a.excerpt, lang),
    category,
    image: coverSrc ? { src: coverSrc, alt: cover?.alt ?? title } : undefined,
    publishedAt: a.publishedAt,
    reporter: tx(reporter.name, lang),
    media: { images, videos },
    flags: a.flags,
  };

  return {
    slug: a.slug,
    lang,
    title,
    subtitle: tx(detail?.subtitle, lang),
    excerpt: tx(a.excerpt, lang),
    category,
    cover,
    media,
    body,
    reporter: { id: detail?.reporterId ?? "correspondent", name: tx(reporter.name, lang)!, role: tx(reporter.role, lang)! },
    tags: (detail?.tags ?? []).map((t) => tx(t, lang)!),
    publishedAt: a.publishedAt,
    updatedAt: detail?.updatedAt,
    readingMinutes: readingMinutes(body),
    flags: a.flags,
    card,
  };
}

const byNewest = (a: { publishedAt: string }, b: { publishedAt: string }) => b.publishedAt.localeCompare(a.publishedAt);

/* ------------------------------------------------------------------ queries */

export async function getAllCards(locale: Locale): Promise<NewsCardData[]> {
  return demoArticles.map((a) => buildArticle(a, locale).card).sort(byNewest);
}

export async function getArticle(slug: string, locale: Locale): Promise<Article | null> {
  const a = demoArticles.find((x) => x.slug === slug);
  return a ? buildArticle(a, locale) : null;
}

export function getAllArticleSlugs(): string[] {
  return demoArticles.map((a) => a.slug);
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
  const all = (await getAllCards(locale)).filter((c) => !category || c.category.slug === category);
  const pageCount = Math.max(1, Math.ceil(all.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page)), pageCount);
  return {
    items: all.slice((current - 1) * pageSize, current * pageSize),
    total: all.length,
    page: current,
    pageCount,
  };
}

/** Same-category stories first, then the latest, excluding the current one. */
export async function getRelated(article: Article, locale: Locale, count = 4): Promise<NewsCardData[]> {
  const all = (await getAllCards(locale)).filter((c) => c.slug !== article.slug);
  const same = all.filter((c) => c.category.slug === article.category.slug);
  const others = all.filter((c) => c.category.slug !== article.category.slug);
  return [...same, ...others].slice(0, count);
}

export async function getTrending(locale: Locale): Promise<NewsCardData[]> {
  const all = await getAllCards(locale);
  return trendingSlugs.map((s) => all.find((c) => c.slug === s)).filter((c): c is NewsCardData => Boolean(c));
}
