import type { Metadata } from "next";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { siteConfig } from "@/lib/site";

/**
 * Search-engine settings (Step 9).
 *
 * NEXT_PUBLIC_SITE_URL — the site's public address, e.g. https://astranews.in.
 *   Used for canonical links, hreflang, sitemaps and share previews. Until the
 *   domain is bought it is the Cloudflare address (or localhost when testing).
 *
 * SEARCH_INDEXING=on — let search engines index the site. Leave it unset on
 *   test addresses (workers.dev, localhost): every page then says "noindex" and
 *   robots.txt blocks crawling, so a temporary address never ends up in Google
 *   next to the real domain. Turn it on only on the real domain.
 */

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();

export const siteUrl = (rawUrl && /^https?:\/\//.test(rawUrl) ? rawUrl : "http://localhost:3000").replace(/\/+$/, "");

export const indexingEnabled = process.env.SEARCH_INDEXING === "on";

export function absoluteUrl(path: string) {
  return new URL(path, siteUrl + "/").toString();
}

const OG_LOCALE: Record<Locale, string> = { hi: "hi_IN", en: "en_IN" };

/** Default share image: the cinematic logo artwork (square). */
export const DEFAULT_IMAGE = { url: siteConfig.cinematicLogo.src, width: siteConfig.cinematicLogo.width, height: siteConfig.cinematicLogo.height };

export interface PageSeo {
  /** Language of the page being rendered (its URL prefix). */
  locale: Locale;
  /** Path without the language prefix, e.g. "/news/bhopal-metro". */
  path: string;
  title: string;
  description?: string;
  /**
   * Languages this content really exists in. A story with no English text is
   * shown in Hindi on /en/… too; that copy points search engines to the Hindi
   * page (canonical) instead of competing with it. Default: both.
   */
  languages?: Locale[];
  image?: { url: string; width?: number; height?: number; alt?: string };
  type?: "website" | "article" | "video.other";
  publishedTime?: string;
  modifiedTime?: string;
  section?: string;
  tags?: string[];
  authors?: string[];
}

/** Canonical link, hreflang alternates, Open Graph and Twitter card for one page. */
export function pageMetadata(p: PageSeo): Metadata {
  const languages = p.languages ?? ["hi", "en"];
  const contentLang: Locale = languages.includes(p.locale) ? p.locale : languages[0];
  const canonical = localizePath(contentLang, p.path);
  const alternates: Record<string, string> = {};
  for (const l of languages) alternates[l === "hi" ? "hi-IN" : "en-IN"] = localizePath(l, p.path);
  alternates["x-default"] = localizePath(languages.includes("hi") ? "hi" : languages[0], p.path);
  const image = p.image ?? DEFAULT_IMAGE;
  const isArticle = p.type === "article";

  return {
    title: p.title,
    description: p.description,
    alternates: { canonical, languages: alternates },
    openGraph: {
      type: isArticle ? "article" : p.type === "video.other" ? "video.other" : "website",
      url: canonical,
      title: p.title,
      description: p.description,
      siteName: contentLang === "en" ? siteConfig.name : siteConfig.nameHi,
      locale: OG_LOCALE[contentLang],
      alternateLocale: languages.filter((l) => l !== contentLang).map((l) => OG_LOCALE[l]),
      images: [image],
      ...(isArticle && {
        publishedTime: p.publishedTime,
        modifiedTime: p.modifiedTime,
        section: p.section,
        tags: p.tags,
        authors: p.authors,
      }),
    },
    twitter: {
      card: p.image ? "summary_large_image" : "summary",
      title: p.title,
      description: p.description,
      images: [image.url],
    },
  };
}

/** "PT4M35S" (schema.org duration) */
export function isoDuration(sec?: number) {
  if (!sec) return undefined;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `PT${h ? `${h}H` : ""}${m ? `${m}M` : ""}${s || (!h && !m) ? `${s}S` : ""}`;
}

/** The publisher block shared by NewsArticle / VideoObject structured data. */
export function publisherJsonLd() {
  return {
    "@type": "NewsMediaOrganization",
    name: siteConfig.name,
    alternateName: siteConfig.nameHi,
    url: absoluteUrl("/"),
    logo: { "@type": "ImageObject", url: absoluteUrl(siteConfig.logo.src), width: siteConfig.logo.width, height: siteConfig.logo.height },
  };
}
