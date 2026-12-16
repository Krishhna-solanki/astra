import { createClient } from "@supabase/supabase-js";
import { revalidateTag } from "next/cache";
import { CATEGORIES_TAG, NEWS_TAG } from "@/lib/data/db-source";
import { isSupabaseConfigured, supabaseKey, supabaseUrl } from "@/lib/supabase/config";

/**
 * POST /api/revalidate  { scope: "news" | "categories" }   (Authorization: Bearer <access token>)
 *
 * The admin panel calls this right after it publishes, archives or edits a
 * live story ("news"), or changes the category menu ("categories"), so the
 * website shows the change within seconds instead of after the cache's
 * 5-minute fallback. Only active staff who may make that change can trigger it.
 */

const SCOPES = {
  news: { tag: NEWS_TAG, permission: "articles.publish" },
  categories: { tag: CATEGORIES_TAG, permission: "categories.manage" },
} as const;

const reply = (body: Record<string, unknown>, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  let scope: unknown;
  try {
    scope = ((await request.json()) as { scope?: unknown }).scope;
  } catch {
    return reply({ ok: false, error: "invalid_input" }, 400);
  }
  if (scope !== "news" && scope !== "categories") return reply({ ok: false, error: "invalid_input" }, 400);
  if (!isSupabaseConfigured) return reply({ ok: false, error: "demo" });

  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return reply({ ok: false, error: "not_signed_in" }, 401);
  const sb = createClient(supabaseUrl!, supabaseKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: user, error } = await sb.auth.getUser(token);
  if (error || !user.user) return reply({ ok: false, error: "not_signed_in" }, 401);
  // Checked by the database as that user (active account + role permission).
  const { data: allowed } = await sb.rpc("has_permission", { perm: SCOPES[scope].permission });
  if (allowed !== true) return reply({ ok: false, error: "forbidden" }, 403);

  // Expire now: the next visitor gets fresh content (not a stale copy).
  // Cached data expires now. Pages are rebuilt on their next visit (a page pre-rendered at
  // build time may be served once more while it rebuilds). Avoid revalidatePath on the
  // "/[lang]" layout: it also re-renders the dynamic-route shells, which then fail.
  revalidateTag(SCOPES[scope].tag, { expire: 0 });
  return reply({ ok: true });
}
