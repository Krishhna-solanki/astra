/**
 * Public route map — safe to import anywhere (including src/proxy.ts).
 *
 * The proxy uses it to answer unknown top-level URLs with a real 404 status
 * before any page starts streaming. Add a section here when its page is built.
 */

export const CATEGORY_SLUGS = [
  "madhya-pradesh",
  "india",
  "local",
  "politics",
  "business",
  "sports",
  "entertainment",
  "technology",
  "education",
  "health",
  "international",
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

/** Top-level sections that have pages (besides categories). */
const SECTIONS = ["latest", "news", "videos", "shorts", "epaper", "about", "contact", "verify", "design-system"] as const;

export function isCategorySlug(value: string): value is CategorySlug {
  return (CATEGORY_SLUGS as readonly string[]).includes(value);
}

/** Does the first path segment ("/politics/…" → "politics") belong to a real page? */
export function isKnownSection(firstSegment: string): boolean {
  return firstSegment === "" || isCategorySlug(firstSegment) || (SECTIONS as readonly string[]).includes(firstSegment);
}
