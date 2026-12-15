"use client";

import { can, canEditArticle, canManageUser, cardValid } from "@/lib/admin/permissions";
import { createSeed, STORE_VERSION } from "@/lib/admin/seed";
import type { ActivityEntry, AdminArticle, AdminState, AdminUser, IdDocType } from "@/types/admin";
import { ActionError, GSTIN_RE, priceBreakdown, UPI_RE, type AdminBackend, type ArticleDraft, type RegistrationInput } from "./backend";

/**
 * DEMO BACKEND — used when no Supabase keys are configured.
 * Keeps data in this browser (localStorage) so every screen works for review.
 * It follows the same rules as the database functions in
 * supabase/migrations (keep them in step).
 */

const KEY = "astra-admin-demo";
const DAY = 86_400_000;

let state: AdminState | null = null;
const listeners = new Set<() => void>();

function load(): AdminState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminState;
      if (parsed.version === STORE_VERSION) return parsed;
    }
  } catch {
    /* corrupt or blocked storage → start fresh */
  }
  return createSeed();
}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: changes stay in memory for this tab */
  }
}

const emit = () => listeners.forEach((l) => l());

function getSnapshot() {
  if (!state && typeof window !== "undefined") state = load();
  return state;
}

function update(mutate: (draft: AdminState) => void) {
  const next = structuredClone(getSnapshot()!);
  mutate(next);
  next.people = next.users.map((u) => ({ id: u.id, name: u.name, role: u.role }));
  state = next;
  persist();
  emit();
}

function nextId(s: AdminState, prefix: string) {
  s.counters.id += 1;
  return `${prefix}-${s.counters.id}`;
}

function log(s: AdminState, entry: Omit<ActivityEntry, "id" | "at" | "actorId">) {
  s.activity.unshift({ id: nextId(s, "log"), at: new Date().toISOString(), actorId: s.sessionUserId ?? "system", ...entry });
  s.activity = s.activity.slice(0, 500);
}

function me(s: AdminState): AdminUser {
  const user = s.users.find((u) => u.id === s.sessionUserId);
  if (!user) throw new ActionError("not_signed_in");
  return user;
}
const findArticle = (s: AdminState, id: string) => s.articles.find((x) => x.id === id) ?? fail("not_found");
const findUser = (s: AdminState, id: string) => s.users.find((x) => x.id === id) ?? fail("not_found");
function fail(code: ConstructorParameters<typeof ActionError>[0]): never {
  throw new ActionError(code);
}
function requirePublisher(s: AdminState) {
  const user = me(s);
  if (!can(user, "articles.publish") || user.status !== "active") fail("forbidden");
  return user;
}
const textLength = (html: string) => html.replace(/<[^>]*>/g, "").length;

function applyDraft(s: AdminState, article: AdminArticle, draft: ArticleDraft, user: AdminUser) {
  const slug = draft.slug.trim().toLowerCase();
  if (!draft.hi.title.trim()) fail("title_required");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) fail("invalid_slug");
  if (s.articles.some((a) => a.slug === slug && a.id !== article.id)) fail("slug_taken");
  if (article.status !== "published") article.slug = slug;
  article.category = draft.category;
  article.hi = { ...draft.hi, title: draft.hi.title.trim() };
  article.en = draft.en?.title.trim() ? draft.en : undefined;
  article.tags = draft.tags;
  article.media = draft.media.map((m, i) => ({ ...m, order: i }));
  article.coverMediaId = draft.media.some((m) => m.id === draft.coverMediaId) ? draft.coverMediaId : undefined;
  if (can(user, "articles.publish")) article.flags = draft.flags;
  article.updatedAt = new Date().toISOString();
}

/** Random 20-character code for the card's QR link (same format as the database). */
function randomCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const demoBackend: AdminBackend & {
  demoLogin(userId: string): Promise<void>;
  registerReporter(input: RegistrationInput): Promise<void>;
  resetDemo(): Promise<void>;
} = {
  mode: "demo",
  subscribe(listener) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        state = load();
        emit();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot,
  async refresh() {},
  async loadArticle(id) {
    return getSnapshot()?.articles.find((a) => a.id === id) ?? null;
  },
  async logout() {
    update((s) => {
      s.sessionUserId = null;
    });
  },

  /* ---- demo-only ---- */
  async demoLogin(userId) {
    update((s) => {
      const user = findUser(s, userId);
      s.sessionUserId = user.id;
      log(s, { action: "auth.login", targetType: "user", targetId: user.id, details: {} });
    });
  },
  async registerReporter(input) {
    update((s) => {
      const email = input.email.trim().toLowerCase();
      if (s.users.some((u) => u.email.toLowerCase() === email)) fail("email_taken");
      const id = nextId(s, "u");
      const now = new Date().toISOString();
      s.users.push({
        id,
        name: input.name.trim(),
        email,
        phone: input.phone?.trim() || undefined,
        role: "reporter",
        status: "pending",
        city: input.city.trim(),
        district: input.district.trim(),
        bio: input.bio?.trim() || undefined,
        createdAt: now,
        verification: {
          status: "pending",
          docType: input.docType as IdDocType,
          docLast4: input.docLast4.trim().toUpperCase(),
          docFileName: input.docFileName,
          selfieFileName: input.selfieFileName,
          submittedAt: now,
        },
        subscription: { status: "none" },
      });
      s.sessionUserId = id;
      log(s, { action: "user.register", targetType: "user", targetId: id, details: { name: input.name.trim() } });
    });
  },
  async resetDemo() {
    state = createSeed();
    persist();
    emit();
  },

  /* ---- articles ---- */
  async createArticle(draft) {
    let id = "";
    update((s) => {
      const user = me(s);
      if (user.status !== "active") fail("account_inactive");
      id = nextId(s, "a");
      const now = new Date().toISOString();
      const article: AdminArticle = { ...draft, id, authorId: user.id, status: "draft", flags: { breaking: false, exclusive: false }, createdAt: now, updatedAt: now };
      applyDraft(s, article, draft, user);
      s.articles.unshift(article);
      log(s, { action: "article.create", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
    return id;
  },
  async saveArticle(id, draft) {
    update((s) => {
      const user = me(s);
      if (user.status !== "active") fail("account_inactive");
      const article = findArticle(s, id);
      if (!canEditArticle(user, article)) fail("forbidden");
      applyDraft(s, article, draft, user);
      log(s, { action: "article.save", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
  },
  async submitArticle(id) {
    update((s) => {
      const user = me(s);
      const article = findArticle(s, id);
      if (article.authorId !== user.id) fail("forbidden");
      if (article.status !== "draft" && article.status !== "changes_requested") fail("wrong_status");
      if (!can(user, "articles.publish") && !cardValid(user)) fail("card_required");
      if (textLength(article.hi.bodyHtml) < 40) fail("body_too_short");
      article.status = "pending";
      article.submittedAt = new Date().toISOString();
      log(s, { action: "article.submit", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
  },
  async publishArticle(id) {
    update((s) => {
      const user = requirePublisher(s);
      const article = findArticle(s, id);
      if (textLength(article.hi.bodyHtml) < 40) fail("body_too_short");
      const now = new Date().toISOString();
      article.status = "published";
      article.publishedAt ??= now;
      article.updatedAt = now;
      article.reviewedBy = user.id;
      article.reviewNote = undefined;
      log(s, { action: "article.publish", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
  },
  async requestChanges(id, note) {
    update((s) => {
      const user = requirePublisher(s);
      if (note.trim().length < 5) fail("note_required");
      const article = findArticle(s, id);
      article.status = "changes_requested";
      article.reviewedBy = user.id;
      article.reviewNote = note.trim();
      log(s, { action: "article.changes", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
  },
  async rejectArticle(id, note) {
    update((s) => {
      const user = requirePublisher(s);
      if (note.trim().length < 5) fail("note_required");
      const article = findArticle(s, id);
      article.status = "rejected";
      article.reviewedBy = user.id;
      article.reviewNote = note.trim();
      log(s, { action: "article.reject", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
  },
  async archiveArticle(id) {
    update((s) => {
      requirePublisher(s);
      const article = findArticle(s, id);
      if (article.status !== "published") fail("wrong_status");
      article.status = "archived";
      article.updatedAt = new Date().toISOString();
      log(s, { action: "article.archive", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
  },
  async deleteArticle(id) {
    update((s) => {
      const user = me(s);
      const article = findArticle(s, id);
      const ownDraft = article.authorId === user.id && article.status === "draft";
      if (!ownDraft && !can(user, "articles.delete")) fail("forbidden");
      s.articles = s.articles.filter((a) => a.id !== id);
      log(s, { action: "article.delete", targetType: "article", targetId: id, details: { title: article.hi.title } });
    });
  },

  /* ---- library & categories ---- */
  async addLibraryMedia(item) {
    update((s) => {
      const user = me(s);
      if (!can(user, "media.manage")) fail("forbidden");
      const id = nextId(s, "lib");
      s.media.unshift({ ...item, id, addedBy: user.id, addedAt: new Date().toISOString() });
      log(s, { action: "media.add", targetType: "media", targetId: id, details: { title: item.title } });
    });
  },
  async removeLibraryMedia(id) {
    update((s) => {
      if (!can(me(s), "media.manage")) fail("forbidden");
      const item = s.media.find((m) => m.id === id);
      s.media = s.media.filter((m) => m.id !== id);
      log(s, { action: "media.remove", targetType: "media", targetId: id, details: { title: item?.title } });
    });
  },
  async updateCategory(slug, patch) {
    update((s) => {
      if (!can(me(s), "categories.manage")) fail("forbidden");
      const cat = s.categories.find((c) => c.slug === slug) ?? fail("not_found");
      Object.assign(cat, patch);
      log(s, { action: "category.update", targetType: "category", targetId: slug, details: { name: cat.hi } });
    });
  },
  async moveCategory(slug, direction) {
    update((s) => {
      if (!can(me(s), "categories.manage")) fail("forbidden");
      const i = s.categories.findIndex((c) => c.slug === slug);
      const j = i + direction;
      if (i < 0 || j < 0 || j >= s.categories.length) return;
      [s.categories[i], s.categories[j]] = [s.categories[j], s.categories[i]];
      log(s, { action: "category.reorder", targetType: "category", targetId: slug, details: {} });
    });
  },

  /* ---- users, verification, payments ---- */
  async reviewVerification(userId, approve, note) {
    update((s) => {
      const actor = me(s);
      const user = findUser(s, userId);
      if (!can(actor, "users.verify") || !canManageUser(actor, user)) fail("forbidden");
      if (!approve && note.trim().length < 5) fail("note_required");
      user.verification = {
        ...user.verification,
        status: approve ? "approved" : "rejected",
        reviewedBy: actor.id,
        reviewedAt: new Date().toISOString(),
        note: note.trim() || undefined,
      };
      // Approval activates the account; the card itself is issued with the first payment.
      if (approve && user.status !== "suspended") user.status = "active";
      else if (!approve && user.status === "pending") user.status = "rejected";
      log(s, { action: approve ? "verification.approve" : "verification.reject", targetType: "user", targetId: userId, details: { name: user.name } });
    });
  },
  async setUserStatus(userId, status) {
    update((s) => {
      const actor = me(s);
      const user = findUser(s, userId);
      if (!can(actor, "users.suspend") || !canManageUser(actor, user)) fail("forbidden");
      if (status === "active" && user.verification.status !== "approved") fail("verify_first");
      user.status = status;
      log(s, { action: status === "suspended" ? "user.suspend" : "user.activate", targetType: "user", targetId: userId, details: { name: user.name } });
    });
  },
  async setUserRole(userId, role) {
    update((s) => {
      const actor = me(s);
      const user = findUser(s, userId);
      if (!can(actor, "users.roles") || actor.id === userId) fail("forbidden");
      if (user.role === "super_admin" && role !== "super_admin" && s.users.filter((u) => u.role === "super_admin").length < 2) fail("last_super_admin");
      if (role !== "reporter" && user.verification.status !== "approved") fail("verify_first");
      user.role = role;
      log(s, { action: "user.role", targetType: "user", targetId: userId, details: { name: user.name, role } });
    });
  },
  async recordPayment(userId, method, reference) {
    update((s) => {
      const actor = me(s);
      if (!can(actor, "payments.manage")) fail("forbidden");
      const ref = reference.trim();
      if (method === "manual_upi" && !/^\d{12}$/.test(ref)) fail("invalid_utr");
      const user = findUser(s, userId);
      if (user.role !== "reporter") fail("invalid_input");
      if (user.verification.status !== "approved") fail("verify_first");
      if (ref && s.payments.some((p) => p.reference === ref)) fail("duplicate_reference");
      const now = Date.now();
      const current = user.subscription.validTill ? Date.parse(user.subscription.validTill) : 0;
      const start = Math.max(now, current);
      const end = start + s.settings.periodDays * DAY;
      const price = priceBreakdown(s.settings);
      const id = nextId(s, "p");
      s.payments.unshift({
        id,
        userId,
        baseAmount: price.base,
        gstRate: price.rate,
        gstAmount: price.gst,
        total: price.total,
        method,
        reference: ref || "—",
        periodStart: new Date(start).toISOString(),
        periodEnd: new Date(end).toISOString(),
        recordedBy: actor.id,
        createdAt: new Date(now).toISOString(),
      });
      user.subscription = { status: "active", validTill: new Date(end).toISOString() };
      // The digital card is issued with the first successful payment.
      if (!user.cardNo) {
        s.counters.card += 1;
        user.cardNo = `AST-${new Date().getFullYear()}-${String(s.counters.card).padStart(4, "0")}`;
        user.cardCode = randomCode();
      }
      log(s, { action: "payment.record", targetType: "payment", targetId: id, details: { name: user.name, total: price.total } });
    });
  },
  async updateBilling(input) {
    update((s) => {
      if (!can(me(s), "settings.manage")) fail("forbidden");
      const gstin = input.gstin?.trim().toUpperCase() || null;
      const upiId = input.upiId?.trim() || null;
      if (!(input.price > 0 && input.price <= 100000) || input.gstRate < 0 || input.gstRate > 28) fail("invalid_input");
      if (gstin && !GSTIN_RE.test(gstin)) fail("invalid_gstin");
      if (upiId && !UPI_RE.test(upiId)) fail("invalid_upi");
      s.settings = { ...s.settings, price: input.price, gstRate: input.gstRate, gstin, upiId };
      log(s, { action: "settings.billing", targetType: "system", targetId: "billing", details: {} });
    });
  },
};

