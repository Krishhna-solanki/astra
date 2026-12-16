import type {
  AdminArticle,
  AdminCategory,
  AdminState,
  AdminVideo,
  AdminEpaper,
  BillingSettings,
  IdDocType,
  LibraryMedia,
  PaymentMethod,
  Role,
  UserStatus,
} from "@/types/admin";

/**
 * What every admin data source must offer. Two implementations:
 *  - demo-backend.ts     — browser-only demo data (no keys configured)
 *  - supabase-backend.ts — the real database (Supabase keys in .env.local)
 * Screens only talk to this interface (through store.ts).
 */

/** Error codes shared with the database functions (raised there as "ASTRA:<code>"). */
export type ErrorCode =
  | "not_signed_in"
  | "already_registered"
  | "email_taken"
  | "invalid_input"
  | "account_inactive"
  | "title_required"
  | "invalid_slug"
  | "slug_taken"
  | "not_found"
  | "forbidden"
  | "wrong_status"
  | "card_required"
  | "body_too_short"
  | "note_required"
  | "verify_first"
  | "invalid_utr"
  | "duplicate_reference"
  | "invalid_gstin"
  | "invalid_upi"
  | "invalid_url"
  | "short_too_long"
  | "invalid_date"
  | "edition_taken"
  | "last_super_admin"
  | "otp_invalid"
  | "otp_rate"
  | "no_account"
  | "network"
  | "generic";

export class ActionError extends Error {
  constructor(public code: ErrorCode) {
    super(code);
  }
}

export type ArticleDraft = Pick<
  AdminArticle,
  "slug" | "category" | "hi" | "en" | "tags" | "media" | "coverMediaId" | "flags"
>;

export type EpaperDraft = Pick<AdminEpaper, "date" | "pdfUrl" | "pages" | "hi" | "en">;

/** Cloudinary PDF link (the e-paper must be uploaded there so its pages can be shown as pictures). */
export const EPAPER_PDF_RE = /^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/.+\.pdf$/;

export type VideoDraft = Pick<AdminVideo, "slug" | "format" | "category" | "source" | "url" | "poster" | "durationSec" | "hi" | "en">;

/** Longest Short (seconds) — same limit as the database. */
export const SHORT_MAX_SEC = 180;

export interface RegistrationInput {
  name: string;
  email: string;
  phone?: string;
  city: string;
  district: string;
  bio?: string;
  docType: IdDocType;
  docLast4: string;
  docFileName: string;
  selfieFileName: string;
}

export type BillingInput = Pick<BillingSettings, "price" | "gstRate" | "gstin" | "upiId">;

export interface AdminBackend {
  mode: "demo" | "supabase";
  subscribe(listener: () => void): () => void;
  /** null while loading. `sessionUserId` is null when signed out. */
  getSnapshot(): AdminState | null;
  refresh(): Promise<void>;
  /** Full story (with body) — the list may hold summaries only. */
  loadArticle(id: string): Promise<AdminArticle | null>;
  logout(): Promise<void>;

  createArticle(draft: ArticleDraft): Promise<string>;
  saveArticle(id: string, draft: ArticleDraft): Promise<void>;
  submitArticle(id: string): Promise<void>;
  publishArticle(id: string): Promise<void>;
  requestChanges(id: string, note: string): Promise<void>;
  rejectArticle(id: string, note: string): Promise<void>;
  archiveArticle(id: string): Promise<void>;
  deleteArticle(id: string): Promise<void>;

  addLibraryMedia(item: Omit<LibraryMedia, "id" | "addedBy" | "addedAt">): Promise<void>;
  removeLibraryMedia(id: string): Promise<void>;

  /** Create (id null) or update a video/Short; returns its id. */
  saveVideo(id: string | null, draft: VideoDraft): Promise<string>;
  setVideoStatus(id: string, status: AdminVideo["status"]): Promise<void>;
  deleteVideo(id: string): Promise<void>;
  saveEpaper(id: string | null, draft: EpaperDraft): Promise<string>;
  setEpaperStatus(id: string, status: AdminEpaper["status"]): Promise<void>;
  deleteEpaper(id: string): Promise<void>;

  updateCategory(slug: string, patch: Partial<Pick<AdminCategory, "hi" | "en" | "visible">>): Promise<void>;
  moveCategory(slug: string, direction: -1 | 1): Promise<void>;

  reviewVerification(userId: string, approve: boolean, note: string): Promise<void>;
  setUserStatus(userId: string, status: Extract<UserStatus, "active" | "suspended">): Promise<void>;
  setUserRole(userId: string, role: Role): Promise<void>;
  recordPayment(userId: string, method: Exclude<PaymentMethod, "razorpay">, reference: string): Promise<void>;
  updateBilling(input: BillingInput): Promise<void>;
}

/** GST is charged only when a GSTIN is configured. */
export function priceBreakdown(s: Pick<BillingSettings, "price" | "gstRate" | "gstin">) {
  const rate = s.gstin ? s.gstRate : 0;
  const gst = Math.round(s.price * rate) / 100;
  return { base: s.price, rate, gst, total: Math.round((s.price + gst) * 100) / 100 };
}

export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const UPI_RE = /^[A-Za-z0-9._-]{2,255}@[A-Za-z]{2,64}$/;
