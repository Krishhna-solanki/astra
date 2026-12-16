/**
 * Language configuration.
 *
 * Hindi is the default language and is served without a URL prefix (/india).
 * English pages live under /en (/en/india). The proxy (src/proxy.ts) maps
 * unprefixed URLs to the internal /hi route segment.
 *
 * Step 1 uses this only for interface labels (navigation, footer, buttons).
 * Stories carry their own language (English falls back to Hindi per story); per-language SEO is Step 9.
 */
export const locales = ["hi", "en"] as const;
export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "hi";

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Intl locale tags used for dates and numbers. */
export const intlLocale: Record<Locale, string> = {
  hi: "hi-IN",
  en: "en-IN",
};

/** Build a public URL for a path in the given language. */
export function localizePath(locale: Locale, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Strip a language prefix from a public pathname: "/en/india" → "/india". */
export function stripLocale(pathname: string): string {
  for (const locale of locales) {
    if (pathname === `/${locale}`) return "/";
    if (pathname.startsWith(`/${locale}/`)) return pathname.slice(locale.length + 1);
  }
  return pathname || "/";
}

/** Detect the language of a public pathname. */
export function localeFromPath(pathname: string): Locale {
  for (const locale of locales) {
    if (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) return locale;
  }
  return defaultLocale;
}
