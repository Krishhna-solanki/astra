"use client";

import { ArrowLeft, Ban, CheckCircle2, CreditCard, ExternalLink, FileText, RotateCcw, Trash2, XCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { can, canManageUser, subscriptionActive } from "@/lib/admin/permissions";
import { backend, isDemo, supabaseBackend } from "@/lib/admin/store";
import type { Role, Verification } from "@/types/admin";
import { ArticleStatusPill, SubscriptionPill, UserStatusPill, VerificationPill, StoryTitle, userName } from "../common";
import { useT } from "../i18n";
import { RequirePermission, useNow } from "../session";
import { Avatar, EmptyState, Field, Modal, Notice, Panel, Select, Textarea, run } from "../ui";
import { RecordPaymentModal } from "./RecordPayment";

const ROLES: Role[] = ["reporter", "editor", "admin", "super_admin"];

const isStoredPath = (p?: string): p is string => !!p && p.includes("/");

/** One private ID file, shown through a short-lived signed link. */
function IdFilePreview({ label, path }: { label: string; path: string }) {
  const { t } = useT();
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    supabaseBackend.idFileUrl(path).then(
      (u) => live && setUrl(u),
      () => live && setUrl(null),
    );
    return () => {
      live = false;
    };
  }, [path]);
  const pdf = /\.pdf$/i.test(path);
  return (
    <figure className="flex flex-col gap-1.5">
      <figcaption className="text-sm font-semibold text-silver-700">{label}</figcaption>
      {url === undefined ? (
        <div className="aspect-[4/3] animate-pulse rounded-md bg-silver-100" aria-hidden="true" />
      ) : url === null ? (
        <p className="rounded-md bg-silver-50 p-3 text-sm text-silver-600">{t.users.fileMissing}</p>
      ) : (
        <>
          {pdf ? (
            <div className="flex aspect-[4/3] items-center justify-center rounded-md bg-silver-50 ring-1 ring-silver-200">
              <FileText className="size-10 text-silver-500" aria-hidden="true" />
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- private signed link, not for the image optimizer
            <img src={url} alt={label} className="aspect-[4/3] w-full rounded-md bg-silver-50 object-contain ring-1 ring-silver-200" />
          )}
          <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-electric-600 underline">
            <ExternalLink className="size-3.5" aria-hidden="true" /> {t.users.openFile}
          </a>
        </>
      )}
    </figure>
  );
}

/** ID document + selfie from private storage, and removing them after the decision. */
function IdFiles({ userId, v, canRemove }: { userId: string; v: Verification; canRemove: boolean }) {
  const { t } = useT();
  const U = t.users;
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const decided = v.status === "approved" || v.status === "rejected";
  const paths = [v.docFileName, v.selfieFileName].filter(isStoredPath);

  if (!paths.length) {
    if (decided && !v.docFileName && !v.selfieFileName) return <Notice className="mt-4">{U.filesCleared}</Notice>;
    return null;
  }

  return (
    <div className="mt-4 flex flex-col gap-3">
      <div className="grid gap-4 sm:grid-cols-2">
        {isStoredPath(v.docFileName) && <IdFilePreview label={U.idDoc} path={v.docFileName} />}
        {isStoredPath(v.selfieFileName) && <IdFilePreview label={U.selfie} path={v.selfieFileName} />}
      </div>
      <p className="text-xs text-silver-600">{U.linkNote}</p>
      {canRemove && decided && (
        <div>
          <Button variant="outline" size="sm" className="text-flame-700" onClick={() => setConfirm(true)}>
            <Trash2 aria-hidden="true" /> {U.removeFiles}
          </Button>
        </div>
      )}
      <Modal open={confirm} onClose={() => setConfirm(false)} title={U.removeFilesTitle}>
        <p className="text-silver-700">{U.removeFilesBody}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirm(false)}>
            {t.common.cancel}
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const ok = await run(() => supabaseBackend.clearIdFiles(userId, paths), U.filesRemovedToast);
              setBusy(false);
              if (ok) setConfirm(false);
            }}
          >
            {U.removeFiles}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

export function UserDetailScreen({ id }: { id: string }) {
  const uid = useId();
  const { t, fmtDate, fmtDateTime, money } = useT();
  const U = t.users;
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<null | "approve" | "reject">(null);
  const [note, setNote] = useState("");
  const [confirmStatus, setConfirmStatus] = useState<null | "suspended" | "active">(null);
  const [paying, setPaying] = useState(false);

  return (
    <RequirePermission permission="users.view">
      {({ state, user: actor }) => {
        const user = state.users.find((u) => u.id === id);
        if (!user) {
          return (
            <EmptyState title={U.notFound}>
              <Link href="/admin/users" className="font-semibold text-electric-600 underline">
                {U.back}
              </Link>
            </EmptyState>
          );
        }
        const manage = canManageUser(actor, user);
        const v = user.verification;
        const articles = state.articles.filter((a) => a.authorId === user.id);
        const payments = state.payments.filter((p) => p.userId === user.id);

        return (
          <>
            <Link href="/admin/users" className="mb-2 inline-flex items-center gap-1 text-sm text-silver-600 hover:text-navy-900">
              <ArrowLeft className="size-4" aria-hidden="true" /> {U.back}
            </Link>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar name={user.name} className="size-14 text-lg" />
              <div className="flex-1">
                <h1 className="font-headline text-2xl text-navy-950">{user.name}</h1>
                <p className="text-silver-600">
                  {U.headline(t.role[user.role], user.cardNo ?? "", fmtDate(user.createdAt))}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <UserStatusPill status={user.status} />
                <VerificationPill status={v.status} />
              </div>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Panel title={U.profile}>
                <dl className="grid grid-cols-[8rem_1fr] gap-y-2.5 text-sm">
                  <dt className="text-silver-600">{U.email}</dt>
                  <dd lang="en" className="break-all">
                    {user.email}
                  </dd>
                  <dt className="text-silver-600">{U.phone}</dt>
                  <dd>{user.phone ?? "—"}</dd>
                  <dt className="text-silver-600">{U.place}</dt>
                  <dd>{[user.city, user.district].filter(Boolean).join(", ") || "—"}</dd>
                  <dt className="text-silver-600">{U.bio}</dt>
                  <dd>{user.bio ?? "—"}</dd>
                </dl>
              </Panel>

              <Panel title={U.idCheck}>
                {v.status === "not_submitted" || !v.docType ? (
                  <p className="text-silver-600">{U.noDocs}</p>
                ) : (
                  <>
                    <dl className="grid grid-cols-[8rem_1fr] gap-y-2.5 text-sm">
                      <dt className="text-silver-600">{U.doc}</dt>
                      <dd>{t.docType[v.docType]}</dd>
                      <dt className="text-silver-600">{U.last4}</dt>
                      <dd className="font-english tracking-widest" lang="en">
                        ••••{v.docLast4}
                      </dd>
                      {isDemo && (
                        <>
                          <dt className="text-silver-600">{U.files}</dt>
                          <dd className="flex flex-col gap-1">
                            {[v.docFileName, v.selfieFileName].filter(Boolean).map((f) => (
                              <span key={f} className="inline-flex items-center gap-1.5">
                                <FileText className="size-4 text-silver-500" aria-hidden="true" /> {f}
                              </span>
                            ))}
                          </dd>
                        </>
                      )}
                      <dt className="text-silver-600">{U.submitted}</dt>
                      <dd>{fmtDateTime(v.submittedAt)}</dd>
                      {v.reviewedAt && (
                        <>
                          <dt className="text-silver-600">{U.reviewed}</dt>
                          <dd>
                            {userName(state, v.reviewedBy, t)} · {fmtDateTime(v.reviewedAt)}
                            {v.note && <span className="block text-silver-600">{U.noteLine(v.note)}</span>}
                          </dd>
                        </>
                      )}
                    </dl>
                    {isDemo ? (
                      <Notice tone="warn" className="mt-4">
                        {U.filesLater}
                      </Notice>
                    ) : (
                      <IdFiles userId={user.id} v={v} canRemove={can(actor, "users.verify") && manage} />
                    )}
                    {can(actor, "users.verify") && manage && v.status !== "approved" && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Button onClick={() => setReview("approve")}>
                          <CheckCircle2 aria-hidden="true" /> {U.approve}
                        </Button>
                        {v.status === "pending" && (
                          <Button variant="outline" onClick={() => setReview("reject")}>
                            <XCircle aria-hidden="true" /> {U.reject}
                          </Button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </Panel>

              <Panel title={U.account}>
                <div className="flex flex-col gap-4">
                  <p className="text-sm">
                    {U.statusLine} <UserStatusPill status={user.status} />
                  </p>
                  {can(actor, "users.suspend") && manage && (
                    <div>
                      {user.status === "suspended" ? (
                        <Button variant="outline" onClick={() => setConfirmStatus("active")}>
                          <RotateCcw aria-hidden="true" /> {U.reactivate}
                        </Button>
                      ) : user.status === "active" ? (
                        <Button variant="outline" className="text-flame-700" onClick={() => setConfirmStatus("suspended")}>
                          <Ban aria-hidden="true" /> {U.suspend}
                        </Button>
                      ) : null}
                    </div>
                  )}
                  {can(actor, "users.roles") && actor.id !== user.id && (
                    <Field label={U.role} htmlFor={`${uid}-role`} hint={U.roleHint}>
                      <Select
                        id={`${uid}-role`}
                        value={user.role}
                        onChange={(e) => run(() => backend.setUserRole(user.id, e.target.value as Role), U.roleChanged)}
                        className="max-w-60"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {t.role[r]}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  )}
                  {!manage && actor.id !== user.id && <p className="text-sm text-silver-600">{U.higherOnly}</p>}
                </div>
              </Panel>

              {user.role === "reporter" && (
                <Panel
                  title={U.cardTitle}
                  action={
                    can(actor, "payments.manage") ? (
                      <Button size="sm" variant="secondary" onClick={() => setPaying(true)} disabled={v.status !== "approved"}>
                        <CreditCard aria-hidden="true" /> {U.recordPayment}
                      </Button>
                    ) : undefined
                  }
                >
                  <p className="text-sm">
                    <SubscriptionPill user={user} />{" "}
                    {user.subscription.validTill &&
                      (subscriptionActive(user, now) ? U.until(fmtDate(user.subscription.validTill)) : U.endedOn(fmtDate(user.subscription.validTill)))}
                  </p>
                  {v.status !== "approved" ? (
                    <p className="mt-2 text-sm text-silver-600">{U.payAfterVerify}</p>
                  ) : (
                    !user.cardNo && <p className="mt-2 text-sm text-silver-600">{U.noCardYet}</p>
                  )}
                  {payments.length > 0 && (
                    <ul className="mt-3 divide-y divide-silver-100 text-sm">
                      {payments.map((p) => (
                        <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                          <span>
                            {money(p.total)} · {t.paymentMethod[p.method]} <span className="font-english text-silver-500" lang="en">{p.reference}</span>
                          </span>
                          <span className="text-silver-600">
                            {fmtDate(p.periodStart)} – {fmtDate(p.periodEnd)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Panel>
              )}

              <Panel title={U.stories(articles.length)} className="lg:col-span-2">
                {articles.length === 0 ? (
                  <p className="text-silver-600">{U.noStories}</p>
                ) : (
                  <ul className="divide-y divide-silver-100">
                    {articles.slice(0, 15).map((a) => (
                      <li key={a.id} className="flex items-center gap-3 py-2.5">
                        <Link href={`/admin/articles/${a.id}`} className="line-clamp-1 flex-1 font-medium text-navy-950 hover:text-flame-700">
                          <StoryTitle article={a} />
                        </Link>
                        <ArticleStatusPill status={a.status} />
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>

            <Modal open={!!review} onClose={() => setReview(null)} title={review === "approve" ? U.approveTitle : U.rejectTitle}>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (busy || (review === "reject" && note.trim().length < 5)) return;
                  setBusy(true);
                  const ok = await run(() => backend.reviewVerification(user.id, review === "approve", note), review === "approve" ? U.approvedToast : U.rejectedToast);
                  setBusy(false);
                  if (ok) {
                    setReview(null);
                    setNote("");
                  }
                }}
              >
                {review === "approve" && (
                  <p className="mb-4 text-sm text-silver-700">{U.approveBody}</p>
                )}
                <Field
                  label={review === "approve" ? U.noteOptional : U.reasonLabel}
                  htmlFor={`${uid}-note`}
                  required={review === "reject"}
                  hint={review === "reject" ? U.reasonHint : undefined}
                >
                  <Textarea id={`${uid}-note`} value={note} onChange={(e) => setNote(e.target.value)} />
                </Field>
                <div className="mt-4 flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setReview(null)}>
                    {t.common.cancel}
                  </Button>
                  <Button type="submit" disabled={busy || (review === "reject" && note.trim().length < 5)}>
                    {review === "approve" ? U.approveCta : U.reject}
                  </Button>
                </div>
              </form>
            </Modal>

            <Modal open={!!confirmStatus} onClose={() => setConfirmStatus(null)} title={confirmStatus === "suspended" ? U.suspendTitle : U.activateTitle}>
              <p className="text-silver-700">
                {confirmStatus === "suspended" ? U.suspendBody(user.name) : U.activateBody(user.name)}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setConfirmStatus(null)}>
                  {t.common.cancel}
                </Button>
                <Button
                  disabled={busy}
                  onClick={async () => {
                    if (!confirmStatus) return;
                    setBusy(true);
                    const ok = await run(() => backend.setUserStatus(user.id, confirmStatus), confirmStatus === "suspended" ? U.suspendedToast : U.activatedToast);
                    setBusy(false);
                    if (ok) setConfirmStatus(null);
                  }}
                >
                  {confirmStatus === "suspended" ? U.suspendCta : U.activateCta}
                </Button>
              </div>
            </Modal>

            <RecordPaymentModal user={user} settings={state.settings} open={paying} onClose={() => setPaying(false)} />
          </>
        );
      }}
    </RequirePermission>
  );
}
