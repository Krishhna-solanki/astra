"use client";

import { Archive, ArrowLeft, Eye, MessageSquareWarning, Save, Send, Trash2, Upload, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { can, canEditArticle, canSendNews, canViewArticle, canWriteNews } from "@/lib/admin/permissions";
import { backend, type ArticleDraft } from "@/lib/admin/store";
import { isCategorySlug } from "@/lib/routes";
import { cn } from "@/lib/utils";
import type { AdminArticle, AdminState, AdminUser, ArticleTranslation } from "@/types/admin";
import { ArticleStatusPill, userName } from "../common";
import { useT } from "../i18n";
import { AccessDenied, LoadingBlock, RequireUser } from "../session";
import { EmptyState, Field, Input, Modal, Notice, Panel, Select, Textarea, run, toast } from "../ui";
import { ArticlePreview } from "./ArticlePreview";
import { MediaManager } from "./media";
import { htmlText, RichTextEditor } from "./RichText";

const blankT = (): ArticleTranslation => ({ title: "", subtitle: "", excerpt: "", bodyHtml: "" });
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TITLE_MAX = 150;
const MIN_BODY = 40;

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** URL for a story without one: from the English headline, else category + time. */
function autoSlug(d: ArticleDraft, taken: (slug: string) => boolean) {
  const stamp = Date.now().toString(36);
  const base = slugify(d.en?.title ?? "") || `${d.category}-${stamp}`;
  return taken(base) ? `${base}-${stamp.slice(-4)}` : base;
}

function parseTags(input: string) {
  return [...new Set(input.split(/[,،\n]/).map((t) => t.trim().replace(/^#/, "")).filter(Boolean))].slice(0, 10);
}

export function ArticleEditorScreen({ id }: { id?: string }) {
  const { t } = useT();
  return (
    <RequireUser>
      {({ state, user }) => {
        if (!id) {
          if (!canWriteNews(user)) return <AccessDenied>{t.editor.needActive}</AccessDenied>;
          return <EditorForm key="new" state={state} user={user} />;
        }
        const article = state.articles.find((a) => a.id === id);
        if (!article) {
          return (
            <EmptyState title={t.editor.notFound}>
              {t.editor.notFoundBody}{" "}
              <Link href="/admin/articles" className="font-semibold text-electric-600 underline">
                {t.nav.articles}
              </Link>
            </EmptyState>
          );
        }
        if (!canViewArticle(user, article)) return <AccessDenied>{t.editor.othersStory}</AccessDenied>;
        return <FullArticle state={state} user={user} summary={article} />;
      }}
    </RequireUser>
  );
}

/**
 * The database list holds headlines only; fetch the full story (body, media)
 * before editing. Keeps showing the last loaded copy while a newer one loads.
 */
function FullArticle({ state, user, summary }: { state: AdminState; user: AdminUser; summary: AdminArticle }) {
  const needsLoad = summary.bodyLoaded === false;
  const version = `${summary.id}:${summary.updatedAt}:${summary.status}`;
  const [loaded, setLoaded] = useState<{ version: string; article: AdminArticle } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!needsLoad) return;
    let live = true;
    backend.loadArticle(summary.id).then(
      (a) => {
        if (live && a) setLoaded({ version, article: a });
        else if (live) setFailed(true);
      },
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, [needsLoad, summary.id, version]);

  const { t } = useT();
  const article = needsLoad ? (loaded && loaded.article.id === summary.id ? loaded.article : null) : summary;
  if (!article) return failed ? <EmptyState title={t.editor.notFound}>{t.errors.network}</EmptyState> : <LoadingBlock />;
  // Remount when the story moves to another stage (another tab, a review action).
  return <EditorForm key={`${article.id}:${article.status}`} state={state} user={user} article={article} />;
}

type Errors = Partial<Record<"hiTitle" | "hiBody" | "enTitle" | "enBody" | "slug", string>>;

function EditorForm({ state, user, article }: { state: AdminState; user: AdminUser; article?: AdminArticle }) {
  const router = useRouter();
  const uid = useId();
  const { t, lang: uiLang, fmtDateTime } = useT();
  const E = t.editor;
  const isNew = !article;
  const editable = isNew || canEditArticle(user, article);
  const publisher = can(user, "articles.publish");
  const canSend = canSendNews(user);
  const firstCategory = state.categories.find((c) => c.visible)?.slug ?? "madhya-pradesh";

  const [draft, setDraft] = useState<ArticleDraft>(() => ({
    slug: article?.slug ?? "",
    category: article?.category ?? firstCategory,
    hi: article?.hi ?? blankT(),
    en: article?.en,
    tags: article?.tags ?? [],
    media: article?.media ?? [],
    coverMediaId: article?.coverMediaId,
    flags: article?.flags ?? { breaking: false, exclusive: false },
  }));
  const [enOn, setEnOn] = useState(!!article?.en);
  // Language of the story text being edited (separate from the panel language).
  const [edLang, setEdLang] = useState<"hi" | "en">("hi");
  const [tagsInput, setTagsInput] = useState((article?.tags ?? []).join(", "));
  const [errors, setErrors] = useState<Errors>({});
  const [preview, setPreview] = useState(false);
  const [noteFor, setNoteFor] = useState<null | "changes" | "reject">(null);
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState<null | "delete" | "archive">(null);
  const [busy, setBusy] = useState(false);

  const current = (): ArticleDraft => ({ ...draft, en: enOn ? (draft.en ?? blankT()) : undefined, tags: parseTags(tagsInput) });
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(current()));
  const dirty = editable && JSON.stringify(current()) !== savedJson;

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const setTr = (l: "hi" | "en", patch: Partial<ArticleTranslation>) => {
    setDraft((d) => ({ ...d, [l]: { ...(d[l] ?? blankT()), ...patch } }));
    // Clear the message for the field being fixed.
    const key = `${l}${"title" in patch ? "Title" : "bodyHtml" in patch ? "Body" : ""}` as keyof Errors;
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate(strict: boolean): Errors {
    const e: Errors = {};
    const d = current();
    const hiTitle = d.hi.title.trim();
    if (!hiTitle) e.hiTitle = t.errors.title_required;
    else if (strict && hiTitle.length < 10) e.hiTitle = E.errTitleShort;
    if (strict && htmlText(d.hi.bodyHtml).trim().length < MIN_BODY) e.hiBody = E.errBody(MIN_BODY);
    if (d.en) {
      if (strict && d.en.title.trim().length < 10) e.enTitle = E.errEnTitle;
      if (strict && htmlText(d.en.bodyHtml).trim().length < MIN_BODY) e.enBody = E.errEnBody(MIN_BODY);
    }
    if (d.slug && !SLUG_RE.test(d.slug)) e.slug = E.errSlug;
    return e;
  }

  /** Validate, then write the draft. Returns the article id (new or existing). */
  async function persist(strict: boolean): Promise<string | null> {
    const found = validate(strict);
    setErrors(found);
    const keys = Object.keys(found);
    if (keys.length) {
      if (keys.every((k) => k.startsWith("en"))) setEdLang("en");
      else if (keys.some((k) => k.startsWith("hi"))) setEdLang("hi");
      toast(t.common.fixErrors, "bad");
      return null;
    }
    const d = current();
    if (!d.slug) d.slug = autoSlug(d, (s) => state.articles.some((a) => a.slug === s && a.id !== article?.id));
    let articleId = article?.id ?? "";
    const ok = await run(async () => {
      if (article) await backend.saveArticle(article.id, d);
      else articleId = await backend.createArticle(d);
    });
    if (!ok) return null;
    setDraft(d);
    setSavedJson(JSON.stringify(d));
    return articleId;
  }

  /** One action at a time (no double submits while the server works). */
  const guarded = (fn: () => Promise<void>) => async () => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const onSave = guarded(async () => {
    const savedId = await persist(false);
    if (!savedId) return;
    toast(article?.status === "published" ? E.updated : E.saved);
    if (isNew) router.replace(`/admin/articles/${savedId}`);
  });

  const onSubmit = guarded(async () => {
    const savedId = await persist(true);
    if (savedId && (await run(() => backend.submitArticle(savedId), E.submitted))) router.push("/admin/articles");
    else if (savedId && isNew) router.replace(`/admin/articles/${savedId}`);
  });

  const onPublish = guarded(async () => {
    const savedId = editable ? await persist(true) : article!.id;
    if (savedId && (await run(() => backend.publishArticle(savedId), E.publishedToast))) {
      if (isNew) router.replace(`/admin/articles/${savedId}`);
    }
  });

  const onReviewNote = guarded(async () => {
    if (!article || !noteFor || note.trim().length < 5) return;
    const ok = await run(
      () => (noteFor === "changes" ? backend.requestChanges(article.id, note) : backend.rejectArticle(article.id, note)),
      noteFor === "changes" ? E.sentBackToast : E.rejectedToast,
    );
    if (ok) {
      setNoteFor(null);
      setNote("");
    }
  });

  const onConfirm = guarded(async () => {
    if (!article) return;
    if (confirm === "delete") {
      if (await run(() => backend.deleteArticle(article.id), E.deletedToast)) router.push("/admin/articles");
    } else if (await run(() => backend.archiveArticle(article.id), E.archivedToast)) {
      setConfirm(null);
    }
  });

  const tr = (enOn && edLang === "en" ? draft.en : draft.hi) ?? blankT();
  const F = E.fields[edLang];
  const status = article?.status ?? "draft";
  const isOwn = !article || article.authorId === user.id;
  const reporterMode = !publisher;
  const bodyError = edLang === "hi" ? errors.hiBody : errors.enBody;
  const titleError = edLang === "hi" ? errors.hiTitle : errors.enTitle;

  return (
    <>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link href="/admin/articles" className="mb-1 inline-flex items-center gap-1 text-sm text-silver-600 hover:text-navy-900">
            <ArrowLeft className="size-4" aria-hidden="true" /> {E.list}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-headline text-2xl text-navy-950">{isNew ? E.newTitle : editable ? E.editTitle : E.viewTitle}</h1>
            <ArticleStatusPill status={status} />
            {dirty && <span className="text-sm font-semibold text-[#7a4b00]">{E.unsaved}</span>}
          </div>
          {article && (
            <p className="mt-1 text-sm text-silver-600">
              {E.meta(userName(state, article.authorId, t), fmtDateTime(article.createdAt), fmtDateTime(article.updatedAt))}
              {article.publishedAt && E.publishedAt(fmtDateTime(article.publishedAt))}
            </p>
          )}
        </div>
        <Button variant="outline" onClick={() => setPreview(true)}>
          <Eye aria-hidden="true" /> {E.preview}
        </Button>
      </div>

      {article?.reviewNote && (status === "changes_requested" || status === "rejected") && (
        <div
          className={cn(
            "mb-5 flex gap-3 rounded-lg border p-4",
            status === "rejected" ? "border-flame-200 bg-flame-50 text-flame-800" : "border-electric-500/25 bg-electric-500/5 text-navy-800",
          )}
        >
          <MessageSquareWarning className="size-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">{status === "rejected" ? E.rejectedNote : E.changesNote}</p>
            <p className="mt-0.5">{article.reviewNote}</p>
            <p className="mt-1 text-xs opacity-75">— {userName(state, article.reviewedBy, t)}</p>
          </div>
        </div>
      )}

      {!editable ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <Panel>
            <ArticlePreview state={state} lang="hi" t={article!.hi} category={article!.category} authorId={article!.authorId} media={article!.media} coverId={article!.coverMediaId} tags={article!.tags} flags={article!.flags} />
          </Panel>
          <Panel title={E.status}>
            <p className="text-sm text-silver-700">
              {status === "pending" ? E.roPending : status === "published" ? E.roPublished : status === "rejected" ? E.roRejected : E.roOther}
            </p>
          </Panel>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
          {/* ---------------- Main column ---------------- */}
          <div className="flex min-w-0 flex-col gap-5">
            <Panel>
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-md border border-silver-300 p-0.5" role="tablist" aria-label={E.language}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={edLang === "hi"}
                    onClick={() => setEdLang("hi")}
                    lang="hi"
                    className={cn("rounded px-4 py-1.5 text-sm font-semibold", edLang === "hi" ? "bg-navy-800 text-white" : "text-navy-800")}
                  >
                    हिंदी {(errors.hiTitle || errors.hiBody) && <span className="text-flame-400">●</span>}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={edLang === "en"}
                    disabled={!enOn}
                    onClick={() => setEdLang("en")}
                    lang="en"
                    className={cn("rounded px-4 py-1.5 font-english text-sm font-semibold disabled:opacity-40", edLang === "en" ? "bg-navy-800 text-white" : "text-navy-800")}
                  >
                    English {(errors.enTitle || errors.enBody) && <span className="text-flame-400">●</span>}
                  </button>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={enOn}
                    onChange={(e) => {
                      setEnOn(e.target.checked);
                      setEdLang(e.target.checked ? "en" : "hi");
                    }}
                    className="size-4 accent-navy-800"
                  />
                  {E.addEnglish}
                </label>
              </div>

              <div key={edLang} className="flex flex-col gap-5" lang={edLang}>
                <Field label={F.title} htmlFor={`${uid}-title`} required error={titleError} hint={`${tr.title.length}/${TITLE_MAX}`}>
                  <Textarea
                    id={`${uid}-title`}
                    value={tr.title}
                    maxLength={TITLE_MAX}
                    rows={2}
                    onChange={(e) => setTr(edLang, { title: e.target.value.replace(/\n/g, " ") })}
                    className="min-h-0 font-headline text-xl"
                    aria-invalid={!!titleError}
                  />
                </Field>
                <Field label={F.subtitle} htmlFor={`${uid}-sub`} hint={F.subtitleHint}>
                  <Input id={`${uid}-sub`} value={tr.subtitle} maxLength={220} onChange={(e) => setTr(edLang, { subtitle: e.target.value })} />
                </Field>
                <Field label={F.excerpt} htmlFor={`${uid}-ex`} hint={F.excerptHint}>
                  <Textarea id={`${uid}-ex`} value={tr.excerpt} maxLength={300} rows={2} onChange={(e) => setTr(edLang, { excerpt: e.target.value })} className="min-h-0" />
                </Field>
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold text-navy-900">
                    {F.body}{" "}
                    <span className="text-flame-600" aria-hidden="true">
                      *
                    </span>
                  </span>
                  <RichTextEditor
                    key={edLang}
                    lang={edLang}
                    label={F.body}
                    value={tr.bodyHtml}
                    onChange={(html) => setTr(edLang, { bodyHtml: html })}
                    placeholder={F.bodyPlaceholder}
                    invalid={!!bodyError}
                  />
                  {bodyError && (
                    <p className="text-xs font-semibold text-flame-700" role="alert">
                      {bodyError}
                    </p>
                  )}
                </div>
              </div>
            </Panel>

            <Panel title={E.mediaTitle(draft.media.length)}>
              <MediaManager
                media={draft.media}
                coverId={draft.coverMediaId}
                library={state.media}
                onChange={(media, coverMediaId) => setDraft((d) => ({ ...d, media, coverMediaId }))}
              />
            </Panel>
          </div>

          {/* ---------------- Sidebar ---------------- */}
          <div className="flex flex-col gap-5 lg:sticky lg:top-20 lg:self-start">
            <Panel title={reporterMode ? E.send : E.publishing}>
              <div className="flex flex-col gap-2">
                {reporterMode ? (
                  <>
                    {!canSend && (
                      <Notice tone="warn" className="mb-1">
                        <p>{E.cardNeeded}</p>
                        <Link href="/admin/card" className="mt-1 inline-block font-semibold underline">
                          {E.getCard}
                        </Link>
                      </Notice>
                    )}
                    <Button onClick={onSubmit} disabled={!isOwn || !canSend || busy}>
                      <Send aria-hidden="true" /> {E.submit}
                    </Button>
                    <Button variant={canSend ? "outline" : "primary"} onClick={onSave} disabled={busy}>
                      <Save aria-hidden="true" /> {E.saveDraft}
                    </Button>
                    <p className="mt-1 text-xs text-silver-600">{E.submitHint}</p>
                  </>
                ) : (
                  <>
                    {status !== "published" && (
                      <Button onClick={onPublish} disabled={busy}>
                        <Upload aria-hidden="true" /> {status === "archived" ? E.republish : E.publish}
                      </Button>
                    )}
                    <Button variant={status === "published" ? "primary" : "outline"} onClick={onSave} disabled={busy}>
                      <Save aria-hidden="true" /> {status === "published" ? E.update : t.common.save}
                    </Button>
                    {article && status === "pending" && (
                      <div className="mt-2 grid grid-cols-2 gap-2 border-t border-silver-100 pt-3">
                        <Button variant="outline" size="sm" onClick={() => setNoteFor("changes")}>
                          <MessageSquareWarning aria-hidden="true" /> {E.askChanges}
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setNoteFor("reject")} className="text-flame-700">
                          <XCircle aria-hidden="true" /> {E.reject}
                        </Button>
                      </div>
                    )}
                    {article && status === "published" && (
                      <Button variant="ghost" size="sm" onClick={() => setConfirm("archive")}>
                        <Archive aria-hidden="true" /> {E.archive}
                      </Button>
                    )}
                  </>
                )}
                {article && (can(user, "articles.delete") || (isOwn && status === "draft")) && (
                  <Button variant="ghost" size="sm" onClick={() => setConfirm("delete")} className="text-flame-700">
                    <Trash2 aria-hidden="true" /> {E.delete}
                  </Button>
                )}
              </div>
            </Panel>

            <Panel title={E.details}>
              <div className="flex flex-col gap-4">
                <Field label={t.articles.category} htmlFor={`${uid}-cat`} required>
                  <Select
                    id={`${uid}-cat`}
                    value={draft.category}
                    onChange={(e) => isCategorySlug(e.target.value) && setDraft((d) => ({ ...d, category: e.target.value as typeof d.category }))}
                  >
                    {state.categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c[uiLang]}
                        {!c.visible && E.hidden}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={E.slug} htmlFor={`${uid}-slug`} error={errors.slug} hint={draft.slug ? `/news/${draft.slug}` : E.slugAuto}>
                  <Input
                    id={`${uid}-slug`}
                    lang="en"
                    value={draft.slug}
                    onChange={(e) => {
                      setDraft((d) => ({ ...d, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") }));
                      if (errors.slug) setErrors((er) => ({ ...er, slug: undefined }));
                    }}
                    placeholder="bhopal-metro-trial"
                    aria-invalid={!!errors.slug}
                    disabled={status === "published"}
                  />
                </Field>
                <Field label={E.tags} htmlFor={`${uid}-tags`} hint={E.tagsHint}>
                  <Input id={`${uid}-tags`} value={tagsInput} onChange={(e) => setTagsInput(e.target.value)} placeholder={E.tagsPlaceholder} />
                </Field>
                {publisher && (
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1 text-sm font-semibold text-navy-900">{E.special}</legend>
                    {(
                      [
                        ["breaking", E.flagBreaking],
                        ["exclusive", E.flagExclusive],
                      ] as const
                    ).map(([key, label]) => (
                      <label key={key} className="flex cursor-pointer items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={draft.flags[key]}
                          onChange={(e) => setDraft((d) => ({ ...d, flags: { ...d.flags, [key]: e.target.checked } }))}
                          className="size-4 accent-flame-600"
                        />
                        {label}
                      </label>
                    ))}
                  </fieldset>
                )}
              </div>
            </Panel>
          </div>
        </div>
      )}

      {/* ---------------- Dialogs ---------------- */}
      <Modal open={preview} onClose={() => setPreview(false)} title={E.previewTitle(edLang === "en" && enOn ? "English" : "हिंदी")} wide>
        {(() => {
          const d = current();
          const pl = edLang === "en" && d.en ? "en" : "hi";
          return (
            <ArticlePreview
              state={state}
              lang={pl}
              t={pl === "en" ? d.en! : d.hi}
              category={d.category}
              authorId={article?.authorId ?? user.id}
              media={d.media}
              coverId={d.coverMediaId}
              tags={d.tags}
              flags={d.flags}
            />
          );
        })()}
      </Modal>

      <Modal open={!!noteFor} onClose={() => setNoteFor(null)} title={noteFor === "reject" ? E.rejectTitle : E.changesTitle}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void onReviewNote();
          }}
        >
          <Field label={E.noteLabel} htmlFor={`${uid}-note`} required hint={E.noteHint}>
            <Textarea id={`${uid}-note`} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setNoteFor(null)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={note.trim().length < 5 || busy}>
              {noteFor === "reject" ? E.rejectCta : E.changesCta}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title={confirm === "delete" ? E.deleteTitle : E.archiveTitle}>
        <p className="text-silver-700">{confirm === "delete" ? E.deleteBody : E.archiveBody}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setConfirm(null)}>
            {t.common.cancel}
          </Button>
          <Button onClick={onConfirm} disabled={busy}>
            {confirm === "delete" ? E.delete : E.archiveCta}
          </Button>
        </div>
      </Modal>
    </>
  );
}
