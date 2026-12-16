import type { CategorySlug } from "@/lib/routes";
import type { MediaItem, MediaSource } from "@/types/article";

/**
 * Admin panel data model.
 *
 * These shapes mirror the Supabase tables planned for Step 5
 * (profiles, verifications, subscriptions, payments, articles,
 * article_translations, article_media, categories, audit_log), so the
 * demo store in src/lib/admin/store.ts can be swapped for the database
 * without changing the screens.
 */

export type Role = "super_admin" | "admin" | "editor" | "reporter";

/** Account state. Reporters start as "pending" until their ID is checked. */
export type UserStatus = "pending" | "active" | "suspended" | "rejected";

/** ID documents accepted for verification. Aadhaar is optional and masked only. */
export type IdDocType = "aadhaar_masked" | "voter_id" | "pan" | "driving_licence";

export type VerificationStatus = "not_submitted" | "pending" | "approved" | "rejected";

export interface Verification {
  status: VerificationStatus;
  docType?: IdDocType;
  /** Last 4 characters of the document number — never the full number. */
  docLast4?: string;
  /** Demo: file names only. Supabase: path in the private "id-docs" bucket (<user id>/<file>); null once removed after the decision. */
  docFileName?: string;
  selfieFileName?: string;
  submittedAt?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  note?: string;
}

export type SubscriptionStatus = "none" | "active" | "expired";

export interface Subscription {
  /** Stored status; "active" with a past validTill is treated as expired. */
  status: SubscriptionStatus;
  validTill?: string;
}

export type PaymentMethod = "manual_upi" | "cash" | "razorpay";

export interface Payment {
  id: string;
  userId: string;
  /** Subscription price before tax. */
  baseAmount: number;
  /** GST % applied (0 until a GSTIN is configured). */
  gstRate: number;
  gstAmount: number;
  /** Amount received = baseAmount + gstAmount. */
  total: number;
  method: PaymentMethod;
  /** UPI UTR / transaction id, receipt no., or gateway payment id. */
  reference: string;
  periodStart: string;
  periodEnd: string;
  recordedBy: string;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  status: UserStatus;
  city?: string;
  district?: string;
  bio?: string;
  createdAt: string;
  verification: Verification;
  subscription: Subscription;
  /** Issued with the first successful payment, e.g. AST-2026-0004. */
  cardNo?: string;
  /** Random code in the card's QR link (/verify/<code>); issued with the card. */
  cardCode?: string;
}

export type ArticleStatus =
  | "draft"
  | "pending"
  | "changes_requested"
  | "published"
  | "rejected"
  | "archived";

export interface ArticleTranslation {
  title: string;
  subtitle: string;
  excerpt: string;
  /** Rich text from the TipTap editor (HTML). */
  bodyHtml: string;
}

export interface AdminArticle {
  id: string;
  slug: string;
  category: CategorySlug;
  authorId: string;
  status: ArticleStatus;
  /** Hindi is the main version and always required. */
  hi: ArticleTranslation;
  /** Optional English version. */
  en?: ArticleTranslation;
  /** False when the list was loaded without story bodies (database mode); the editor loads the full story. */
  bodyLoaded?: boolean;
  tags: string[];
  /** Photos and videos (Cloudinary uploads or links; only the URL is stored). */
  media: MediaItem[];
  coverMediaId?: string;
  flags: { breaking: boolean; exclusive: boolean };
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  publishedAt?: string;
  reviewedBy?: string;
  reviewNote?: string;
}

/** Media saved to the library (uploaded to Cloudinary or added by link). */
export interface LibraryMedia {
  id: string;
  type: MediaItem["type"];
  source: MediaItem["source"];
  url: string;
  title: string;
  addedBy: string;
  addedAt: string;
}

export interface AdminCategory {
  slug: CategorySlug;
  hi: string;
  en: string;
  visible: boolean;
}

export interface ActivityEntry {
  id: string;
  at: string;
  actorId: string;
  /** Short machine-readable action, e.g. "article.publish". */
  action: string;
  targetType: "article" | "user" | "media" | "category" | "payment" | "video" | "epaper" | "system";
  targetId?: string;
  /** Facts for the message (title, name …); the text is built per language when shown. */
  details: { title?: string; name?: string; total?: number; role?: string; date?: string };
}

/** Reporter-card billing. GST is added on top only when a GSTIN is set (it cannot be collected without one). */
export interface BillingSettings {
  price: number;
  periodDays: number;
  gstRate: number;
  gstin: string | null;
  /** Shown to reporters so they know where to pay (manual UPI until Razorpay). */
  upiId: string | null;
}

/** A name for bylines and logs (visible to every signed-in user). */
export interface Person {
  id: string;
  name: string;
  role: Role;
}

/** "video": landscape clip with its own page. "short": vertical clip (≤ 3 min) for the Shorts feed. */
export type VideoFormat = "video" | "short";
export type VideoStatus = "draft" | "published" | "archived";

/** A video or Short. The file is on Cloudinary or YouTube; only its link is stored. */
export interface AdminVideo {
  id: string;
  slug: string;
  format: VideoFormat;
  status: VideoStatus;
  category: string;
  source: MediaSource;
  url: string;
  poster?: string;
  durationSec?: number;
  hi: { title: string; description: string };
  en?: { title: string; description: string };
  authorId: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

/** One e-paper edition (one per date). The PDF is on Cloudinary; only its link is stored. */
export interface AdminEpaper {
  id: string;
  /** YYYY-MM-DD — also its address (/epaper/<date>). */
  date: string;
  status: VideoStatus;
  pdfUrl: string;
  pages: number;
  hi: { title: string };
  en: { title: string };
  authorId: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface AdminState {
  version: number;
  sessionUserId: string | null;
  users: AdminUser[];
  articles: AdminArticle[];
  media: LibraryMedia[];
  /** Videos and Shorts (only loaded for people who manage them). */
  videos: AdminVideo[];
  /** E-paper editions (only loaded for people who manage media). */
  epapers: AdminEpaper[];
  categories: AdminCategory[];
  payments: Payment[];
  activity: ActivityEntry[];
  settings: BillingSettings;
  people: Person[];
  counters: { card: number; id: number };
}
