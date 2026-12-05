import { notFound } from "next/navigation";

/**
 * Any URL without a page yet renders the branded 404 (inside the site layout,
 * so the header and footer stay available). Real pages always take priority
 * over this catch-all.
 */
export default function CatchAll() {
  notFound();
}
