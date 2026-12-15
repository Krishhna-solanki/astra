import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales, stripLocale } from "@/lib/i18n/config";
import { isKnownSection } from "@/lib/routes";

/**
 * Language routing.
 *  - /en/...  → served as-is (English)
 *  - /hi/...  → redirected to the clean URL without prefix (Hindi is default)
 *  - /...     → internally rewritten to /hi/... (URL stays clean)
 *
 * Unknown sections (e.g. /xyz) are rewritten to the not-found page here, so
 * they get a real 404 status instead of a streamed "soft 404".
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // The admin panel has its own root layout and no language prefix.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return NextResponse.next();

  const prefixed = locales.find(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

  if (prefixed === defaultLocale) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  const locale = prefixed ?? defaultLocale;
  const firstSegment = stripLocale(pathname).split("/")[1] ?? "";

  if (!isKnownSection(firstSegment)) {
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}/__not-found`; // handled by [...rest] → notFound()
    url.search = "";
    return NextResponse.rewrite(url, { status: 404 });
  }

  if (prefixed) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // Skip Next.js internals, API routes and any file with an extension (images, icons…).
  matcher: ["/((?!_next|api|.*\\..*).*)"],
};
