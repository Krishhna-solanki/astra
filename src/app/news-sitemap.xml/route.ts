import { connection } from "next/server";
import { getSitemapData } from "@/lib/data/sitemap";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { absoluteUrl } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

/**
 * /news-sitemap.xml — Google News sitemap: stories published in the last
 * 2 days (at most 1000), with title, language and publication time.
 */

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const TWO_DAYS = 2 * 24 * 3_600_000;

export async function GET() {
  await connection(); // "the last 2 days" is relative to now
  const { articles } = await getSitemapData();
  const since = Date.now() - TWO_DAYS;
  const items = articles.filter((a) => Date.parse(a.publishedAt) >= since).slice(0, 1000);

  const urls = items.flatMap((a) => {
    const versions: { lang: Locale; title: string; name: string }[] = [{ lang: "hi", title: a.titleHi, name: siteConfig.nameHi }];
    if (a.titleEn) versions.push({ lang: "en", title: a.titleEn, name: siteConfig.name });
    return versions.map(
      (v) => `  <url>
    <loc>${xml(absoluteUrl(localizePath(v.lang, `/news/${a.slug}`)))}</loc>
    <news:news>
      <news:publication><news:name>${xml(v.name)}</news:name><news:language>${v.lang}</news:language></news:publication>
      <news:publication_date>${xml(a.publishedAt)}</news:publication_date>
      <news:title>${xml(v.title)}</news:title>
    </news:news>
  </url>`,
    );
  });

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls.join("\n")}
</urlset>
`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=300" } });
}
