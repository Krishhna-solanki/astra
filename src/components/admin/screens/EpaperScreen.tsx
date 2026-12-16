"use client";

import { ExternalLink, FileText, Newspaper, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { EpaperDraft } from "@/lib/admin/backend";
import { can } from "@/lib/admin/permissions";
import { backend, isDemo } from "@/lib/admin/store";
import { pdfPage } from "@/lib/media/cloudinary";
import { cn } from "@/lib/utils";
import type { AdminEpaper, AdminState, VideoStatus } from "@/types/admin";
import { userName } from "../common";
import { UploadButton } from "../editor/media";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { EmptyState, Field, Input, Modal, Notice, PageHeader, StatusPill, run } from "../ui";

/** A date in India (YYYY-MM-DD), `days` from today. */
function dateIST(days = 0) {
  return new Date(Date.now() + 5.5 * 3_600_000 + days * 86_400_000).toISOString().slice(0, 10);
}

const statusTone: Record<VideoStatus, "neutral" | "good" | "bad"> = { draft: "neutral", published: "good", archived: "bad" };

/** Small picture of page 1 (Cloudinary PDFs); a document icon otherwise. */
function Cover({ url, className }: { url: string; className?: string }) {
  const src = pdfPage(url, 1, 240);
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element -- Cloudinary page preview
    <img src={src} alt="" loading="lazy" className={cn("rounded-md bg-silver-100 object-cover object-top", className)} />
  ) : (
    <div className={cn("grid place-items-center rounded-md bg-silver-100", className)}>
      <FileText className="size-6 text-silver-400" aria-hidden="true" />
    </div>
  );
}

/* ------------------------------------------------------------------ form */

function EpaperForm({ edition, state, onDone }: { edition?: AdminEpaper; state: AdminState; onDone: () => void }) {
  const uid = useId();
  const { t } = useT();
  const E = t.epaper;
  const [date, setDate] = useState(edition?.date ?? dateIST());
  const [hiTitle, setHiTitle] = useState(edition?.hi.title ?? "");
  const [enTitle, setEnTitle] = useState(edition?.en.title ?? "");
  const [pdfUrl, setPdfUrl] = useState(edition?.pdfUrl ?? "");
  const [pages, setPages] = useState(edition ? String(edition.pages) : "");
  const [errors, setErrors] = useState<Partial<Record<"date" | "pdf" | "pages", string>>>({});
  const [busy, setBusy] = useState(false);
  const published = !!edition?.publishedAt;

  const save = async (publish: boolean) => {
    const e: typeof errors = {};
    // up to tomorrow: the next morning's edition is often uploaded the night before
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < "2000-01-01" || date > dateIST(1)) e.date = t.errors.invalid_date;
    if (!pdfUrl) e.pdf = E.noPdf;
    const n = Number(pages);
    if (!Number.isInteger(n) || n < 1 || n > 200) e.pages = E.pagesInvalid;
    else if (state.epapers.some((x) => x.date === date && x.id !== edition?.id)) e.date = t.errors.edition_taken;
    setErrors(e);
    if (Object.keys(e).length) return;
    const draft: EpaperDraft = { date, pdfUrl, pages: n, hi: { title: hiTitle.trim() }, en: { title: enTitle.trim() } };
    setBusy(true);
    const ok = await run(async () => {
      const id = await backend.saveEpaper(edition?.id ?? null, draft);
      if (publish) await backend.setEpaperStatus(id, "published");
    }, publish ? E.published : E.saved);
    setBusy(false);
    if (ok) onDone();
  };

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void save(false);
      }}
    >
      <div className="grid gap-5 md:grid-cols-[1fr_12rem]">
        <div className="flex flex-col gap-4">
          <Field label={E.date} htmlFor={`${uid}-date`} hint={E.dateHint} required error={errors.date}>
            <Input id={`${uid}-date`} type="date" lang="en" value={date} disabled={published} onChange={(e) => setDate(e.target.value)} aria-invalid={!!errors.date} />
          </Field>
          <Field label={E.titleHi} htmlFor={`${uid}-hi`}>
            <Input id={`${uid}-hi`} lang="hi" maxLength={150} value={hiTitle} placeholder={E.titlePlaceholder} onChange={(e) => setHiTitle(e.target.value)} />
          </Field>
          <Field label={E.titleEn} htmlFor={`${uid}-en`}>
            <Input id={`${uid}-en`} lang="en" maxLength={150} value={enTitle} onChange={(e) => setEnTitle(e.target.value)} />
          </Field>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-navy-900">
              {E.pdf} <span className="text-flame-600">*</span>
            </span>
            <UploadButton
              only="pdf"
              label={pdfUrl ? E.replacePdf : E.uploadPdf}
              onUploaded={(m) => {
                setPdfUrl(m.url);
                if (m.pages) setPages(String(m.pages));
                setErrors((x) => ({ ...x, pdf: undefined }));
              }}
            />
            {errors.pdf && (
              <p className="text-xs font-semibold text-flame-700" role="alert">
                {errors.pdf}
              </p>
            )}
            <p className="text-xs text-silver-600">{E.pdfHint}</p>
            {pdfUrl && (
              <a href={pdfUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-1 self-start text-sm font-semibold text-electric-700 hover:underline">
                <ExternalLink className="size-3.5" aria-hidden="true" /> {E.openPdf}
              </a>
            )}
          </div>
          <Field label={E.pages} htmlFor={`${uid}-pages`} hint={E.pagesHint} required error={errors.pages}>
            <Input id={`${uid}-pages`} lang="en" inputMode="numeric" className="max-w-32" value={pages} onChange={(e) => setPages(e.target.value.replace(/\D/g, ""))} aria-invalid={!!errors.pages} />
          </Field>
        </div>
        <div className="flex flex-col items-center gap-2">
          {pdfUrl ? <Cover url={pdfUrl} className="aspect-[1/1.414] w-44" /> : <div className="grid aspect-[1/1.414] w-44 place-items-center rounded-md border border-dashed border-silver-300 text-silver-400"><Newspaper className="size-8" aria-hidden="true" /></div>}
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-silver-100 pt-4">
        <Button type="button" variant="outline" onClick={onDone}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="secondary" disabled={busy}>
          {E.saveDraft}
        </Button>
        {edition?.status !== "published" && (
          <Button type="button" disabled={busy} onClick={() => void save(true)}>
            {E.savePublish}
          </Button>
        )}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ screen */

export function EpaperScreen() {
  const { t, fmtDate } = useT();
  const E = t.epaper;
  const [editing, setEditing] = useState<{ edition?: AdminEpaper } | null>(null);
  const [removing, setRemoving] = useState<AdminEpaper | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <RequirePermission permission="media.manage">
      {({ state, user }) => {
        const items = [...state.epapers].sort((a, b) => b.date.localeCompare(a.date));
        return (
          <>
            <PageHeader
              title={E.title}
              description={E.intro}
              actions={
                <Button onClick={() => setEditing({})}>
                  <Plus aria-hidden="true" /> {E.newEdition}
                </Button>
              }
            />
            {isDemo ? <Notice className="mb-5">{E.demoNotice}</Notice> : <Notice tone="warn" className="mb-5">{E.cloudinaryNote}</Notice>}

            {items.length === 0 ? (
              <EmptyState title={E.empty}>{E.emptyHint}</EmptyState>
            ) : (
              <ul className="flex flex-col divide-y divide-silver-200 rounded-lg border border-silver-200 bg-white">
                {items.map((ep) => (
                  <li key={ep.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center" data-testid="epaper-row">
                    <Cover url={ep.pdfUrl} className="h-20 w-14 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-navy-950">
                        <span className="font-english tabular-nums">{ep.date}</span>
                        {ep.hi.title && <span lang="hi"> · {ep.hi.title}</span>}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-silver-600">
                        <StatusPill tone={statusTone[ep.status]}>{t.videos.status[ep.status]}</StatusPill>
                        <span>{E.pageCount(ep.pages)}</span>
                        <span>
                          {E.by}: {userName(state, ep.authorId, t)} · {fmtDate(ep.updatedAt)}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ep.status === "published" && !isDemo && (
                        <Button size="sm" variant="ghost" href={`/epaper/${ep.date}`} target="_blank" rel="noopener">
                          <ExternalLink aria-hidden="true" /> {E.view}
                        </Button>
                      )}
                      <Button size="sm" variant="outline" onClick={() => setEditing({ edition: ep })}>
                        <Pencil aria-hidden="true" /> {E.edit}
                      </Button>
                      {ep.status === "published" ? (
                        <>
                          <Button size="sm" variant="outline" onClick={() => run(() => backend.setEpaperStatus(ep.id, "draft"), E.unpublished)}>
                            {E.unpublish}
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => run(() => backend.setEpaperStatus(ep.id, "archived"), E.archived)}>
                            {E.archive}
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" onClick={() => run(() => backend.setEpaperStatus(ep.id, "published"), E.published)}>
                          <Upload aria-hidden="true" /> {E.publish}
                        </Button>
                      )}
                      {(!ep.publishedAt || can(user, "articles.delete")) && (
                        <Button size="sm" variant="ghost" className="text-flame-700" aria-label={`${E.remove}: ${ep.date}`} onClick={() => setRemoving(ep)}>
                          <Trash2 aria-hidden="true" />
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <Modal open={!!editing} onClose={() => setEditing(null)} wide title={editing?.edition ? E.editTitle : E.newEdition}>
              {editing && <EpaperForm key={editing.edition?.id ?? "new"} edition={editing.edition} state={state} onDone={() => setEditing(null)} />}
            </Modal>

            <Modal open={!!removing} onClose={() => setRemoving(null)} title={E.removeTitle}>
              <p className="text-silver-700">{removing && E.removeBody(removing.date)}</p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setRemoving(null)}>
                  {t.common.cancel}
                </Button>
                <Button
                  disabled={busy}
                  onClick={async () => {
                    if (!removing) return;
                    setBusy(true);
                    const ok = await run(() => backend.deleteEpaper(removing.id), E.removed);
                    setBusy(false);
                    if (ok) setRemoving(null);
                  }}
                >
                  {E.remove}
                </Button>
              </div>
            </Modal>
          </>
        );
      }}
    </RequirePermission>
  );
}
