import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, locales, stripLocale } from "@/lib/i18n/config";
import { pageExists, type PageKind } from "@/lib/page-check";
import { isCategorySlug, isKnownSection } from "@/lib/routes";

/** Sections with one level of address below them: /news/<slug>, /videos/<slug>, /epaper/<date>, /verify/<code>. */
const DETAIL: Record<string, PageKind | "verify"> = { news: "news", videos: "video", epaper: "epaper", verify: "verify" };
/** Sections that are a single page (no address below them). */
const SINGLE = new Set(["latest", "videos", "shorts", "epaper", "about", "contact", "design-system"]);

/** Is this path (without language prefix) a page that exists? Checked before any page streams. */
async function knownPage(path: string): Promise<boolean> {
  const parts = path.split("/").filter(Boolean);
  if (parts.length === 0) return true;
  const [section, key, ...rest] = parts;
  if (rest.length > 0) return false;
  if (key === undefined) return SINGLE.has(section) || isCategorySlug(section);
  const kind = DETAIL[section];
  if (!kind) return false;
  if (kind === "verify") return /^[A-Za-z0-9-]{1,64}$/.test(key);
  try {
    return await pageExists(kind, decodeURIComponent(key));
  } catch {
    return false; // malformed %-escapes
  }
}

/**
 * Language routing.
 *  - /en/...  → served as-is (English)
 *  - /hi/...  → redirected to the clean URL without prefix (Hindi is default)
 *  - /...     → internally rewritten to /hi/... (URL stays clean)
 *
 * Unknown addresses — /xyz, /news/<missing story>, /videos/<missing>,
 * /epaper/<date without edition>, deeper paths — are rewritten to the
 * not-found page here, so they get a real 404 status instead of a streamed
 * "soft 404" (with Cache Components a page answers 200 before it can call
 * notFound()).
 */
export async function proxy(request: NextRequest) {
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
  const path = stripLocale(pathname);
  const firstSegment = path.split("/")[1] ?? "";

  if (!isKnownSection(firstSegment) || !(await knownPage(path))) {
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
