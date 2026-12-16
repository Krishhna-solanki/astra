"use client";

import { articleStatusTone, userStatusTone, verificationTone } from "@/lib/admin/labels";
import { subscriptionActive } from "@/lib/admin/permissions";
import type { AdminDict } from "@/lib/admin/i18n";
import type { AdminState, AdminUser, ArticleStatus, UserStatus, VerificationStatus } from "@/types/admin";
import { useNow } from "./session";
import { useT } from "./i18n";
import { StatusPill } from "./ui";

export function ArticleStatusPill({ status }: { status: ArticleStatus }) {
  const { t } = useT();
  return <StatusPill tone={articleStatusTone[status]}>{t.articleStatus[status]}</StatusPill>;
}

export function UserStatusPill({ status }: { status: UserStatus }) {
  const { t } = useT();
  return <StatusPill tone={userStatusTone[status]}>{t.userStatus[status]}</StatusPill>;
}

export function VerificationPill({ status }: { status: VerificationStatus }) {
  const { t } = useT();
  return <StatusPill tone={verificationTone[status]}>{t.verification[status]}</StatusPill>;
}

export function SubscriptionPill({ user }: { user: AdminUser }) {
  const { t } = useT();
  const now = useNow();
  if (user.role !== "reporter") return <span className="text-silver-400">—</span>;
  if (subscriptionActive(user, now)) return <StatusPill tone="good">{t.subscription.active}</StatusPill>;
  if (user.subscription.validTill) return <StatusPill tone="bad">{t.subscription.expired}</StatusPill>;
  return <StatusPill tone="neutral">{t.subscription.none}</StatusPill>;
}

/** Name for bylines and logs (works for every role — uses the public `people` list). */
export function userName(state: AdminState, id: string | undefined, t?: AdminDict) {
  if (!id) return "—";
  if (id === "system") return t?.common.system ?? "—";
  return state.people.find((p) => p.id === id)?.name ?? state.users.find((u) => u.id === id)?.name ?? t?.common.deletedUser ?? "—";
}

export function categoryName(state: AdminState, slug: string, lang: "hi" | "en" = "hi") {
  const c = state.categories.find((x) => x.slug === slug);
  return c ? c[lang] : slug;
}

export function StatTile({ label, value, tone = "navy", hint }: { label: string; value: number | string; tone?: "navy" | "flame" | "gold" | "green"; hint?: string }) {
  const accent = { navy: "bg-navy-800", flame: "bg-flame-600", gold: "bg-gold-400", green: "bg-emerald-600" }[tone];
  return (
    <div className="relative overflow-hidden rounded-lg border border-silver-200 bg-white p-4 shadow-xs">
      <span className={`absolute inset-y-0 left-0 w-1 ${accent}`} aria-hidden="true" />
      <p className="text-sm text-silver-600">{label}</p>
      <p className="mt-1 text-3xl font-bold text-navy-950 tabular-nums">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-silver-500">{hint}</p>}
    </div>
  );
}

/** Activity entry text in the chosen language. */
export function activityText(t: AdminDict, action: string, details: { title?: string; name?: string; total?: number; role?: string; date?: string }, money: (n: number) => string) {
  const base = t.activity.actions[action] ?? action;
  const subject = details.title ?? details.name ?? details.date;
  const extra = details.total != null ? ` · ${money(details.total)}` : details.role ? ` · ${t.role[details.role as keyof AdminDict["role"]] ?? details.role}` : "";
  return subject ? `${base}: ${subject}${extra}` : `${base}${extra}`;
}

/** Story headline in the panel language when an English version exists. */
export function storyTitle(a: { hi: { title: string }; en?: { title: string } }, lang: "hi" | "en") {
  return (lang === "en" && a.en?.title) || a.hi.title;
}

/** Headline in the panel language when available, tagged with its own language (for the right font). */
export function StoryTitle({ article, fallback }: { article: { hi: { title: string }; en?: { title: string } }; fallback?: string }) {
  const { lang } = useT();
  const useEn = lang === "en" && !!article.en?.title;
  const text = useEn ? article.en!.title : article.hi.title;
  return <span lang={useEn ? "en" : "hi"}>{text || fallback}</span>;
}
