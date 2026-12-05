import type { Dictionary } from "@/lib/i18n/dictionaries";

type NavKey = keyof Dictionary["nav"];

export interface NavItem {
  key: NavKey;
  href: string;
}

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
