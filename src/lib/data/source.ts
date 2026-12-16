import type { Locale } from "@/lib/i18n/config";
import type { CategorySlug } from "@/lib/routes";
import type { Article } from "@/types/article";
import type { NewsCardData } from "@/types/news";

/** A news category as set in the admin panel (names, menu order, shown/hidden). */
export interface SiteCategory {
  slug: CategorySlug;
  hi: string;
  en: string;
  /** Hidden categories keep their page but leave the menu and homepage blocks. */
  visible: boolean;
}

export interface CardPage {
  items: NewsCardData[];
  total: number;
}

/** Where public pages get news from: demo content, or the Supabase database. */
export interface NewsSource {
  mode: "demo" | "database";
  categories(): Promise<SiteCategory[]>;
  cards(q: { category?: CategorySlug; limit: number; offset: number }, locale: Locale): Promise<CardPage>;
  article(slug: string, locale: Locale): Promise<Article | null>;
  /** Slugs to pre-render at build time (newest first). */
  slugs(): Promise<string[]>;
  /** Enough recent cards to fill the homepage (latest overall + latest per category), newest first. */
  homeCards(locale: Locale): Promise<NewsCardData[]>;
  trending(locale: Locale): Promise<NewsCardData[]>;
}
