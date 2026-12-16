import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { pdfPage } from "@/lib/media/cloudinary";
import { DEMO_EPAPER } from "@/lib/mock/epaper";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LIFE, NEWS_TAG, rpc } from "./db-source";

/**
 * E-paper editions for the website (Step 9). Database: published editions
 * (cached, refreshed from the admin panel like stories). Demo: a sample PDF.
 */

export interface Edition {
  /** YYYY-MM-DD */
  date: string;
  pdfUrl: string;
  pages: number;
  titleHi: string;
  titleEn: string;
  updatedAt?: string;
}

interface EditionPage {
  items: Edition[];
  total: number;
}

async function fetchEditions(limit: number, offset: number) {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife(LIFE);
  return rpc<EditionPage>("news_epapers", { p_limit: limit, p_offset: offset });
}

async function fetchEdition(date: string) {
  "use cache";
  cacheTag(NEWS_TAG);
  cacheLife(LIFE);
  return rpc<Edition | null>("news_epaper", { p_date: date });
}

const demoEditions: Edition[] = DEMO_EPAPER.editions.map((e) => ({
  date: e.date,
  pdfUrl: DEMO_EPAPER.pdfUrl,
  pages: DEMO_EPAPER.pages,
  titleHi: e.hi,
  titleEn: e.en,
}));

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Newest editions first. */
export async function listEditions(limit = 60, offset = 0): Promise<EditionPage> {
  if (isSupabaseConfigured) return fetchEditions(limit, offset);
  return { items: demoEditions.slice(offset, offset + limit), total: demoEditions.length };
}

export async function getEdition(date: string): Promise<Edition | null> {
  if (!DATE_RE.test(date)) return null;
  if (isSupabaseConfigured) return fetchEdition(date);
  return demoEditions.find((e) => e.date === date) ?? null;
}

/** Edition dates to pre-render at build (never empty: the build needs one sample). */
export async function getEditionDates(): Promise<string[]> {
  const dates = (await listEditions(10)).items.map((e) => e.date);
  return dates.length ? dates : ["2000-01-01"];
}

/** Picture of one page when the PDF is on Cloudinary (null for other files, e.g. the demo PDF). */
export function editionPage(e: Edition, page: number, width?: number) {
  return pdfPage(e.pdfUrl, page, width);
}
