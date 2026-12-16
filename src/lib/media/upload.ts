"use client";

import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import { MAX_BYTES, RESOURCE_TYPE, kindOf, videoPoster, type SignedUpload, type UploadErrorCode, type UploadKind } from "./cloudinary";

/** Browser side of uploads: ask our server for a signature, then send the file straight to Cloudinary. */

export class UploadError extends Error {
  constructor(
    public code: UploadErrorCode | "file_type" | "too_large",
    public detail?: string,
  ) {
    super(code);
  }
}

export interface UploadedMedia {
  type: UploadKind;
  source: "upload";
  url: string;
  thumbnail?: string;
  width?: number;
  height?: number;
  /** Seconds (videos; reported by Cloudinary). */
  duration?: number;
  /** Page count (PDFs; reported by Cloudinary). */
  pages?: number;
  bytes: number;
}

async function callServer(body: object) {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (isSupabaseConfigured) {
    const { data } = await supabase().auth.getSession();
    if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`;
  }
  let res: Response;
  try {
    res = await fetch("/api/media/sign", { method: "POST", headers, body: JSON.stringify(body) });
  } catch {
    throw new UploadError("upload_failed");
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new UploadError((json.error as UploadErrorCode) ?? "upload_failed");
  return json;
}

let statusCache: Promise<UploadErrorCode | null> | null = null;

/** null when uploads work for this user, otherwise why not. Checked once per page load. */
export function uploadStatus(): Promise<UploadErrorCode | null> {
  statusCache ??= callServer({ action: "status" }).then(
    (r: { enabled?: boolean; error?: UploadErrorCode }) => {
      if (r.enabled) return null;
      statusCache = null; // ask again next time (e.g. after login)
      return r.error ?? "upload_failed";
    },
    (e: unknown) => {
      statusCache = null; // allow a retry later (e.g. after login)
      return e instanceof UploadError ? (e.code as UploadErrorCode) : "upload_failed";
    },
  );
  return statusCache;
}

/** Check type and size before anything is sent. */
export function checkFile(file: File, only?: UploadKind): UploadKind {
  const kind = kindOf(file.type);
  // PDFs only where a PDF is asked for (the e-paper), never into the photo/video library.
  if (!kind || (only && kind !== only) || (kind === "pdf" && only !== "pdf")) throw new UploadError("file_type");
  if (file.size > MAX_BYTES[kind]) throw new UploadError("too_large", String(MAX_BYTES[kind] / 1048576));
  return kind;
}

/** Upload one file; `onProgress` gets 0–100. */
export async function uploadFile(file: File, onProgress?: (pct: number) => void, only?: UploadKind): Promise<UploadedMedia> {
  const kind = checkFile(file, only);
  const signed = (await callServer({ action: "sign", kind })) as SignedUpload;

  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("signature", signed.signature);
  for (const [k, v] of Object.entries(signed.params)) form.append(k, v);

  const result = await new Promise<Record<string, unknown>>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/${RESOURCE_TYPE[kind]}/upload`);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let json: Record<string, unknown> = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        /* handled below */
      }
      if (xhr.status >= 200 && xhr.status < 300 && typeof json.secure_url === "string") resolve(json);
      else reject(new UploadError("upload_failed", (json.error as { message?: string } | undefined)?.message));
    };
    xhr.onerror = () => reject(new UploadError("upload_failed"));
    xhr.send(form);
  });

  const url = result.secure_url as string;
  return {
    type: kind,
    source: "upload",
    url,
    thumbnail: kind === "video" ? (videoPoster(url) ?? undefined) : undefined,
    width: typeof result.width === "number" ? result.width : undefined,
    height: typeof result.height === "number" ? result.height : undefined,
    duration: typeof result.duration === "number" ? result.duration : undefined,
    pages: typeof result.pages === "number" ? result.pages : undefined,
    bytes: typeof result.bytes === "number" ? result.bytes : file.size,
  };
}
