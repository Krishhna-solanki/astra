import type { ArticleStatus, UserStatus, VerificationStatus } from "@/types/admin";

/* Colours for status pills. Text labels live in src/lib/admin/i18n.ts (Hindi + English). */

export const statusTone = {
  neutral: "bg-silver-100 text-silver-700",
  info: "bg-electric-500/10 text-electric-700",
  warn: "bg-gold-200/70 text-[#7a4b00]",
  good: "bg-emerald-50 text-emerald-700",
  bad: "bg-flame-50 text-flame-700",
} as const;

export type StatusTone = keyof typeof statusTone;

export const articleStatusTone: Record<ArticleStatus, StatusTone> = {
  draft: "neutral",
  pending: "warn",
  changes_requested: "info",
  published: "good",
  rejected: "bad",
  archived: "neutral",
};

export const userStatusTone: Record<UserStatus, StatusTone> = {
  pending: "warn",
  active: "good",
  suspended: "bad",
  rejected: "bad",
};

export const verificationTone: Record<VerificationStatus, StatusTone> = {
  not_submitted: "neutral",
  pending: "warn",
  approved: "good",
  rejected: "bad",
};
