"use client";

import { ArrowDown, ArrowUp, Film, ImagePlus, Library, Play, Star, Trash2, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { youTubeId, youTubeThumbnail } from "@/lib/video";
import type { AdminDict } from "@/lib/admin/i18n";
import { ACCEPT, cldUrl, videoPoster, type UploadErrorCode, type UploadKind } from "@/lib/media/cloudinary";
import { UploadError, uploadFile, uploadStatus, type UploadedMedia } from "@/lib/media/upload";
import type { LibraryMedia } from "@/types/admin";
import type { MediaItem } from "@/types/article";
import { useT } from "../i18n";
import { Input, Modal } from "../ui";

/* ---------- Thumbnail for any media item (arbitrary hosts → plain <img>) ---------- */

export function MediaThumb({ item, className }: { item: Pick<MediaItem, "type" | "source" | "url" | "thumbnail">; className?: string }) {
  const yt = item.source === "youtube" ? youTubeId(item.url) : null;
  // Cloudinary files: fetch a small, compressed copy for thumbnails.
  const src =
    item.type === "image" ? cldUrl(item.url, { width: 480 }) : (videoPoster(item.url, 480) ?? item.thumbnail ?? (yt ? youTubeThumbnail(yt) : undefined));
  return (
    <div className={cn("relative overflow-hidden rounded bg-ink", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- editor previews of any host; the public site uses next/image
        <img src={src} alt="" loading="lazy" className="size-full object-cover" />
      ) : (
        <span className="flex size-full items-center justify-center text-white/60">
          <Film className="size-6" aria-hidden="true" />
        </span>
      )}
      {item.type === "video" && (
        <span className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <span className="flex size-8 items-center justify-center rounded-full bg-black/60 text-white">
            <Play className="size-4 fill-current" />
          </span>
        </span>
      )}
    </div>
  );
}

/* ---------- Turn a pasted link into a media item (and check it really loads) ---------- */

const VIDEO_EXT = /\.(mp4|webm|m4v|mov)(\?.*)?$/i;

export type ResolvedMedia = Pick<MediaItem, "type" | "source" | "url" | "thumbnail">;

function loadImage(url: string) {
  return new Promise<boolean>((resolve) => {
    const img = new window.Image();
    const timer = setTimeout(() => resolve(false), 12_000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img.naturalWidth > 0);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(false);
    };
    img.src = url;
  });
}

export async function resolveMediaUrl(raw: string, t: AdminDict): Promise<ResolvedMedia | { error: string }> {
  const value = raw.trim();
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { error: t.media.errUrl };
  }
  if (url.protocol !== "https:") return { error: t.media.errHttps };

  const yt = youTubeId(value);
  if (yt) return { type: "video", source: "youtube", url: value, thumbnail: youTubeThumbnail(yt) };
  if (VIDEO_EXT.test(url.pathname)) return { type: "video", source: "upload", url: value };
  if (await loadImage(value)) return { type: "image", source: "upload", url: value };
  return { error: t.media.errNotMedia };
}

/* ---------- Upload a file from phone/computer to Cloudinary ---------- */

export function uploadErrorText(t: AdminDict, err: unknown) {
  const E = t.media.uploadErrors;
  if (err instanceof UploadError) {
    if (err.code === "too_large") return E.too_large(err.detail ?? "");
    return E[err.code] ?? E.upload_failed;
  }
  return E.upload_failed;
}

/** Status of the upload service for this user: undefined while checking, null when ready. */
function useUploadStatus() {
  const [status, setStatus] = useState<UploadErrorCode | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void uploadStatus().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);
  return status;
}

export function UploadButton({
  onUploaded,
  only,
  label,
  disabled,
}: {
  onUploaded: (media: UploadedMedia, file: File) => void | Promise<void>;
  only?: UploadKind;
  label?: string;
  disabled?: boolean;
}) {
  const uid = useId();
  const { t } = useT();
  const M = t.media;
  const status = useUploadStatus();
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const off = status !== null;
  const accept = (only ? ACCEPT[only] : [...ACCEPT.image, ...ACCEPT.video]).join(",");

  const pick = async (file: File) => {
    setError("");
    setProgress(0);
    try {
      const media = await uploadFile(file, setProgress, only);
      await onUploaded(media, file);
    } catch (err) {
      setError(uploadErrorText(t, err));
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <input
        ref={input}
        id={`${uid}-file`}
        type="file"
        className="sr-only"
        accept={accept}
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void pick(file);
        }}
      />
      <Button
        size="sm"
        variant="outline"
        disabled={disabled || off || progress !== null}
        onClick={() => input.current?.click()}
        aria-describedby={off && status ? `${uid}-why` : undefined}
      >
        <Upload aria-hidden="true" /> {progress !== null ? M.uploading(progress) : (label ?? M.upload)}
      </Button>
      {progress !== null && (
        <div className="h-1.5 overflow-hidden rounded bg-silver-200" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label={M.uploading(progress)}>
          <div className="h-full bg-electric-500 transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      {off && status && (
        <p id={`${uid}-why`} className="text-xs text-silver-600">
          {M.uploadErrors[status]}
        </p>
      )}
      {error && (
        <p className="text-xs font-semibold text-flame-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/* ---------- Media manager for one article ---------- */

export function MediaManager({
  media,
  coverId,
  library,
  onChange,
  disabled,
}: {
  media: MediaItem[];
  coverId?: string;
  library: LibraryMedia[];
  onChange: (media: MediaItem[], coverId?: string) => void;
  disabled?: boolean;
}) {
  const uid = useId();
  const { t } = useT();
  const M = t.media;
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [libraryOpen, setLibraryOpen] = useState(false);

  // The database stores media ids as UUIDs.
  const newId = () => crypto.randomUUID();

  const add = (item: ResolvedMedia) => {
    if (media.some((m) => m.url === item.url)) {
      setError(M.duplicate);
      return;
    }
    const next: MediaItem = { ...item, id: newId(), order: media.length };
    onChange([...media, next], coverId ?? next.id);
  };

  const addUrl = async () => {
    setError("");
    setBusy(true);
    const result = await resolveMediaUrl(url, t);
    setBusy(false);
    if ("error" in result) return setError(result.error);
    add(result);
    setUrl("");
  };

  const patch = (id: string, p: Partial<MediaItem>) => onChange(media.map((m) => (m.id === id ? { ...m, ...p } : m)), coverId);
  const move = (i: number, d: -1 | 1) => {
    const next = [...media];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next, coverId);
  };
  const remove = (id: string) => {
    const next = media.filter((m) => m.id !== id);
    onChange(next, coverId === id ? next[0]?.id : coverId);
  };

  return (
    <div className="flex flex-col gap-4">
      {media.length > 0 && (
        <ul className="flex flex-col gap-3">
          {media.map((m, i) => (
            <li key={m.id} className={cn("rounded-md border p-3", coverId === m.id ? "border-gold-400 bg-gold-200/15" : "border-silver-200")}>
              <div className="flex gap-3">
                <MediaThumb item={m} className="aspect-video w-28 shrink-0" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-silver-600">
                    {m.type === "image" ? M.photo : m.source === "youtube" ? M.youtube : M.videoFile} {i + 1}
                    {coverId === m.id && <span className="ml-2 text-[#7a4b00]">{M.cover}</span>}
                  </p>
                  <p className="truncate text-xs text-silver-500" lang="en" title={m.url}>
                    {m.url}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <Button size="sm" variant="ghost" disabled={disabled || coverId === m.id} onClick={() => onChange(media, m.id)}>
                      <Star aria-hidden="true" /> {M.makeCover}
                    </Button>
                    <Button size="sm" variant="ghost" disabled={disabled || i === 0} onClick={() => move(i, -1)} aria-label={M.up}>
                      <ArrowUp aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" disabled={disabled || i === media.length - 1} onClick={() => move(i, 1)} aria-label={M.down}>
                      <ArrowDown aria-hidden="true" />
                    </Button>
                    <Button size="sm" variant="ghost" disabled={disabled} onClick={() => remove(m.id)} className="text-flame-700" aria-label={M.remove}>
                      <Trash2 aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <Input
                  placeholder={M.caption}
                  aria-label={M.captionOf(i + 1)}
                  value={m.caption ?? ""}
                  onChange={(e) => patch(m.id, { caption: e.target.value })}
                  disabled={disabled}
                />
                <Input
                  placeholder={M.credit}
                  aria-label={M.creditOf(i + 1)}
                  value={m.credit ?? ""}
                  onChange={(e) => patch(m.id, { credit: e.target.value })}
                  disabled={disabled}
                />
                {m.type === "image" && (
                  <Input
                    placeholder={M.alt}
                    aria-label={M.altOf(i + 1)}
                    value={m.alt ?? ""}
                    onChange={(e) => patch(m.id, { alt: e.target.value })}
                    disabled={disabled}
                    className="sm:col-span-2"
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {!disabled && (
        <div className="rounded-md border border-dashed border-silver-300 p-3">
          <label htmlFor={`${uid}-url`} className="text-sm font-semibold text-navy-900">
            {M.addLink}
          </label>
          <div className="mt-1.5 flex gap-2">
            <Input
              id={`${uid}-url`}
              type="url"
              lang="en"
              placeholder={M.linkPlaceholder}
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (url.trim()) void addUrl();
                }
              }}
              aria-invalid={!!error}
              aria-describedby={error ? `${uid}-err` : undefined}
            />
            <Button variant="secondary" onClick={addUrl} disabled={busy || !url.trim()}>
              <ImagePlus aria-hidden="true" /> {busy ? M.checking : M.add}
            </Button>
          </div>
          {error && (
            <p id={`${uid}-err`} className="mt-1.5 text-xs font-semibold text-flame-700" role="alert">
              {error}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => setLibraryOpen(true)} disabled={library.length === 0}>
              <Library aria-hidden="true" /> {M.fromLibrary}
            </Button>
          </div>
          <div className="mt-2 max-w-md">
            <UploadButton onUploaded={(m) => add({ type: m.type === "video" ? "video" : "image", source: m.source, url: m.url, thumbnail: m.thumbnail })} />
          </div>
          <p className="mt-2 text-xs text-silver-600">{M.uploadLimits}</p>
        </div>
      )}

      <Modal open={libraryOpen} onClose={() => setLibraryOpen(false)} title={M.library} wide>
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {library.map((item) => {
            const used = media.some((m) => m.url === item.url);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={used}
                  onClick={() => {
                    add({ type: item.type, source: item.source, url: item.url });
                    setLibraryOpen(false);
                  }}
                  className="group w-full text-left disabled:opacity-50"
                >
                  <MediaThumb item={item} className="aspect-video w-full ring-electric-500 group-hover:ring-2 group-focus-visible:ring-2" />
                  <span className="mt-1 line-clamp-2 block text-xs font-medium text-navy-900">{item.title}</span>
                  {used && <span className="text-xs text-silver-500">{M.alreadyAdded}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      </Modal>
    </div>
  );
}
