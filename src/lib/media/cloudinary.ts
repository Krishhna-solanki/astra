/**
 * Cloudinary helpers shared by the browser and the server.
 * No imports with "@/" so the test script can load this file directly.
 *
 * Files are stored on Cloudinary; the database keeps only the https URL.
 * The public id, size variants and video posters are all derived from that URL.
 */

/** "pdf" is the e-paper: stored by Cloudinary as an image resource, so each page can be shown as a picture. */
export type UploadKind = "image" | "video" | "pdf";

/** Free-plan upload limits (per file). A PDF counts as an image: 10 MB. */
export const MAX_BYTES: Record<UploadKind, number> = {
  image: 10 * 1024 * 1024,
  video: 100 * 1024 * 1024,
  pdf: 10 * 1024 * 1024,
};

export const ACCEPT: Record<UploadKind, string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  video: ["video/mp4", "video/webm", "video/quicktime"],
  pdf: ["application/pdf"],
};

/** Formats Cloudinary will accept for each kind (signed, so the browser can't change them). */
export const ALLOWED_FORMATS: Record<UploadKind, string> = {
  image: "jpg,jpeg,png,webp,gif",
  video: "mp4,webm,mov",
  pdf: "pdf",
};

/** Cloudinary upload endpoint for each kind. */
export const RESOURCE_TYPE: Record<UploadKind, "image" | "video"> = { image: "image", video: "video", pdf: "image" };

export function kindOf(mime: string): UploadKind | null {
  if (ACCEPT.image.includes(mime)) return "image";
  if (ACCEPT.video.includes(mime)) return "video";
  if (ACCEPT.pdf.includes(mime)) return "pdf";
  return null;
}

// https://res.cloudinary.com/<cloud>/<image|video>/upload/[<transformations>/][v<version>/]<public_id>.<ext>
const CLD = /^https:\/\/res\.cloudinary\.com\/([^/]+)\/(image|video)\/upload\/(.+)$/;

export function isCloudinaryUrl(url: string) {
  return CLD.test(url);
}

/** Cloud name, kind and public id of a Cloudinary delivery URL (null for other hosts). */
export function parseCloudinaryUrl(url: string) {
  const m = CLD.exec(url);
  if (!m) return null;
  const parts = m[3].split("/");
  // Drop transformation segments (contain "_" options separated by ",") and the version.
  while (parts.length > 1 && (/^v\d+$/.test(parts[0]) || /^[a-z]{1,3}_[^/]*$/.test(parts[0]))) parts.shift();
  const path = parts.join("/");
  const dot = path.lastIndexOf(".");
  return {
    cloud: m[1],
    kind: m[2] as UploadKind,
    publicId: dot > 0 ? path.slice(0, dot) : path,
    format: dot > 0 ? path.slice(dot + 1) : "",
  };
}

/**
 * Optimised delivery URL: modern format, automatic quality, resized to `width`.
 * Other hosts are returned unchanged.
 */
export function cldUrl(url: string, opts: { width?: number; height?: number; crop?: "limit" | "fill" } = {}) {
  const p = parseCloudinaryUrl(url);
  if (!p) return url;
  const t = ["f_auto", "q_auto"];
  if (opts.width || opts.height) t.push(`c_${opts.crop ?? "limit"}`);
  if (opts.width) t.push(`w_${opts.width}`);
  if (opts.height) t.push(`h_${opts.height}`);
  const ext = p.kind === "image" && p.format ? `.${p.format}` : p.format ? `.${p.format}` : "";
  return `https://res.cloudinary.com/${p.cloud}/${p.kind}/upload/${t.join(",")}/${p.publicId}${ext}`;
}

/** Poster image (first second) of a Cloudinary video; null for other hosts. */
export function videoPoster(url: string, width = 1280) {
  const p = parseCloudinaryUrl(url);
  if (!p || p.kind !== "video") return null;
  return `https://res.cloudinary.com/${p.cloud}/video/upload/so_1,f_jpg,q_auto,c_limit,w_${width}/${p.publicId}.jpg`;
}

/** One page of a Cloudinary PDF as an optimised picture (page counts from 1). */
export function pdfPage(url: string, page: number, width = 1400) {
  const p = parseCloudinaryUrl(url);
  if (!p || p.kind !== "image") return null;
  return `https://res.cloudinary.com/${p.cloud}/image/upload/pg_${Math.max(1, Math.floor(page))},f_auto,q_auto,c_limit,w_${width}/${p.publicId}.jpg`;
}

/** Parameters the server signs; the browser sends them with the file. */
export interface SignedUpload {
  cloudName: string;
  apiKey: string;
  kind: UploadKind;
  params: Record<string, string>;
  signature: string;
}

/**
 * Cloudinary upload signature: parameters sorted by name, joined as k=v with "&",
 * followed by the API secret, hashed with SHA-1 (hex). Uses Web Crypto so it runs
 * on Node and on Cloudflare Workers.
 */
export async function signParams(params: Record<string, string>, apiSecret: string) {
  const payload =
    Object.keys(params)
      .filter((k) => params[k] !== "" && params[k] != null)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join("&") + apiSecret;
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(payload));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Errors the upload route returns (shown translated in the panel). */
export type UploadErrorCode =
  | "not_configured"
  | "demo_disabled"
  | "not_signed_in"
  | "account_inactive"
  | "forbidden"
  | "invalid_input"
  | "upload_failed";
