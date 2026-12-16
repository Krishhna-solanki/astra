import { intlLocale, type Locale } from "@/lib/i18n/config";

const TIME_ZONE = "Asia/Kolkata";

/** "4 दिसंबर 2026, 10:30 am" — deterministic (no "x hours ago"), safe for static rendering. */
export function formatDateTime(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(iso));
}

/** "4 दिसं॰ 2026" — date only. */
export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], { day: "numeric", month: "short", year: "numeric", timeZone: TIME_ZONE }).format(new Date(iso));
}

/** Edition date "2026-12-04" → "गुरुवार, 4 दिसंबर 2026" (the date as printed, in India). */
export function formatEditionDate(date: string, locale: Locale): string {
  return formatLongDate(new Date(`${date}T12:00:00+05:30`), locale);
}

/** "गुरुवार, 4 दिसंबर 2026" — used in the header date line. */
export function formatLongDate(date: Date, locale: Locale): string {
  return new Intl.DateTimeFormat(intlLocale[locale], {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(date);
}
