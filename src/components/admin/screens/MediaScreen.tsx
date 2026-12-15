"use client";

import { Copy, ImagePlus, Trash2, Upload } from "lucide-react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { backend } from "@/lib/admin/store";
import { cn } from "@/lib/utils";
import type { LibraryMedia } from "@/types/admin";
import { userName } from "../common";
import { MediaThumb, resolveMediaUrl } from "../editor/media";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { EmptyState, Field, Input, Modal, Notice, PageHeader, Panel, run, toast } from "../ui";

const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"];

export function MediaScreen() {
  const uid = useId();
  const { t, fmtDate } = useT();
  const M = t.media;
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "image" | "video">("all");
  const [removing, setRemoving] = useState<LibraryMedia | null>(null);
  const [localPick, setLocalPick] = useState<{ name: string; size: number; type: string } | null>(null);

  const add = async () => {
    setError("");
    if (!title.trim()) return setError(M.nameRequired);
    setBusy(true);
    const result = await resolveMediaUrl(url, t);
    if ("error" in result) {
      setBusy(false);
      return setError(result.error);
    }
    const ok = await run(() => backend.addLibraryMedia({ type: result.type, source: result.source, url: result.url, title: title.trim() }), M.added);
    setBusy(false);
    if (ok) {
      setUrl("");
      setTitle("");
    }
  };

  return (
    <RequirePermission permission="media.manage">
      {({ state }) => {
        const items = state.media.filter((m) => filter === "all" || m.type === filter);
        return (
          <>
            <PageHeader title={M.pageTitle} description={M.pageIntro} />

            <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
              <div>
                <div className="mb-4 flex gap-1.5" role="tablist" aria-label={M.type}>
                  {(
                    [
                      ["all", M.all],
                      ["image", M.photos],
                      ["video", M.videos],
                    ] as const
                  ).map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={filter === key}
                      onClick={() => setFilter(key)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                        filter === key ? "border-navy-800 bg-navy-800 text-white" : "border-silver-300 bg-white text-navy-800",
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {items.length === 0 ? (
                  <EmptyState title={M.empty}>{M.emptyHint}</EmptyState>
                ) : (
                  <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    {items.map((m) => (
                      <li key={m.id} className="overflow-hidden rounded-lg border border-silver-200 bg-white shadow-xs">
                        <MediaThumb item={m} className="aspect-video w-full rounded-none" />
                        <div className="p-3">
                          <p className="line-clamp-2 text-sm font-semibold text-navy-950">{m.title}</p>
                          <p className="mt-0.5 text-xs text-silver-600">
                            {userName(state, m.addedBy, t)} · {fmtDate(m.addedAt)}
                          </p>
                          <div className="mt-2 flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={M.copyLink}
                              onClick={() =>
                                navigator.clipboard.writeText(m.url).then(
                                  () => toast(t.common.copied),
                                  () => toast(t.common.copyFailed, "bad"),
                                )
                              }
                            >
                              <Copy aria-hidden="true" />
                            </Button>
                            <Button size="sm" variant="ghost" className="text-flame-700" aria-label={M.remove} onClick={() => setRemoving(m)}>
                              <Trash2 aria-hidden="true" />
                            </Button>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex flex-col gap-5">
                <Panel title={M.byLink}>
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void add();
                    }}
                  >
                    <Field label={M.name} htmlFor={`${uid}-title`} required>
                      <Input id={`${uid}-title`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={M.namePlaceholder} />
                    </Field>
                    <Field label={M.link} htmlFor={`${uid}-url`} required hint={M.linkHint} error={error}>
                      <Input id={`${uid}-url`} type="url" lang="en" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" aria-invalid={!!error} />
                    </Field>
                    <Button type="submit" variant="secondary" disabled={busy || !url.trim()}>
                      <ImagePlus aria-hidden="true" /> {busy ? M.checkingLink : M.addToLibrary}
                    </Button>
                  </form>
                </Panel>

                <Panel title={M.upload}>
                  <label
                    htmlFor={`${uid}-file`}
                    className="flex cursor-pointer flex-col items-center gap-2 rounded-md border-2 border-dashed border-silver-300 px-4 py-6 text-center text-sm hover:border-navy-700"
                  >
                    <Upload className="size-7 text-silver-500" aria-hidden="true" />
                    <span className="font-semibold text-navy-900">{localPick ? localPick.name : t.register.chooseFile}</span>
                    <span className="text-silver-600">
                      {localPick ? `${(localPick.size / 1048576).toFixed(1)} MB · ${M.fileValid}` : M.uploadTypes}
                    </span>
                  </label>
                  <input
                    id={`${uid}-file`}
                    type="file"
                    className="sr-only"
                    accept={UPLOAD_TYPES.join(",")}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      if (!UPLOAD_TYPES.includes(f.type)) {
                        setLocalPick(null);
                        return toast(t.register.errFileType, "bad");
                      }
                      setLocalPick({ name: f.name, size: f.size, type: f.type });
                    }}
                  />
                  <Notice tone="warn" className="mt-3">
                    {M.uploadNotice}
                  </Notice>
                </Panel>
              </div>
            </div>

            <Modal open={!!removing} onClose={() => setRemoving(null)} title={M.removeTitle}>
              <p className="text-silver-700">
                {M.removeBody(removing?.title ?? "")}
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <Button variant="outline" onClick={() => setRemoving(null)}>
                  {t.common.cancel}
                </Button>
                <Button
                  onClick={async () => {
                    if (removing && (await run(() => backend.removeLibraryMedia(removing.id), M.removed))) setRemoving(null);
                  }}
                >
                  {M.remove}
                </Button>
              </div>
            </Modal>
          </>
        );
      }}
    </RequirePermission>
  );
}
