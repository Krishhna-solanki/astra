"use client";

import type { AuthError, PostgrestError } from "@supabase/supabase-js";
import { can } from "@/lib/admin/permissions";
import { supabase } from "@/lib/supabase/client";
import type { CategorySlug } from "@/lib/routes";
import type {
  ActivityEntry,
  AdminArticle,
  AdminVideo,
  AdminEpaper,
  AdminState,
  AdminUser,
  ArticleTranslation,
  BillingSettings,
  LibraryMedia,
  Payment,
} from "@/types/admin";
import type { MediaItem } from "@/types/article";
import { ActionError, type AdminBackend, type ArticleDraft, type ErrorCode, type RegistrationInput } from "./backend";

/**
 * SUPABASE BACKEND — the real database. Reads go through Row Level Security,
 * so each person only receives what their role may see; every workflow change
 * is a database function (supabase/migrations) that re-checks the rules.
 */

/* eslint-disable @typescript-eslint/no-explicit-any -- rows from PostgREST are mapped by hand below */

const ARTICLE_LIMIT = 500;
const VIDEO_LIMIT = 300;
const EPAPER_LIMIT = 120;
const ACTIVITY_LIMIT = 300;

let state: AdminState | null = null;
let loading: Promise<void> | null = null;
let authListening = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const ERROR_CODES: ErrorCode[] = [
  "not_signed_in", "already_registered", "email_taken", "invalid_input", "account_inactive", "title_required",
  "invalid_slug", "slug_taken", "not_found", "forbidden", "wrong_status", "card_required", "body_too_short",
  "note_required", "verify_first", "invalid_utr", "duplicate_reference", "invalid_gstin", "invalid_upi",
  "last_super_admin",
];

function dbError(error: PostgrestError | null): never | void {
  if (!error) return;
  const m = /ASTRA:([a-z_]+)/.exec(error.message);
  if (m && (ERROR_CODES as string[]).includes(m[1])) throw new ActionError(m[1] as ErrorCode);
  if (error.code === "42501") throw new ActionError("forbidden"); // RLS / privilege
  if (error.code === "23505") throw new ActionError("duplicate_reference");
  if (!error.code && /fetch/i.test(error.message)) throw new ActionError("network");
  console.error("[supabase]", error);
  throw new ActionError("generic");
}

export function authError(error: AuthError | null): never | void {
  if (!error) return;
  const code = (error as AuthError & { code?: string }).code ?? "";
  if (error.status === 429 || code.includes("rate_limit")) throw new ActionError("otp_rate");
  if (code === "otp_expired" || /expired|invalid/i.test(error.message)) throw new ActionError("otp_invalid");
  if (code === "otp_disabled" || code === "user_not_found" || /signups not allowed/i.test(error.message)) {
    throw new ActionError("no_account");
  }
  if (error.name === "AuthRetryableFetchError" || /fetch/i.test(error.message)) throw new ActionError("network");
  console.error("[supabase auth]", error);
  throw new ActionError("generic");
}

async function rpc(fn: string, args: Record<string, unknown>) {
  const { data, error } = await supabase().rpc(fn, args);
  dbError(error);
  return data;
}

/* ---------------------------- row mapping ---------------------------- */

function mapUser(p: any): AdminUser {
  const v = p.verifications ?? {};
  const s = p.subscriptions ?? {};
  return {
    id: p.id,
    name: p.name || p.email,
    email: p.email,
    phone: p.phone ?? undefined,
    role: p.role,
    status: p.status,
    city: p.city ?? undefined,
    district: p.district ?? undefined,
    bio: p.bio ?? undefined,
    createdAt: p.created_at,
    cardNo: p.card_no ?? undefined,
    cardCode: p.card_code ?? undefined,
    verification: {
      status: v.status ?? "not_submitted",
      docType: v.doc_type ?? undefined,
      docLast4: v.doc_last4 ?? undefined,
      docFileName: v.doc_file_name ?? undefined,
      selfieFileName: v.selfie_file_name ?? undefined,
      submittedAt: v.submitted_at ?? undefined,
      reviewedBy: v.reviewed_by ?? undefined,
      reviewedAt: v.reviewed_at ?? undefined,
      note: v.note ?? undefined,
    },
    subscription: { status: s.status ?? "none", validTill: s.valid_till ?? undefined },
  };
}

function mapTranslation(t: any): ArticleTranslation {
  return { title: t.title, subtitle: t.subtitle ?? "", excerpt: t.excerpt ?? "", bodyHtml: t.body_html ?? "" };
}

function mapMedia(m: any): MediaItem {
  return {
    id: m.id,
    type: m.type,
    source: m.source,
    url: m.url,
    thumbnail: m.thumbnail ?? undefined,
    caption: m.caption ?? undefined,
    alt: m.alt ?? undefined,
    credit: m.credit ?? undefined,
    order: m.position,
  };
}

function mapEpaper(e: any): AdminEpaper {
  return {
    id: e.id,
    date: e.edition_date,
    status: e.status,
    pdfUrl: e.pdf_url,
    pages: e.pages,
    hi: { title: e.title_hi },
    en: { title: e.title_en },
    authorId: e.author_id,
    createdAt: e.created_at,
    updatedAt: e.updated_at,
    publishedAt: e.published_at ?? undefined,
  };
}

function mapVideo(v: any): AdminVideo {
  return {
    id: v.id,
    slug: v.slug,
    format: v.format,
    status: v.status,
    category: v.category,
    source: v.source,
    url: v.url,
    poster: v.poster ?? undefined,
    durationSec: v.duration_sec ?? undefined,
    hi: { title: v.title_hi, description: v.description_hi },
    en: v.title_en ? { title: v.title_en, description: v.description_en } : undefined,
    authorId: v.author_id,
    createdAt: v.created_at,
    updatedAt: v.updated_at,
    publishedAt: v.published_at ?? undefined,
  };
}

function mapArticle(a: any, withBody: boolean): AdminArticle {
  const tr = (a.article_translations ?? []) as any[];
  const hi = tr.find((t) => t.lang === "hi");
  const en = tr.find((t) => t.lang === "en");
  return {
    id: a.id,
    slug: a.slug,
    category: a.category as CategorySlug,
    authorId: a.author_id,
    status: a.status,
    hi: hi ? mapTranslation(hi) : { title: "", subtitle: "", excerpt: "", bodyHtml: "" },
    en: en ? mapTranslation(en) : undefined,
    bodyLoaded: withBody,
    tags: a.tags ?? [],
    media: ((a.article_media ?? []) as any[]).map(mapMedia).sort((x, y) => x.order - y.order),
    coverMediaId: a.cover_media_id ?? undefined,
    flags: { breaking: a.is_breaking, exclusive: a.is_exclusive },
    createdAt: a.created_at,
    updatedAt: a.updated_at,
    submittedAt: a.submitted_at ?? undefined,
    publishedAt: a.published_at ?? undefined,
    reviewedBy: a.reviewed_by ?? undefined,
    reviewNote: a.review_note ?? undefined,
  };
}

const LIST_COLUMNS =
  "id,slug,category,author_id,status,tags,cover_media_id,is_breaking,is_exclusive,created_at,updated_at,submitted_at,published_at,reviewed_by,review_note," +
  "article_translations(lang,title,subtitle,excerpt),article_media(*)";

const DEFAULT_BILLING: BillingSettings = { price: 99, periodDays: 30, gstRate: 18, gstin: null, upiId: null };

/* ---------------------------- loading ---------------------------- */

function emptyState(): AdminState {
  return {
    version: 0,
    sessionUserId: null,
    users: [],
    articles: [],
    media: [],
    videos: [],
    epapers: [],
    categories: [],
    payments: [],
    activity: [],
    settings: DEFAULT_BILLING,
    people: [],
    counters: { card: 0, id: 0 },
  };
}

async function loadState(): Promise<AdminState> {
  const sb = supabase();
  const { data: sessionData } = await sb.auth.getSession();
  const uid = sessionData.session?.user.id ?? null;
  const empty = emptyState();
  if (!uid) return empty;

  const profiles = await sb.from("profiles").select("*, verifications!verifications_user_id_fkey(*), subscriptions(*)");
  dbError(profiles.error);
  const users = (profiles.data ?? []).map(mapUser);
  const meUser = users.find((u) => u.id === uid);
  if (!meUser) return { ...empty, sessionUserId: null };

  let articleQuery = sb.from("articles").select(LIST_COLUMNS).order("updated_at", { ascending: false }).limit(ARTICLE_LIMIT);
  if (!can(meUser, "articles.viewAll")) articleQuery = articleQuery.eq("author_id", uid);

  const [articles, people, library, categories, payments, activity, settings, videos, epapers] = await Promise.all([
    articleQuery,
    sb.from("people").select("id,name,role"),
    sb.from("media_library").select("*").order("added_at", { ascending: false }),
    sb.from("categories").select("*").order("position").order("slug"),
    sb.from("payments").select("*").order("created_at", { ascending: false }),
    can(meUser, "activity.view")
      ? sb.from("activity_log").select("*").order("at", { ascending: false }).limit(ACTIVITY_LIMIT)
      : Promise.resolve({ data: [], error: null }),
    sb.from("settings").select("value").eq("key", "billing").maybeSingle(),
    can(meUser, "media.manage")
      ? sb.from("videos").select("*").order("updated_at", { ascending: false }).limit(VIDEO_LIMIT)
      : Promise.resolve({ data: [], error: null }),
    can(meUser, "media.manage")
      ? sb.from("epapers").select("*").order("edition_date", { ascending: false }).limit(EPAPER_LIMIT)
      : Promise.resolve({ data: [], error: null }),
  ]);
  for (const r of [articles, people, library, categories, payments, activity, settings, videos, epapers]) dbError(r.error as PostgrestError | null);

  return {
    version: 0,
    sessionUserId: uid,
    users,
    articles: (articles.data ?? []).map((a) => mapArticle(a, false)),
    people: (people.data ?? []).map((p: any) => ({ id: p.id, name: p.name || "—", role: p.role })),
    media: (library.data ?? []).map(
      (m: any): LibraryMedia => ({ id: m.id, type: m.type, source: m.source, url: m.url, title: m.title, addedBy: m.added_by, addedAt: m.added_at }),
    ),
    videos: ((videos.data ?? []) as any[]).map(mapVideo),
    epapers: ((epapers.data ?? []) as any[]).map(mapEpaper),
    categories: (categories.data ?? []).map((c: any) => ({ slug: c.slug, hi: c.name_hi, en: c.name_en, visible: c.visible })),
    payments: (payments.data ?? []).map(
      (p: any): Payment => ({
        id: p.id,
        userId: p.user_id,
        baseAmount: Number(p.base_amount),
        gstRate: Number(p.gst_rate),
        gstAmount: Number(p.gst_amount),
        total: Number(p.total),
        method: p.method,
        reference: p.reference ?? "—",
        periodStart: p.period_start,
        periodEnd: p.period_end,
        recordedBy: p.recorded_by,
        createdAt: p.created_at,
      }),
    ),
    activity: ((activity.data ?? []) as any[]).map(
      (e): ActivityEntry => ({
        id: String(e.id),
        at: e.at,
        actorId: e.actor_id ?? "system",
        action: e.action,
        targetType: e.target_type,
        targetId: e.target_id ?? undefined,
        details: e.details ?? {},
      }),
    ),
    settings: { ...DEFAULT_BILLING, ...((settings.data?.value as Partial<BillingSettings>) ?? {}) },
    counters: { card: 0, id: 0 },
  };
}

async function refresh() {
  loading ??= loadState()
    .then((s) => {
      state = s;
    })
    .catch((err) => {
      console.error(err);
      // Keep the last good data; if there is none, fall back to the signed-out state.
      state ??= emptyState();
    })
    .finally(() => {
      loading = null;
      emit();
    });
  return loading;
}

const draftPayload = (d: ArticleDraft) => ({
  slug: d.slug,
  category: d.category,
  hi: d.hi,
  en: d.en ?? null,
  tags: d.tags,
  media: d.media.map((m) => ({ ...m, order: undefined })),
  coverMediaId: d.coverMediaId ?? null,
  flags: d.flags,
});

/**
 * Tell the website to drop its cached pages after a change readers can see.
 * Fire-and-forget: if it fails, the site still refreshes within 5 minutes.
 */
function refreshSite(scope: "news" | "categories") {
  void (async () => {
    try {
      const { data } = await supabase().auth.getSession();
      const token = data.session?.access_token;
      if (!token) return;
      await fetch("/api/revalidate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ scope }),
      });
    } catch {
      /* offline: the time-based refresh covers it */
    }
  })();
}

const isLive = (id: string) => state?.articles.find((a) => a.id === id)?.status === "published";

/** Run a database change, then reload what the screens show. */
async function change<T>(fn: () => Promise<T>): Promise<T> {
  const result = await fn();
  await refresh();
  return result;
}

export const supabaseBackend: AdminBackend & {
  sendOtp(email: string, opts: { create: boolean; name?: string }): Promise<void>;
  verifyOtp(email: string, token: string): Promise<void>;
  signInWithGoogle(): Promise<void>;
  completeRegistration(input: RegistrationInput): Promise<void>;
  sessionEmail(): Promise<string | null>;
  uploadIdFiles(doc: File, selfie: File): Promise<{ doc: string; selfie: string }>;
  idFileUrl(path: string): Promise<string | null>;
  clearIdFiles(userId: string, paths: string[]): Promise<void>;
} = {
  mode: "supabase",
  subscribe(listener) {
    listeners.add(listener);
    if (!authListening) {
      authListening = true;
      supabase().auth.onAuthStateChange((event) => {
        // Never await Supabase calls inside this callback (it can deadlock) — defer.
        if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") setTimeout(() => void refresh(), 0);
      });
    }
    if (!state && !loading) void refresh();
    return () => listeners.delete(listener);
  },
  getSnapshot: () => state,
  refresh,
  async loadArticle(id) {
    const { data, error } = await supabase()
      .from("articles")
      .select(LIST_COLUMNS.replace("article_translations(lang,title,subtitle,excerpt)", "article_translations(*)"))
      .eq("id", id)
      .maybeSingle();
    dbError(error);
    return data ? mapArticle(data, true) : null;
  },
  async logout() {
    await supabase().auth.signOut();
    state = state ? { ...state, sessionUserId: null } : state;
    emit();
  },

  /* ---- auth ---- */
  async sendOtp(email, { create, name }) {
    const { error } = await supabase().auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: create, data: name ? { name } : undefined, emailRedirectTo: `${location.origin}/admin` },
    });
    authError(error);
  },
  async verifyOtp(email, token) {
    const { error } = await supabase().auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: "email" });
    authError(error);
    await refresh();
  },
  async signInWithGoogle() {
    const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}/admin` } });
    authError(error);
  },
  async sessionEmail() {
    const { data } = await supabase().auth.getSession();
    return data.session?.user.email ?? null;
  },
  /* ---- private ID files (bucket id-docs, folder = user id) ---- */
  async uploadIdFiles(doc, selfie) {
    const { data } = await supabase().auth.getUser();
    const uid = data.user?.id;
    if (!uid) throw new ActionError("not_signed_in");
    const stamp = Date.now().toString(36);
    const ext = (f: File) => (f.name.match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? "bin").toLowerCase();
    const paths = { doc: `${uid}/id-${stamp}.${ext(doc)}`, selfie: `${uid}/selfie-${stamp}.${ext(selfie)}` };
    for (const [path, file] of [[paths.doc, doc], [paths.selfie, selfie]] as const) {
      const { error } = await supabase().storage.from("id-docs").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw new ActionError(/row-level security|unauthorized/i.test(error.message) ? "forbidden" : "network");
    }
    return paths;
  },
  async idFileUrl(path) {
    // Short-lived link (5 minutes); the bucket itself is private.
    const { data, error } = await supabase().storage.from("id-docs").createSignedUrl(path, 300);
    return error ? null : data.signedUrl;
  },
  async clearIdFiles(userId, paths) {
    if (paths.length) {
      const { error } = await supabase().storage.from("id-docs").remove(paths);
      if (error) throw new ActionError("network");
    }
    await change(() => rpc("clear_id_files", { p_user: userId }));
  },

  async completeRegistration(input) {
    await change(() =>
      rpc("complete_registration", {
        p_name: input.name,
        p_phone: input.phone ?? "",
        p_city: input.city,
        p_district: input.district,
        p_bio: input.bio ?? "",
        p_doc_type: input.docType,
        p_doc_last4: input.docLast4,
        p_doc_file: input.docFileName,
        p_selfie_file: input.selfieFileName,
      }),
    );
  },

  /* ---- articles ---- */
  createArticle: (d) => change(async () => String(await rpc("save_article", { p_id: null, p: draftPayload(d) }))),
  saveArticle: (id, d) =>
    change(async () => {
      const live = isLive(id);
      await rpc("save_article", { p_id: id, p: draftPayload(d) });
      if (live) refreshSite("news");
    }),
  submitArticle: (id) => change(async () => void (await rpc("submit_article", { p_id: id }))),
  publishArticle: (id) =>
    change(async () => {
      await rpc("review_article", { p_id: id, p_decision: "publish", p_note: "" });
      refreshSite("news");
    }),
  requestChanges: (id, note) => change(async () => void (await rpc("review_article", { p_id: id, p_decision: "changes", p_note: note }))),
  rejectArticle: (id, note) => change(async () => void (await rpc("review_article", { p_id: id, p_decision: "reject", p_note: note }))),
  archiveArticle: (id) =>
    change(async () => {
      await rpc("review_article", { p_id: id, p_decision: "archive", p_note: "" });
      refreshSite("news");
    }),
  deleteArticle: (id) =>
    change(async () => {
      const live = isLive(id);
      await rpc("delete_article", { p_id: id });
      if (live) refreshSite("news");
    }),

  /* ---- videos & Shorts ---- */
  saveVideo: (id, d) =>
    change(async () => {
      const live = !!id && state?.videos.find((v) => v.id === id)?.status === "published";
      const newId = String(
        await rpc("save_video", {
          p_id: id,
          p: { slug: d.slug, format: d.format, category: d.category, source: d.source, url: d.url, poster: d.poster ?? "", durationSec: d.durationSec ?? null, hi: d.hi, en: d.en ?? null },
        }),
      );
      if (live) refreshSite("news");
      return newId;
    }),
  setVideoStatus: (id, status) =>
    change(async () => {
      await rpc("set_video_status", { p_id: id, p_status: status });
      refreshSite("news");
    }),
  deleteVideo: (id) =>
    change(async () => {
      const live = state?.videos.find((v) => v.id === id)?.status === "published";
      await rpc("delete_video", { p_id: id });
      if (live) refreshSite("news");
    }),

  /* ---- e-paper ---- */
  saveEpaper: (id, d) =>
    change(async () => {
      const live = !!id && state?.epapers.find((e) => e.id === id)?.status === "published";
      const newId = String(await rpc("save_epaper", { p_id: id, p: { date: d.date, pdfUrl: d.pdfUrl, pages: d.pages, hi: d.hi, en: d.en } }));
      if (live) refreshSite("news");
      return newId;
    }),
  setEpaperStatus: (id, status) =>
    change(async () => {
      await rpc("set_epaper_status", { p_id: id, p_status: status });
      refreshSite("news");
    }),
  deleteEpaper: (id) =>
    change(async () => {
      const live = state?.epapers.find((e) => e.id === id)?.status === "published";
      await rpc("delete_epaper", { p_id: id });
      if (live) refreshSite("news");
    }),

  /* ---- library & categories ---- */
  addLibraryMedia: (item) =>
    change(async () => {
      const { error } = await supabase()
        .from("media_library")
        .insert({ type: item.type, source: item.source, url: item.url, title: item.title, added_by: state?.sessionUserId });
      dbError(error);
    }),
  removeLibraryMedia: (id) =>
    change(async () => {
      const { error } = await supabase().from("media_library").delete().eq("id", id);
      dbError(error);
    }),
  updateCategory: (slug, patch) =>
    change(async () => {
      await rpc("update_category", { p_slug: slug, p_name_hi: patch.hi ?? null, p_name_en: patch.en ?? null, p_visible: patch.visible ?? null });
      refreshSite("categories");
    }),
  moveCategory: (slug, direction) =>
    change(async () => {
      await rpc("move_category", { p_slug: slug, p_direction: direction });
      refreshSite("categories");
    }),

  /* ---- users & payments ---- */
  reviewVerification: (userId, approve, note) =>
    change(async () => void (await rpc("review_verification", { p_user: userId, p_approve: approve, p_note: note }))),
  setUserStatus: (userId, status) => change(async () => void (await rpc("set_user_status", { p_user: userId, p_status: status }))),
  setUserRole: (userId, role) => change(async () => void (await rpc("set_user_role", { p_user: userId, p_role: role }))),
  recordPayment: (userId, method, reference) =>
    change(async () => void (await rpc("record_payment", { p_user: userId, p_method: method, p_reference: reference }))),
  updateBilling: (input) =>
    change(async () =>
      void (await rpc("update_billing", { p_price: input.price, p_gst_rate: input.gstRate, p_gstin: input.gstin ?? "", p_upi_id: input.upiId ?? "" })),
    ),
};
