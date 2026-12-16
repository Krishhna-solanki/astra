/**
 * Used by src/proxy.ts: does a story / video / e-paper address exist?
 *
 * With Cache Components a page starts streaming (status 200) before it can
 * call notFound(), so a missing story would be a "soft 404". Checking here,
 * before rendering, lets the proxy answer with a real 404 status.
 *
 * Database: one tiny yes/no query (public_page_exists), remembered for a few
 * minutes per address. If the database cannot be reached the page is allowed
 * through (it still shows "not found" itself), so an outage never hides news.
 * Demo: the sample content.
 */
import { DEMO_EPAPER } from "@/lib/mock/epaper";
import { articles as demoArticles, videos as demoVideos } from "@/lib/mock/home-data";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/config";

export type PageKind = "news" | "video" | "epaper";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Shape check first: no database call for addresses that can never exist. */
export function validKey(kind: PageKind, key: string) {
  if (kind === "epaper") return DATE_RE.test(key);
  return key.length <= 100 && SLUG_RE.test(key);
}

const FOUND_MS = 5 * 60_000; // a published page rarely disappears; archiving it shows "not found" within 5 min
const MISSING_MS = 15_000; // a page published a moment ago must not stay hidden for long
const MAX_ENTRIES = 5000;
const memo = new Map<string, { ok: boolean; until: number }>();

async function askDatabase(kind: PageKind, key: string): Promise<boolean> {
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/rpc/public_page_exists`, {
      method: "POST",
      // apikey alone = anonymous visitor (works with publishable and legacy anon keys)
      headers: { "Content-Type": "application/json", apikey: supabaseKey! },
      body: JSON.stringify({ p_kind: kind, p_key: key }),
      signal: AbortSignal.timeout(2000),
      cache: "no-store",
    });
    if (!res.ok) return true;
    return (await res.json()) !== false;
  } catch {
    return true; // fail open: the page itself still handles "not found"
  }
}

function askDemo(kind: PageKind, key: string) {
  if (kind === "news") return demoArticles.some((a) => a.slug === key);
  if (kind === "video") return demoVideos.some((v) => v.slug === key);
  return DEMO_EPAPER.editions.some((e) => e.date === key);
}

export async function pageExists(kind: PageKind, key: string): Promise<boolean> {
  if (!validKey(kind, key)) return false;
  if (!isSupabaseConfigured) return askDemo(kind, key);

  const id = `${kind}:${key}`;
  const now = Date.now();
  const hit = memo.get(id);
  if (hit && hit.until > now) return hit.ok;
  const ok = await askDatabase(kind, key);
  if (memo.size >= MAX_ENTRIES) memo.delete(memo.keys().next().value!);
  memo.set(id, { ok, until: now + (ok ? FOUND_MS : MISSING_MS) });
  return ok;
}
