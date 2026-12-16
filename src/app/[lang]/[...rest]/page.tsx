import { notFound } from "next/navigation";

/**
 * Any URL without a page renders the branded 404 (inside the site layout, so
 * the header and footer stay available). Real pages always take priority over
 * this catch-all. src/proxy.ts rewrites unknown addresses to /<lang>/__not-found
 * with status 404.
 */

/**
 * Pre-render that address at build time. Rendered on demand instead, its very
 * first visit per language would be answered with 200 (the page streams before
 * notFound() runs); built ahead, it is always a 404.
 */
export function generateStaticParams() {
  return [{ rest: ["__not-found"] }];
}

export default function CatchAll() {
  notFound();
}
