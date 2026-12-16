import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/lib/i18n/config";
import { DEMO_VIDEO } from "@/lib/mock/article-details";
import { shorts as demoShorts, videos as demoVideos } from "@/lib/mock/home-data";
import { videoPoster } from "@/lib/media/cloudinary";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { youTubeId, youTubeThumbnail } from "@/lib/video";
import type { ShortCardData, VideoCardData } from "@/types/media";
import { LIFE, NEWS_TAG, rpc } from "./db-source";
import { getCategories } from "./news";

/**
 * Videos and Astra Shorts for the website (Step 8).
 *
 * Database: published items from news_videos / news_video (cached, refreshed
 * by the admin panel like stories). Demo: the sample videos and Shorts in
 * src/lib/mock, playing two sample clips.
 */

export type VideoFormat = "video" | "short";

/** One video or Short, in the reader's language (English when written, else Hindi). */
export interface VideoEntry {
  slug: string;
  format: VideoFormat;
  lang: Locale;
  title: string;
  description?: string;
  category: { slug: string; name: string };
  source: "upload" | "youtube";
  url: string;
  /** Always set when one can be found (own poster, Cloudinary frame or YouTube thumbnail). */
  poster?: string;
  durationSec?: number;
  publishedAt: string;
  author?: string;
}

export interface VideoPage {
  items: VideoEntry[];
  total: number;
  page: number;
  pageCount: number;
}

type Tx = { title: string; description: string };
interface RawVideo {
  slug: string;
  format: VideoFormat;
  category: string;
  source: "upload" | "youtube";
  url: string;
  poster: string | null;
  durationSec: number | null;
  publishedAt: string;
  hi: Tx;
  en: Tx | null;
  author: string | null;
}

/* ------------------------------------------------------------------ database */

async function fetchVideos(format: VideoFormat, category: string | null, limit: number, offset: number) {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife(LIFE);
  return rpc<{ total: number; items: RawVideo[] }>("news_videos", { p_format: format, p_category: category, p_limit: limit, p_offset: offset });
}

async function fetchVideo(slug: string) {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife(LIFE);
  return rpc<RawVideo | null>("news_video", { p_slug: slug });
}

/* ------------------------------------------------------------------ demo */

const DEMO_TIME = Date.parse("2026-12-05T05:30:00Z");
function parseClock(text: string) {
  return text.split(":").reduce((acc, p) => acc * 60 + Number(p), 0);
}
const demoRaw: RawVideo[] = [
  ...demoVideos.map(
    (v, i): RawVideo => ({
      slug: v.slug,
      format: "video",
      category: v.category,
      source: i % 2 === 0 ? "youtube" : "upload",
      url: i % 2 === 0 ? DEMO_VIDEO.youtube : DEMO_VIDEO.file,
      poster: v.thumbnail ?? null,
      durationSec: parseClock(v.duration),
      publishedAt: v.publishedAt,
      hi: { title: v.title.hi, description: "डेमो के लिए सैंपल वीडियो — असली वीडियो एडमिन पैनल से जोड़े जाएँगे।" },
      en: v.title.en ? { title: v.title.en, description: "Sample video for the demo — real videos are added from the admin panel." } : null,
      author: null,
    }),
  ),
  ...demoShorts.map(
    (s, i): RawVideo => ({
      slug: s.id,
      format: "short",
      category: s.category,
      source: "upload",
      url: DEMO_VIDEO.file,
      poster: s.poster ?? null,
      durationSec: parseClock(s.duration),
      publishedAt: new Date(DEMO_TIME - i * 3_600_000).toISOString(),
      hi: { title: s.title.hi, description: "" },
      en: s.title.en ? { title: s.title.en, description: "" } : null,
      author: null,
    }),
  ),
];

/* ------------------------------------------------------------------ mapping */

function posterOf(r: RawVideo) {
  if (r.poster) return r.poster;
  if (r.source === "upload") return videoPoster(r.url) ?? undefined;
  const id = youTubeId(r.url);
  return id ? youTubeThumbnail(id) : undefined;
}

async function toEntries(rows: RawVideo[], locale: Locale): Promise<VideoEntry[]> {
  const cats = await getCategories();
  return rows.map((r) => {
    const lang: Locale = locale === "en" && r.en ? "en" : "hi";
    const tx = (lang === "en" ? r.en : r.hi)!;
    const c = cats.find((x) => x.slug === r.category);
    return {
      slug: r.slug,
      format: r.format,
      lang,
      title: tx.title,
      description: tx.description || undefined,
      category: { slug: r.category, name: c ? c[lang] : r.category },
      source: r.source,
      url: r.url,
      poster: posterOf(r),
      durationSec: r.durationSec ?? undefined,
      publishedAt: r.publishedAt,
      author: r.author ?? undefined,
    };
  });
}

async function page(format: VideoFormat, category: string | null, limit: number, offset: number) {
  if (isSupabaseConfigured) return fetchVideos(format, category, limit, offset);
  const all = demoRaw.filter((r) => r.format === format && (!category || r.category === category));
  return { total: all.length, items: all.slice(offset, offset + limit) };
}

/* ------------------------------------------------------------------ public API */

/** "4:05", "1:02:05" */
export function clock(sec?: number) {
  if (!sec) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

export async function listVideos({ locale, format = "video", page: wanted = 1, pageSize = 12 }: { locale: Locale; format?: VideoFormat; page?: number; pageSize?: number }): Promise<VideoPage> {
  const p = Math.max(1, Math.floor(wanted));
  let res = await page(format, null, pageSize, (p - 1) * pageSize);
  const pageCount = Math.max(1, Math.ceil(res.total / pageSize));
  if (p > pageCount) res = await page(format, null, pageSize, (pageCount - 1) * pageSize);
  return { items: await toEntries(res.items, locale), total: res.total, page: Math.min(p, pageCount), pageCount };
}

/** A landscape video for /videos/<slug> (Shorts live in the Shorts feed). */
export async function getVideo(slug: string, locale: Locale): Promise<VideoEntry | null> {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 100) return null;
  const raw = isSupabaseConfigured ? await fetchVideo(slug) : (demoRaw.find((r) => r.slug === slug) ?? null);
  if (!raw || raw.format !== "video") return null;
  return (await toEntries([raw], locale))[0];
}

/** Newest Shorts for the feed. */
export async function getShorts(locale: Locale, limit = 30): Promise<VideoEntry[]> {
  return toEntries((await page("short", null, limit, 0)).items, locale);
}

/** Video slugs to pre-render at build (never empty: the build needs one sample). */
export async function getVideoSlugs(): Promise<string[]> {
  const slugs = (await page("video", null, 20, 0)).items.map((r) => r.slug);
  return slugs.length ? slugs : ["astra"];
}

export function toVideoCard(v: VideoEntry): VideoCardData {
  return { slug: v.slug, lang: v.lang, title: v.title, category: v.category, thumbnail: v.poster, duration: clock(v.durationSec), publishedAt: v.publishedAt };
}

export function toShortCard(v: VideoEntry): ShortCardData {
  return { id: v.slug, lang: v.lang, title: v.title, category: v.category, poster: v.poster, duration: clock(v.durationSec) };
}
