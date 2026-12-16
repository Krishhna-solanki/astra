import type { Dictionary } from "@/lib/i18n/dictionaries";

type NavKey = keyof Dictionary["nav"];

export interface NavItem {
  key: NavKey;
  href: string;
  /** Name set in the admin panel (categories); falls back to the dictionary. */
  label?: string;
}

export const navLabel = (item: NavItem, t: Dictionary) => item.label ?? t.nav[item.key];

/**
 * Site structure. Paths are language-neutral; wrap them with
 * localizePath() before rendering links.
 */
export const primaryNav: NavItem[] = [
  { key: "home", href: "/" },
  { key: "latest", href: "/latest" },
  { key: "madhyaPradesh", href: "/madhya-pradesh" },
  { key: "india", href: "/india" },
  { key: "local", href: "/local" },
  { key: "politics", href: "/politics" },
  { key: "business", href: "/business" },
  { key: "sports", href: "/sports" },
  { key: "entertainment", href: "/entertainment" },
  { key: "technology", href: "/technology" },
  { key: "education", href: "/education" },
  { key: "health", href: "/health" },
  { key: "international", href: "/international" },
];

export const mediaNav: NavItem[] = [
  { key: "shorts", href: "/shorts" },
  { key: "videos", href: "/videos" },
  { key: "photos", href: "/photos" },
  { key: "epaper", href: "/epaper" },
];

export const companyNav: NavItem[] = [
  { key: "about", href: "/about" },
  { key: "contact", href: "/contact" },
];

/**
 * The category menu as set in the admin panel: Home and Latest, then the
 * visible categories in their admin order with their admin names.
 */
export function categoryNav(categories: { slug: string; name: string }[]): NavItem[] {
  const bySlug = new Map(primaryNav.map((i) => [i.href.slice(1), i]));
  return [
    ...primaryNav.slice(0, 2),
    ...categories.flatMap((c) => {
      const item = bySlug.get(c.slug);
      return item ? [{ ...item, label: c.name }] : [];
    }),
  ];
}
