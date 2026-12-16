import { createClient } from "@supabase/supabase-js";
import { ALLOWED_FORMATS, signParams, type SignedUpload, type UploadErrorCode, type UploadKind } from "@/lib/media/cloudinary";

/**
 * POST /api/media/sign
 *   { action: "status" }                 → { enabled: true } | { enabled: false, error }
 *   { action: "sign", kind: "image" }    → SignedUpload  (the browser then uploads straight to Cloudinary)
 *   kind "pdf" (e-paper) is signed only for staff who manage media.
 *
 * The API secret never leaves the server. With the database connected only
 * active (approved, not suspended) accounts get a signature. Without the
 * database (demo mode) uploads work only when MEDIA_DEMO_UPLOADS=true — for
 * local testing, never on the live site.
 */

const fail = (error: UploadErrorCode, status: number) => Response.json({ enabled: false, error }, { status });

function config() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  return cloudName && apiKey && apiSecret ? { cloudName, apiKey, apiSecret } : null;
}

/** Who is asking: a user id, "demo", or an error code. */
async function caller(request: Request, kind?: string): Promise<{ id: string } | { error: UploadErrorCode; status: number }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return process.env.MEDIA_DEMO_UPLOADS === "true" ? { id: "demo" } : { error: "demo_disabled", status: 403 };
  }
  const token = request.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return { error: "not_signed_in", status: 401 };
  const sb = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await sb.auth.getUser(token);
  if (error || !data.user) return { error: "not_signed_in", status: 401 };
  // Read through RLS as that user: their own profile row.
  const { data: profile } = await sb.from("profiles").select("status").eq("id", data.user.id).maybeSingle();
  if (profile?.status !== "active") return { error: "account_inactive", status: 403 };
  if (kind === "pdf") {
    const { data: allowed } = await sb.rpc("has_permission", { perm: "media.manage" });
    if (allowed !== true) return { error: "forbidden", status: 403 };
  }
  return { id: data.user.id };
}

export async function POST(request: Request) {
  let body: { action?: string; kind?: string };
  try {
    body = await request.json();
  } catch {
    return fail("invalid_input", 400);
  }

  // "Can I upload?" is a normal question: always 200, with the reason when not.
  const status = body.action === "status";
  const cfg = config();
  if (!cfg) return status ? Response.json({ enabled: false, error: "not_configured" }) : fail("not_configured", 503);

  const who = await caller(request, body.kind);
  if ("error" in who) return status ? Response.json({ enabled: false, error: who.error }) : fail(who.error, who.status);

  if (status) return Response.json({ enabled: true });
  if (body.action !== "sign" || (body.kind !== "image" && body.kind !== "video" && body.kind !== "pdf")) return fail("invalid_input", 400);

  const kind: UploadKind = body.kind;
  const params = {
    timestamp: String(Math.floor(Date.now() / 1000)),
    folder: who.id === "demo" ? "astra/demo" : kind === "pdf" ? "astra/epaper" : `astra/u/${who.id}`,
    allowed_formats: ALLOWED_FORMATS[kind],
  };
  const signed: SignedUpload = {
    cloudName: cfg.cloudName,
    apiKey: cfg.apiKey,
    kind,
    params,
    signature: await signParams(params, cfg.apiSecret),
  };
  return Response.json(signed, { headers: { "Cache-Control": "no-store" } });
}
