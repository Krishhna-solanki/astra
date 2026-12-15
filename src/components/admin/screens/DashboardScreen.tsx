"use client";

import { ArrowRight, BadgeCheck, Clock, CreditCard, FileWarning, PenSquare, XCircle } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { can, canSendNews, canWriteNews, subscriptionActive } from "@/lib/admin/permissions";
import type { AdminState, AdminUser } from "@/types/admin";
import { ArticleStatusPill, StatTile, activityText, categoryName, StoryTitle, userName } from "../common";
import { useT } from "../i18n";
import { RequireUser, useNow } from "../session";
import { EmptyState, PageHeader, Panel } from "../ui";

export function DashboardScreen() {
  return (
    <RequireUser>
      {({ state, user }) => (user.role === "reporter" ? <ReporterDashboard state={state} user={user} /> : <StaffDashboard state={state} user={user} />)}
    </RequireUser>
  );
}

const linkCls = "text-sm font-semibold text-electric-600 hover:underline";

function StaffDashboard({ state, user }: { state: AdminState; user: AdminUser }) {
  const { t, lang, fmtDate, fmtDateTime, money, priceText } = useT();
  const d = t.dashboard;
  const now = useNow();
  const count = (s: string) => state.articles.filter((a) => a.status === s).length;
  const pending = state.articles.filter((a) => a.status === "pending");
  const pendingUsers = state.users.filter((u) => u.verification.status === "pending");
  const reporters = state.users.filter((u) => u.role === "reporter");
  const activeSubs = reporters.filter((u) => subscriptionActive(u, now));
  const monthAgo = now - 30 * 86_400_000;
  const monthRevenue = state.payments.filter((p) => Date.parse(p.createdAt) > monthAgo).reduce((sum, p) => sum + p.total, 0);

  return (
    <>
      <PageHeader
        title={d.hello(user.name.split(" ")[0])}
        description={d.staffIntro}
        actions={
          <Button href="/admin/articles/new">
            <PenSquare aria-hidden="true" /> {d.newStory}
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={d.published} value={count("published")} tone="green" />
        <StatTile label={d.pendingReview} value={pending.length} tone="flame" />
        <StatTile label={d.sentBack} value={count("changes_requested")} tone="gold" />
        <StatTile label={d.drafts} value={count("draft")} />
        {can(user, "users.view") && (
          <>
            <StatTile label={d.pendingVerify} value={pendingUsers.length} tone="flame" />
            <StatTile label={d.activeReporters} value={reporters.filter((r) => r.status === "active").length} tone="green" />
          </>
        )}
        {can(user, "payments.manage") && (
          <>
            <StatTile label={d.activeCards} value={activeSubs.length} hint={`${priceText(state.settings)} / ${t.common.perMonth}`} />
            <StatTile label={d.last30} value={money(monthRevenue)} tone="gold" hint={d.recorded} />
          </>
        )}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {can(user, "articles.publish") && (
          <Panel
            title={d.reviewQueue}
            action={
              <Link href="/admin/approvals" className={linkCls}>
                {t.common.viewAll}
              </Link>
            }
          >
            {pending.length === 0 ? (
              <p className="text-silver-600">{d.noReview}</p>
            ) : (
              <ul className="divide-y divide-silver-100">
                {pending.slice(0, 5).map((a) => (
                  <li key={a.id}>
                    <Link href={`/admin/articles/${a.id}`} className="group flex items-start gap-3 py-3">
                      <Clock className="mt-1 size-4 shrink-0 text-gold-400" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 font-semibold text-navy-950 group-hover:text-flame-700"><StoryTitle article={a} /></span>
                        <span className="text-xs text-silver-600">
                          {userName(state, a.authorId, t)} · {categoryName(state, a.category, lang)} · {fmtDateTime(a.submittedAt)}
                        </span>
                      </span>
                      <ArrowRight className="mt-1 size-4 text-silver-400" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {can(user, "users.verify") && (
          <Panel
            title={d.verifyQueue}
            action={
              <Link href="/admin/users?filter=pending" className={linkCls}>
                {t.common.viewAll}
              </Link>
            }
          >
            {pendingUsers.length === 0 ? (
              <p className="text-silver-600">{d.noVerify}</p>
            ) : (
              <ul className="divide-y divide-silver-100">
                {pendingUsers.slice(0, 5).map((u) => (
                  <li key={u.id}>
                    <Link href={`/admin/users/${u.id}`} className="group flex items-center gap-3 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="font-semibold text-navy-950 group-hover:text-flame-700">{u.name}</span>
                        <span className="block text-xs text-silver-600">
                          {u.city}, {u.district} · {d.applied(fmtDate(u.verification.submittedAt))}
                        </span>
                      </span>
                      <span className="text-sm font-semibold text-electric-600">{d.check}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        {can(user, "activity.view") && (
          <Panel
            title={d.recentActivity}
            className="xl:col-span-2"
            action={
              <Link href="/admin/activity" className={linkCls}>
                {d.fullLog}
              </Link>
            }
          >
            <ul className="divide-y divide-silver-100 text-sm">
              {state.activity.slice(0, 8).map((e) => (
                <li key={e.id} className="flex flex-wrap items-baseline gap-x-2 py-2.5">
                  <span className="font-semibold text-navy-950">{userName(state, e.actorId, t)}</span>
                  <span className="text-silver-700">{activityText(t, e.action, e.details, money)}</span>
                  <span className="ml-auto text-xs text-silver-500">{fmtDateTime(e.at)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
      </div>
    </>
  );
}

function ReporterDashboard({ state, user }: { state: AdminState; user: AdminUser }) {
  const { t } = useT();
  const d = t.dashboard;
  const mine = state.articles.filter((a) => a.authorId === user.id);
  const n = (s: string) => mine.filter((a) => a.status === s).length;
  const sentBack = mine.filter((a) => a.status === "changes_requested");
  const canWrite = canWriteNews(user);

  return (
    <>
      <PageHeader
        title={d.hello(user.name.split(" ")[0])}
        description={d.reporterIntro}
        actions={
          canWrite ? (
            <Button href="/admin/articles/new">
              <PenSquare aria-hidden="true" /> {d.newStory}
            </Button>
          ) : undefined
        }
      />

      <AccountCallout state={state} user={user} />

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label={d.myPublished} value={n("published")} tone="green" />
        <StatTile label={d.myPending} value={n("pending")} tone="gold" />
        <StatTile label={d.myChanges} value={n("changes_requested")} tone="flame" />
        <StatTile label={d.myDrafts} value={n("draft")} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title={d.editorAsks}>
          {sentBack.length === 0 ? (
            <p className="text-silver-600">{d.noneReturned}</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {sentBack.map((a) => (
                <li key={a.id} className="rounded-md border border-electric-500/20 bg-electric-500/5 p-3">
                  <Link href={`/admin/articles/${a.id}`} className="font-semibold text-navy-950 hover:text-flame-700">
                    <StoryTitle article={a} />
                  </Link>
                  {a.reviewNote && <p className="mt-1 text-sm text-navy-800">“{a.reviewNote}”</p>}
                  <p className="mt-1 text-xs text-silver-600">— {userName(state, a.reviewedBy, t)}</p>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={d.myRecent}
          action={
            <Link href="/admin/articles" className={linkCls}>
              {t.common.viewAll}
            </Link>
          }
        >
          {mine.length === 0 ? (
            <EmptyState title={d.noStories}>{canWrite ? d.startWriting : d.writeAfterActive}</EmptyState>
          ) : (
            <ul className="divide-y divide-silver-100">
              {mine.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-2.5">
                  <Link href={`/admin/articles/${a.id}`} className="line-clamp-1 flex-1 font-medium text-navy-950 hover:text-flame-700">
                    <StoryTitle article={a} fallback={t.articles.untitled} />
                  </Link>
                  <ArticleStatusPill status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

function Callout({ tone, icon: Icon, title, children }: { tone: "bad" | "warn" | "good"; icon: typeof Clock; title: string; children?: ReactNode }) {
  const cls = {
    bad: "border-flame-200 bg-flame-50 text-flame-800",
    warn: "border-gold-400/60 bg-gold-200/30 text-[#5c3a00]",
    good: "border-emerald-200 bg-emerald-50 text-emerald-800",
  }[tone];
  return (
    <div className={`flex gap-3 rounded-lg border p-4 ${cls}`}>
      <Icon className="size-6 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-bold">{title}</p>
        {children && <div className="mt-0.5 text-sm">{children}</div>}
      </div>
    </div>
  );
}

function AccountCallout({ state, user }: { state: AdminState; user: AdminUser }) {
  const { t, fmtDate, priceText } = useT();
  const d = t.dashboard;
  const now = useNow();
  const price = priceText(state.settings);

  if (user.status === "suspended") return <Callout tone="bad" icon={XCircle} title={d.suspendedTitle}>{d.suspendedBody}</Callout>;
  if (user.status === "rejected" || user.verification.status === "rejected") {
    return (
      <Callout tone="bad" icon={XCircle} title={d.rejectedTitle}>
        {user.verification.note && d.reason(user.verification.note)}
      </Callout>
    );
  }
  if (user.verification.status === "not_submitted") {
    return (
      <Callout tone="warn" icon={FileWarning} title={d.finishTitle}>
        <p>{d.finishBody}</p>
        <Button href="/admin/register" size="sm" className="mt-3">
          {d.finishCta}
        </Button>
      </Callout>
    );
  }
  if (user.status === "pending") return <Callout tone="warn" icon={Clock} title={d.pendingTitle}>{d.pendingBody}</Callout>;
  if (!canSendNews(user)) {
    const expired = !!user.cardNo && !!user.subscription.validTill && Date.parse(user.subscription.validTill) <= now;
    return (
      <Callout tone="warn" icon={CreditCard} title={expired ? d.expiredTitle : d.noCardTitle}>
        <p>{expired ? d.expiredBody(fmtDate(user.subscription.validTill), price) : d.noCardBody(price)}</p>
        <Link href="/admin/card" className="mt-2 inline-block font-semibold underline">
          {d.seeCard}
        </Link>
      </Callout>
    );
  }
  return (
    <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
      <BadgeCheck className="size-6 shrink-0" aria-hidden="true" />
      <p className="text-sm">{d.validCard(user.cardNo ?? "", fmtDate(user.subscription.validTill))}</p>
    </div>
  );
}
