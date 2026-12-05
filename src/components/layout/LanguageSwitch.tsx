"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizePath, stripLocale, type Locale } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

const options: { locale: Locale; label: string; name: string }[] = [
  { locale: "hi", label: "हिं", name: "हिंदी" },
  { locale: "en", label: "EN", name: "English" },
];

/**
 * Hindi / English toggle. Keeps the reader on the same page and switches
 * the URL between /page (Hindi) and /en/page (English).
 */
export function LanguageSwitch({
  locale,
  label,
  inverse = true,
  className,
}: {
  locale: Locale;
  label: string;
  inverse?: boolean;
  className?: string;
}) {
  const basePath = stripLocale(usePathname());

  return (
    <nav aria-label={label} className={cn("inline-flex rounded-full p-0.5 text-xs font-bold", inverse ? "bg-white/10" : "bg-silver-100", className)}>
      {options.map((opt) => {
        const active = opt.locale === locale;
        return (
          <Link
            key={opt.locale}
            href={localizePath(opt.locale, basePath)}
            hrefLang={opt.locale}
            lang={opt.locale}
            aria-current={active ? "true" : undefined}
            title={opt.name}
            className={cn(
              "rounded-full px-3 py-1 transition-colors",
              active
                ? "bg-flame-600 text-white"
                : inverse
                  ? "text-white/75 hover:text-white"
                  : "text-silver-700 hover:text-navy-900",
            )}
          >
            {opt.label}
          </Link>
        );
      })}
    </nav>
  );
}
