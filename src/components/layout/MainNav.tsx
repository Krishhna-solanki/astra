"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizePath, stripLocale, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { mediaNav, navLabel, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export function isActivePath(current: string, href: string) {
  if (href === "/") return current === "/";
  return current === href || current.startsWith(`${href}/`);
}

/**
 * Sticky category bar. On small screens it scrolls horizontally (the common
 * pattern on Indian news sites) so every section stays one tap away.
 */
export function MainNav({ locale, t, items }: { locale: Locale; t: Dictionary; items: NavItem[] }) {
  const current = stripLocale(usePathname());

  const renderItem = (item: NavItem, highlight = false) => {
    const active = isActivePath(current, item.href);
    return (
      <li key={item.key} className="shrink-0">
        <Link
          href={localizePath(locale, item.href)}
          aria-current={active ? "page" : undefined}
          className={cn(
            "relative flex h-12 items-center px-3 text-[0.95rem] font-semibold whitespace-nowrap transition-colors",
            "after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:rounded-t-full after:transition-transform",
            active
              ? "text-flame-600 after:scale-x-100 after:bg-flame-600"
              : "text-navy-900 after:scale-x-0 after:bg-flame-600 hover:text-flame-600 hover:after:scale-x-100",
            highlight && !active && "text-flame-700",
          )}
        >
          {navLabel(item, t)}
        </Link>
      </li>
    );
  };

  return (
    <nav aria-label={t.ui.mainNav} className="relative">
      <ul className="no-scrollbar -mx-3 flex items-center overflow-x-auto">
        {items.map((item) => renderItem(item))}
        <li aria-hidden="true" className="mx-2 h-5 w-px shrink-0 bg-silver-300" />
        {mediaNav.slice(0, 2).map((item) => renderItem(item, true))}
      </ul>
      {/* fade hint that the list scrolls */}
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-white to-transparent xl:hidden"
        aria-hidden="true"
      />
    </nav>
  );
}
