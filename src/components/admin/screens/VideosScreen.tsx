"use client";

import { Clapperboard, ExternalLink, Pencil, Plus, Trash2, Upload, Video } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SHORT_MAX_SEC, type VideoDraft } from "@/lib/admin/backend";
import { can } from "@/lib/admin/permissions";
import { backend, isDemo } from "@/lib/admin/store";
import { videoPoster } from "@/lib/media/cloudinary";
import { cn } from "@/lib/utils";
import { youTubeId, youTubeThumbnail } from "@/lib/video";
import type { AdminState, AdminVideo, VideoFormat, VideoStatus } from "@/types/admin";
import { userName } from "../common";
import { MediaThumb, UploadButton } from "../editor/media";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { EmptyState, Field, Input, Modal, Notice, PageHeader, Select, StatusPill, Textarea, run } from "../ui";

/* ------------------------------------------------------------------ helpers */

/** 75 → "1:15", 3725 → "1:02:05" */
export function formatDuration(sec?: number) {
  if (!sec) return "";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${m}:${String(s).padStart(2, "0")}`;
}

/** "4:35" / "1:02:05" / "95" → seconds; "" → undefined; invalid → NaN */
export function parseDuration(text: string): number | undefined {
  const v = text.trim();
  if (!v) return undefined;
  if (!/^\d{1,3}(:\d{1,2}){0,2}$/.test(v)) return NaN;
  const parts = v.split(":").map(Number);
  if (parts.slice(1).some((p) => p > 59)) return NaN;
  const sec = parts.reduce((acc, p) => acc * 60 + p, 0);
  return sec >= 1 && sec <= 36000 ? sec : NaN;
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

/** Slug from the English title, else "<format>-<time>"; made unique against the list. */
function autoSlug(format: VideoFormat, enTitle: string, taken: (s: string) => boolean) {
  const stamp = Date.now().toString(36);
  const base = slugify(enTitle) || `${format}-${stamp}`;
  return taken(base) ? `${base}-${stamp.slice(-4)}` : base;
}

const statusTone: Record<VideoStatus, "neutral" | "good" | "bad"> = { draft: "neutral", published: "good", archived: "bad" };

const sitePath = (v: AdminVideo) => (v.format === "short" ? `/shorts?v=${v.slug}` : `/videos/${v.slug}`);

/* ------------------------------------------------------------------ form */

interface FormState {
  format: VideoFormat;
  hiTitle: string;
  hiDesc: string;
  enTitle: string;
  enDesc: string;
  category: string;
  slug: string;
  source: "upload" | "youtube";
  url: string;
  youtube: string;
  customPoster: string;
  duration: string;
  vertical: boolean | null;
}

function initialForm(v: AdminVideo | undefined, format: VideoFormat, state: AdminState): FormState {
  const auto = v?.source === "upload" ? videoPoster(v.url) : null;
  return {
    format: v?.format ?? format,
    hiTitle: v?.hi.title ?? "",
    hiDesc: v?.hi.description ?? "",
    enTitle: v?.en?.title ?? "",
    enDesc: v?.en?.description ?? "",
    category: v?.category ?? state.categories[0]?.slug ?? "madhya-pradesh",
    slug: v?.slug ?? "",
    source: v?.source ?? "upload",
    url: v?.source === "upload" ? v.url : "",
    youtube: v?.source === "youtube" ? v.url : "",
    customPoster: v?.poster && v.poster !== auto ? v.poster : "",
    duration: formatDuration(v?.durationSec),
    vertical: null,
  };
}

function VideoForm({ video, format, state, onDone }: { video?: AdminVideo; format: VideoFormat; state: AdminState; onDone: () => void }) {
  const uid = useId();
  const { t, lang } = useT();
  const V = t.videos;
  const [f, setF] = useState<FormState>(() => initialForm(video, format, state));
  const [errors, setErrors] = useState<Partial<Record<"title" | "video" | "duration", string>>>({});
  const [busy, setBusy] = useState(false);
  const set = (patch: Partial<FormState>) => setF((x) => ({ ...x, ...patch }));

  const ytId = f.source === "youtube" ? youTubeId(f.youtube.trim()) : null;
  const videoUrl = f.source === "upload" ? f.url : f.youtube.trim();
  const autoPoster = f.source === "upload" ? (f.url ? videoPoster(f.url) : null) : ytId ? youTubeThumbnail(ytId) : null;
  const posterPreview = f.customPoster || autoPoster;
  const published = !!video?.publishedAt;

  const save = async (publish: boolean) => {
    const e: typeof errors = {};
    if (!f.hiTitle.trim()) e.title = t.errors.title_required;
    if (!videoUrl || (f.source === "youtube" && !ytId)) e.video = f.source === "youtube" && f.youtube.trim() ? t.errors.invalid_url : V.noVideo;
    const sec = parseDuration(f.duration);
    if (Number.isNaN(sec)) e.duration = V.durationInvalid;
    else if (f.format === "short" && (sec ?? 0) > SHORT_MAX_SEC) e.duration = V.shortTooLong;
    setErrors(e);
    if (Object.keys(e).length) return;

    const slug = f.slug.trim() || autoSlug(f.format, f.enTitle, (s) => state.videos.some((v) => v.slug === s && v.id !== video?.id));
    const draft: VideoDraft = {
      slug,
      format: f.format,
      category: f.category,
      source: f.source,
      url: videoUrl,
      // uploaded videos keep Cloudinary's poster so the website has one without extra work
      poster: f.customPoster || (f.source === "upload" ? (videoPoster(f.url) ?? undefined) : undefined),
      durationSec: sec,
      hi: { title: f.hiTitle.trim(), description: f.hiDesc.trim() },
      en: f.enTitle.trim() ? { title: f.enTitle.trim(), description: f.enDesc.trim() } : undefined,
    };
    setBusy(true);
    const ok = await run(async () => {
      const id = await backend.saveVideo(video?.id ?? null, draft);
      if (publish) await backend.setVideoStatus(id, "published");
    }, publish ? V.published : V.saved);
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
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1.5 text-sm font-semibold text-navy-900">{V.format}</legend>
        {(["video", "short"] as const).map((k) => (
          <label
            key={k}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm",
              f.format === k ? "border-navy-800 bg-navy-50 font-semibold" : "border-silver-300",
            )}
          >
            <input type="radio" name={`${uid}-format`} checked={f.format === k} onChange={() => set({ format: k })} className="accent-flame-600" />
            {k === "video" ? V.formatVideo : V.formatShort}
          </label>
        ))}
      </fieldset>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <Field label={V.titleHi} htmlFor={`${uid}-hit`} required error={errors.title}>
            <Input id={`${uid}-hit`} lang="hi" value={f.hiTitle} maxLength={150} onChange={(e) => set({ hiTitle: e.target.value })} aria-invalid={!!errors.title} />
          </Field>
          <Field label={V.descHi} htmlFor={`${uid}-hid`}>
            <Textarea id={`${uid}-hid`} lang="hi" rows={3} maxLength={2000} value={f.hiDesc} onChange={(e) => set({ hiDesc: e.target.value })} />
          </Field>
          <Field label={V.titleEn} htmlFor={`${uid}-ent`} hint={V.enHint}>
            <Input id={`${uid}-ent`} lang="en" value={f.enTitle} maxLength={150} onChange={(e) => set({ enTitle: e.target.value })} />
          </Field>
          {f.enTitle.trim() && (
            <Field label={V.descEn} htmlFor={`${uid}-end`}>
              <Textarea id={`${uid}-end`} lang="en" rows={2} maxLength={2000} value={f.enDesc} onChange={(e) => set({ enDesc: e.target.value })} />
            </Field>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={V.category} htmlFor={`${uid}-cat`}>
              <Select id={`${uid}-cat`} value={f.category} onChange={(e) => set({ category: e.target.value })}>
                {state.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c[lang]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={V.duration} htmlFor={`${uid}-dur`} hint={V.durationHint} error={errors.duration}>
              <Input id={`${uid}-dur`} lang="en" inputMode="numeric" placeholder="4:35" value={f.duration} onChange={(e) => set({ duration: e.target.value })} aria-invalid={!!errors.duration} />
            </Field>
          </div>
          <Field label={V.slug} htmlFor={`${uid}-slug`} hint={V.slugHint}>
            <Input id={`${uid}-slug`} lang="en" value={f.slug} disabled={published} onChange={(e) => set({ slug: e.target.value.toLowerCase() })} placeholder="bhopal-metro-trial" />
          </Field>
        </div>

        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1.5 text-sm font-semibold text-navy-900">{V.source}</legend>
            <div className="flex gap-2" role="radiogroup">
              {(["upload", "youtube"] as const).map((k) => (
                <label
                  key={k}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm",
                    f.source === k ? "border-navy-800 bg-navy-50 font-semibold" : "border-silver-300",
                  )}
                >
                  <input type="radio" name={`${uid}-src`} checked={f.source === k} onChange={() => set({ source: k })} className="accent-flame-600" />
                  {k === "upload" ? V.sourceUpload : V.sourceYoutube}
                </label>
              ))}
            </div>
            {f.source === "upload" ? (
              <div className="flex flex-col gap-2">
                <UploadButton
                  only="video"
                  label={f.url ? V.replaceVideo : V.uploadVideo}
                  onUploaded={(m) => {
                    set({
                      url: m.url,
                      duration: m.duration ? formatDuration(Math.max(1, Math.round(m.duration))) : f.duration,
                      vertical: m.width && m.height ? m.height > m.width : null,
                    });
                    setErrors((x) => ({ ...x, video: undefined }));
                  }}
                />
                {errors.video && (
                  <p className="text-xs font-semibold text-flame-700" role="alert">
                    {errors.video}
                  </p>
                )}
              </div>
            ) : (
              <Field label={V.youtubeLink} htmlFor={`${uid}-yt`} error={errors.video}>
                <Input
                  id={`${uid}-yt`}
                  lang="en"
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=…"
                  value={f.youtube}
                  onChange={(e) => set({ youtube: e.target.value })}
                  aria-invalid={!!errors.video}
                />
              </Field>
            )}
            {f.format === "short" && f.source === "upload" && f.vertical === false && <Notice tone="warn">{V.notVertical}</Notice>}
          </fieldset>

          {videoUrl && (f.source === "upload" || ytId) && (
            <div className={cn("overflow-hidden rounded-md bg-ink", f.format === "short" ? "mx-auto aspect-9/16 w-44" : "aspect-video w-full")}>
              {f.source === "upload" ? (
                <video src={f.url} poster={posterPreview ?? undefined} controls playsInline preload="metadata" className="size-full object-contain" data-testid="video-preview" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- YouTube poster preview
                <img src={posterPreview ?? ""} alt="" className="size-full object-cover" />
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-sm font-semibold text-navy-900">{V.poster}</span>
            <div className="flex items-start gap-3">
              {posterPreview ? (
                // eslint-disable-next-line @next/next/no-img-element -- preview of any host
                <img src={posterPreview} alt="" className={cn("shrink-0 rounded-md bg-silver-100 object-cover", f.format === "short" ? "h-28 w-16" : "h-16 w-28")} />
              ) : (
                <div className={cn("grid shrink-0 place-items-center rounded-md bg-silver-100", f.format === "short" ? "h-28 w-16" : "h-16 w-28")}>
                  <Video className="size-6 text-silver-400" aria-hidden="true" />
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <UploadButton only="image" label={V.posterUpload} onUploaded={(m) => set({ customPoster: m.url })} />
                {f.customPoster && (
                  <Button type="button" size="sm" variant="ghost" onClick={() => set({ customPoster: "" })}>
                    {V.posterRemove}
                  </Button>
                )}
              </div>
            </div>
            <p className="text-xs text-silver-600">{V.posterHint}</p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-end gap-2 border-t border-silver-100 pt-4">
        <Button type="button" variant="outline" onClick={onDone}>
          {t.common.cancel}
        </Button>
        <Button type="submit" variant="secondary" disabled={busy}>
          {V.saveDraft}
        </Button>
        {video?.status !== "published" && (
          <Button type="button" disabled={busy} onClick={() => void save(true)}>
            {V.savePublish}
          </Button>
        )}
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ screen */

export function VideosScreen() {
  const { t, lang, fmtDate } = useT();
  const V = t.videos;
  const [tab, setTab] = useState<VideoFormat>("video");
  const [editing, setEditing] = useState<{ video?: AdminVideo; format: VideoFormat } | null>(null);
  const [removing, setRemoving] = useState<AdminVideo | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <RequirePermission permission="media.manage">
      {({ state, user }) => {
        const items = state.videos.filter((v) => v.format === tab).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        const catName = (slug: string) => state.categories.find((c) => c.slug === slug)?.[lang] ?? slug;
        const count = (f: VideoFormat) => state.videos.filter((v) => v.format === f).length;
        return (
          <>
            <PageHeader
              title={V.title}
              description={V.intro}
              actions={
                <div className="flex flex-wrap gap-2">
                  <Button onClick={() => setEditing({ format: "video" })}>
                    <Plus aria-hidden="true" /> {V.newVideo}
                  </Button>
                  <Button variant="secondary" onClick={() => setEditing({ format: "short" })}>
                    <Clapperboard aria-hidden="true" /> {V.newShort}
                  </Button>
                </div>
              }
            />
            {isDemo && <Notice className="mb-5">{V.demoNotice}</Notice>}

            <div className="mb-4 flex gap-1.5" role="tablist" aria-label={V.format}>
              {(
                [
                  ["video", V.tabVideos],
                  ["short", V.tabShorts],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                    tab === key ? "border-navy-800 bg-navy-800 text-white" : "border-silver-300 bg-white text-navy-800",
                  )}
                >
                  {label} ({count(key)})
                </button>
              ))}
            </div>

            {items.length === 0 ? (
              <EmptyState title={V.empty}>{V.emptyHint}</EmptyState>
            ) : (
              <ul className="flex flex-col divide-y divide-silver-200 rounded-lg border border-silver-200 bg-white">
                {items.map((v) => {
                  const enTitle = lang === "en" && v.en?.title;
                  return (
                    <li key={v.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center" data-testid="video-row">
                      <MediaThumb
                        item={{ type: "video", source: v.source, url: v.url, thumbnail: v.poster }}
                        className={cn("shrink-0", v.format === "short" ? "h-24 w-14" : "h-16 w-28")}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-navy-950" lang={enTitle ? "en" : "hi"}>
                          {enTitle || v.hi.title}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-silver-600">
                          <StatusPill tone={statusTone[v.status]}>{V.status[v.status]}</StatusPill>
                          <span>{catName(v.category)}</span>
                          {v.durationSec ? <span className="font-english tabular-nums">{formatDuration(v.durationSec)}</span> : null}
                          <span>{v.source === "youtube" ? "YouTube" : "Cloudinary"}</span>
                          <span>
                            {V.by}: {userName(state, v.authorId, t)} · {fmtDate(v.updatedAt)}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {v.status === "published" && !isDemo && (
                          <Button size="sm" variant="ghost" href={sitePath(v)} target="_blank" rel="noopener">
                            <ExternalLink aria-hidden="true" /> {V.view}
                          </Button>
                        )}
                        <Button size="sm" variant="outline" onClick={() => setEditing({ video: v, format: v.format })}>
                          <Pencil aria-hidden="true" /> {V.edit}
                        </Button>
                        {v.status === "published" ? (
                          <>
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => backend.setVideoStatus(v.id, "draft"), V.unpublished)}>
                              {V.unpublish}
                            </Button>
                            <Button size="sm" variant="outline" disabled={busy} onClick={() => run(() => backend.setVideoStatus(v.id, "archived"), V.archived)}>
                              {V.archive}
                            </Button>
                          </>
                        ) : (
                          <Button size="sm" disabled={busy} onClick={() => run(() => backend.setVideoStatus(v.id, "published"), V.published)}>
                            <Upload aria-hidden="true" /> {V.publish}
                          </Button>
                        )}
                        {(!v.publishedAt || can(user, "articles.delete")) && (
                          <Button size="sm" variant="ghost" className="text-flame-700" aria-label={`${V.remove}: ${v.hi.title}`} onClick={() => setRemoving(v)}>
                            <Trash2 aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <Modal
              open={!!editing}
              onClose={() => setEditing(null)}
              wide
              title={editing?.video ? V.editTitle : editing?.format === "short" ? V.newShort : V.newVideo}
            >
              {editing && (
                <VideoForm
                  key={editing.video?.id ?? `new-${editing.format}`}
                  video={editing.video}
                  format={editing.format}
                  state={state}
                  onDone={() => {
                    if (editing.format !== tab && !editing.video) setTab(editing.format);
                    setEditing(null);
                  }}
                />
              )}
            </Modal>

            <Modal open={!!removing} onClose={() => setRemoving(null)} title={V.removeTitle}>
              <p className="text-silver-700">{removing && V.removeBody(removing.hi.title)}</p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setRemoving(null)}>
                  {t.common.cancel}
                </Button>
                <Button
                  disabled={busy}
                  onClick={async () => {
                    if (!removing) return;
                    setBusy(true);
                    const ok = await run(() => backend.deleteVideo(removing.id), V.removed);
                    setBusy(false);
                    if (ok) setRemoving(null);
                  }}
                >
                  {V.remove}
                </Button>
              </div>
            </Modal>
          </>
        );
      }}
    </RequirePermission>
  );
}
