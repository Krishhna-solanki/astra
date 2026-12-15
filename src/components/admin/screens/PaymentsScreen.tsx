"use client";

import { CreditCard } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { subscriptionActive } from "@/lib/admin/permissions";
import type { AdminUser } from "@/types/admin";
import { StatTile, SubscriptionPill, userName } from "../common";
import { useT } from "../i18n";
import { RequirePermission, useNow } from "../session";
import { EmptyState, Notice, PageHeader, Panel } from "../ui";
import { RecordPaymentModal } from "./RecordPayment";

const DAY = 86_400_000;

export function PaymentsScreen() {
  const [paying, setPaying] = useState<AdminUser | null>(null);
  const now = useNow();
  const { t, fmtDate, fmtDateTime, money, priceText } = useT();
  const P = t.payments;

  return (
    <RequirePermission permission="payments.manage">
      {({ state }) => {
        const reporters = state.users.filter((u) => u.role === "reporter" && u.verification.status === "approved");
        const active = reporters.filter((u) => subscriptionActive(u, now));
        const expiringSoon = active.filter((u) => Date.parse(u.subscription.validTill!) - now < 7 * DAY);
        const lapsed = reporters.filter((u) => !subscriptionActive(u, now));
        const revenue30 = state.payments.filter((p) => Date.parse(p.createdAt) > now - 30 * DAY).reduce((sum, p) => sum + p.total, 0);
        const sorted = [...reporters].sort((a, b) => Date.parse(a.subscription.validTill ?? "0") - Date.parse(b.subscription.validTill ?? "0"));
        // `paying` holds a snapshot; read the live user so the modal shows current validity.
        const payingLive = paying ? (state.users.find((u) => u.id === paying.id) ?? null) : null;

        return (
          <>
            <PageHeader title={P.title} description={P.intro(priceText(state.settings))} />

            <Notice className="mb-5">
              <p>{P.manualNotice}</p>
              {!state.settings.gstin && <p className="mt-1">{t.price.gstPending}</p>}
            </Notice>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatTile label={P.active} value={active.length} tone="green" />
              <StatTile label={P.expiring} value={expiringSoon.length} tone="gold" />
              <StatTile label={P.lapsed} value={lapsed.length} tone="flame" />
              <StatTile label={P.last30} value={money(revenue30)} hint={P.recorded} />
            </div>

            <Panel title={P.verified} className="mt-6">
              {sorted.length === 0 ? (
                <EmptyState title={P.noVerified} />
              ) : (
                <div className="-mx-4 overflow-x-auto sm:-mx-5">
                  <table className="w-full min-w-[44rem] text-left text-sm">
                    <thead className="border-b border-silver-200 text-silver-600">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold sm:px-5">{P.cols.reporter}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.cardNo}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.status}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.valid}</th>
                        <th className="px-4 py-2.5">
                          <span className="sr-only">{t.common.actions}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-silver-100">
                      {sorted.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-2.5 sm:px-5">
                            <Link href={`/admin/users/${u.id}`} className="font-semibold text-navy-950 hover:text-flame-700">
                              {u.name}
                            </Link>
                            <span className="block text-xs text-silver-600">{u.district}</span>
                          </td>
                          <td className="px-4 py-2.5 font-english" lang="en">
                            {u.cardNo ?? "—"}
                          </td>
                          <td className="px-4 py-2.5">
                            <SubscriptionPill user={u} />
                            {u.status === "suspended" && <span className="ml-1 text-xs text-flame-700">{P.suspendedNote}</span>}
                          </td>
                          <td className="px-4 py-2.5 text-silver-700">{u.subscription.validTill ? fmtDate(u.subscription.validTill) : "—"}</td>
                          <td className="px-4 py-2.5 text-right">
                            <Button size="sm" variant="outline" onClick={() => setPaying(u)}>
                              <CreditCard aria-hidden="true" /> {t.users.recordPayment}
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <Panel title={P.history} className="mt-6">
              {state.payments.length === 0 ? (
                <p className="text-silver-600">{P.noHistory}</p>
              ) : (
                <div className="-mx-4 overflow-x-auto sm:-mx-5">
                  <table className="w-full min-w-[44rem] text-left text-sm">
                    <thead className="border-b border-silver-200 text-silver-600">
                      <tr>
                        <th className="px-4 py-2.5 font-semibold sm:px-5">{P.cols.date}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.reporter}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.amount}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.method}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.period}</th>
                        <th className="px-4 py-2.5 font-semibold">{P.cols.by}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-silver-100">
                      {state.payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-2.5 whitespace-nowrap sm:px-5">{fmtDateTime(p.createdAt)}</td>
                          <td className="px-4 py-2.5">{userName(state, p.userId, t)}</td>
                          <td className="px-4 py-2.5 whitespace-nowrap">
                            <span className="font-semibold">{money(p.total)}</span>
                            {p.gstAmount > 0 && (
                              <span className="block text-xs text-silver-600">
                                {money(p.baseAmount)} + {p.gstRate}% GST {money(p.gstAmount)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            {t.paymentMethod[p.method]}{" "}
                            <span className="font-english text-silver-500" lang="en">
                              {p.reference}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 whitespace-nowrap text-silver-700">
                            {fmtDate(p.periodStart)} – {fmtDate(p.periodEnd)}
                          </td>
                          <td className="px-4 py-2.5 text-silver-700">{userName(state, p.recordedBy, t)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Panel>

            <RecordPaymentModal user={payingLive} settings={state.settings} open={!!payingLive} onClose={() => setPaying(null)} />
          </>
        );
      }}
    </RequirePermission>
  );
}
