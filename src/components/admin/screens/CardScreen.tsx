"use client";

import { CheckCircle2, Circle } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { priceBreakdown } from "@/lib/admin/backend";
import { cardValid, subscriptionActive } from "@/lib/admin/permissions";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { AdminUser } from "@/types/admin";
import { useT } from "../i18n";
import { RequirePermission, useNow } from "../session";
import { Avatar, Notice, PageHeader, Panel } from "../ui";

/** The digital reporter card (front). PDF download and the QR verify page come in Step 6A. */
export function ReporterCard({ user }: { user: AdminUser }) {
  const { t, fmtDate } = useT();
  const C = t.card;
  const now = useNow();
  const valid = cardValid(user, now);
  const stamp =
    user.status === "suspended"
      ? { text: C.stampSuspended, cls: "bg-flame-600" }
      : valid
        ? { text: C.stampValid, cls: "bg-emerald-600" }
        : user.verification.status !== "approved"
          ? { text: C.stampPending, cls: "bg-gold-400 text-ink" }
          : user.cardNo
            ? { text: C.stampExpired, cls: "bg-silver-600" }
            : { text: C.stampUnpaid, cls: "bg-gold-400 text-ink" };

  return (
    <div className="surface-cinematic relative aspect-[1.586] w-full max-w-md overflow-hidden rounded-2xl text-white shadow-2xl ring-1 ring-white/10">
      <div className="brand-stripe absolute inset-x-0 top-0 h-1.5" aria-hidden="true" />
      <div className="flex h-full flex-col p-[5%]">
        <div className="flex items-start justify-between">
          <Image src={siteConfig.logo.src} alt={siteConfig.name} width={siteConfig.logo.width} height={siteConfig.logo.height} className="h-[22%] w-auto min-h-10" sizes="90px" />
          <div className="text-right">
            <p className="text-[0.7rem] font-bold tracking-[0.25em] text-gold-400" lang="en">
              {C.press}
            </p>
            <p className="text-xs text-white/70">{C.cardLabel}</p>
          </div>
        </div>
        <div className="mt-auto flex items-end gap-4">
          <Avatar name={user.name} className="size-[4.5rem] rounded-lg bg-white/10 text-2xl ring-2 ring-white/30" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xl leading-tight font-bold">{user.name}</p>
            <p className="text-sm text-white/75">
              {C.reporter} · {user.district ?? user.city}
            </p>
            <p className="mt-1 font-english text-sm tracking-wider text-white/90" lang="en">
              {user.cardNo ?? C.noCardNo}
            </p>
          </div>
          <div className="text-right">
            <span className={cn("inline-block rounded px-2 py-0.5 text-xs font-bold", stamp.cls)}>{stamp.text}</span>
            <p className="mt-1 text-[0.7rem] text-white/60">{C.validDate}</p>
            <p className="text-sm font-semibold">{user.subscription.validTill ? fmtDate(user.subscription.validTill) : "—"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Check({ ok, children }: { ok: boolean; children: ReactNode }) {
  const { t } = useT();
  return (
    <li className="flex items-start gap-2.5">
      {ok ? (
        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-label={t.card.done} />
      ) : (
        <Circle className="mt-0.5 size-5 shrink-0 text-silver-400" aria-label={t.card.todo} />
      )}
      <span className={ok ? "text-navy-950" : "text-silver-700"}>{children}</span>
    </li>
  );
}

export function CardScreen() {
  const { t, fmtDate, money, priceText } = useT();
  const C = t.card;
  const now = useNow();
  return (
    <RequirePermission permission="reporter.portal">
      {({ state, user }) => {
        const paid = !!user.cardNo && subscriptionActive(user, now);
        const price = priceText(state.settings);
        const total = money(priceBreakdown(state.settings).total);
        return (
          <>
            <PageHeader title={C.title} description={C.intro(price)} />
            <div className="grid gap-6 lg:grid-cols-[minmax(0,28rem)_1fr]">
              <div>
                <ReporterCard user={user} />
                <Notice className="mt-4">{C.later}</Notice>
              </div>
              <div className="flex flex-col gap-5">
                <Panel title={C.requirements}>
                  <ul className="flex flex-col gap-2.5">
                    <Check ok={user.verification.status === "approved"}>{C.reqVerified}</Check>
                    <Check ok={user.status === "active"}>{C.reqActive}</Check>
                    <Check ok={paid}>
                      {C.reqPaid(price)}{" "}
                      {user.subscription.validTill &&
                        `— ${paid ? t.users.until(fmtDate(user.subscription.validTill)) : t.users.endedOn(fmtDate(user.subscription.validTill))}`}
                    </Check>
                  </ul>
                </Panel>
                <Panel title={C.howToPay}>
                  {user.verification.status !== "approved" ? (
                    <p className="text-silver-700">{C.afterVerify}</p>
                  ) : (
                    <ol className="flex list-decimal flex-col gap-2 pl-5 text-silver-800">
                      <li>{C.step1(total, state.settings.upiId)}</li>
                      <li>{C.step2}</li>
                      <li>{C.step3}</li>
                    </ol>
                  )}
                  {!state.settings.gstin && <p className="mt-3 text-sm text-silver-600">{t.price.gstPending}</p>}
                  <p className="mt-3 text-sm text-silver-600">{C.online}</p>
                </Panel>
              </div>
            </div>
          </>
        );
      }}
    </RequirePermission>
  );
}
