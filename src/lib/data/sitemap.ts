import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { listEditions } from "./epaper";
import { LIFE, NEWS_TAG, rpc } from "./db-source";
import { mockSource } from "./mock-source";
import { listVideos } from "./videos";

/** Published pages for sitemap.xml and the Google News sitemap (newest first). */
export interface SitemapData {
  articles: { slug: string; publishedAt: string; updatedAt: string; titleHi: string; titleEn: string | null }[];
  videos: { slug: string; updatedAt: string; en: boolean }[];
  epapers: { date: string; updatedAt?: string }[];
}

async function fetchSitemap() {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife(LIFE);
  return rpc<SitemapData>("news_sitemap", { p_limit: 5000 });
}

async function demoSitemap(): Promise<SitemapData> {
  const [hi, en, videosHi, videosEn, editions] = await Promise.all([
    mockSource.cards({ limit: 1000, offset: 0 }, "hi"),
    mockSource.cards({ limit: 1000, offset: 0 }, "en"),
    listVideos({ locale: "hi", pageSize: 100 }),
    listVideos({ locale: "en", pageSize: 100 }),
    listEditions(100),
  ]);
  const enTitle = new Map(en.items.filter((c) => c.lang === "en").map((c) => [c.slug, c.title]));
  const enVideo = new Set(videosEn.items.filter((v) => v.lang === "en").map((v) => v.slug));
  return {
    articles: hi.items.map((c) => ({ slug: c.slug, publishedAt: c.publishedAt, updatedAt: c.publishedAt, titleHi: c.title, titleEn: enTitle.get(c.slug) ?? null })),
    videos: videosHi.items.map((v) => ({ slug: v.slug, updatedAt: v.publishedAt, en: enVideo.has(v.slug) })),
    epapers: editions.items.map((e) => ({ date: e.date, updatedAt: e.updatedAt })),
  };
}

export function getSitemapData(): Promise<SitemapData> {
  return isSupabaseConfigured ? fetchSitemap() : demoSitemap();
}
