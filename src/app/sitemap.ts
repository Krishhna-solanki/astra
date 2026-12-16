import type { MetadataRoute } from "next";
import { getCategories } from "@/lib/data/news";
import { getSitemapData } from "@/lib/data/sitemap";
import { localizePath, type Locale } from "@/lib/i18n/config";
import { absoluteUrl } from "@/lib/seo";

/**
 * /sitemap.xml — every public page, in Hindi and (where it exists) English,
 * each with its language alternates. Rebuilt with the news cache (publishing
 * refreshes it), at the latest every 5 minutes.
 */

type Entry = MetadataRoute.Sitemap[number];

function entries(path: string, languages: Locale[], extra: Omit<Entry, "url"> = {}): Entry[] {
  const alternates = { languages: Object.fromEntries(languages.map((l) => [l === "hi" ? "hi-IN" : "en-IN", absoluteUrl(localizePath(l, path))])) };
  return languages.map((l) => ({ url: absoluteUrl(localizePath(l, path)), alternates, ...extra }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [data, categories] = await Promise.all([getSitemapData(), getCategories()]);
  const both: Locale[] = ["hi", "en"];
  const newest = data.articles[0]?.updatedAt;

  return [
    ...entries("/", both, { changeFrequency: "hourly", priority: 1, lastModified: newest }),
    ...entries("/latest", both, { changeFrequency: "hourly", priority: 0.9, lastModified: newest }),
    ...categories.filter((c) => c.visible).flatMap((c) => entries(`/${c.slug}`, both, { changeFrequency: "hourly", priority: 0.8 })),
    ...entries("/videos", both, { changeFrequency: "daily", priority: 0.7, lastModified: data.videos[0]?.updatedAt }),
    ...entries("/shorts", both, { changeFrequency: "daily", priority: 0.6 }),
    ...entries("/epaper", both, { changeFrequency: "daily", priority: 0.6, lastModified: data.epapers[0]?.updatedAt }),
    ...entries("/about", both, { changeFrequency: "yearly", priority: 0.3 }),
    ...entries("/contact", both, { changeFrequency: "yearly", priority: 0.3 }),
    ...data.articles.flatMap((a) => entries(`/news/${a.slug}`, a.titleEn ? both : ["hi"], { lastModified: a.updatedAt, priority: 0.7 })),
    ...data.videos.flatMap((v) => entries(`/videos/${v.slug}`, v.en ? both : ["hi"], { lastModified: v.updatedAt, priority: 0.5 })),
    ...data.epapers.flatMap((e) => entries(`/epaper/${e.date}`, both, { lastModified: e.updatedAt, priority: 0.4 })),
  ];
}
