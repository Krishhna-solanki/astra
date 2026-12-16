"use client";

import Image, { type ImageLoader, type ImageProps } from "next/image";
import { cldUrl, parseCloudinaryUrl } from "@/lib/media/cloudinary";

/** Cloudinary resizes and converts (WebP/AVIF) on its side — no work for our server. */
const cloudinaryLoader: ImageLoader = ({ src, width }) => cldUrl(src, { width });

/** Hosts the built-in optimizer may fetch (must match images.remotePatterns in next.config.ts). */
const OPTIMIZED_HOSTS = ["picsum.photos", "i.ytimg.com"];

function hostOf(src: string) {
  try {
    return new URL(src).hostname;
  } catch {
    return null;
  }
}

/**
 * next/image for news photos, which can come from anywhere:
 *  - Cloudinary uploads → resized by Cloudinary,
 *  - our own files and known hosts → the built-in optimizer,
 *  - any other link an editor pasted → shown as-is (never a broken image).
 */
export function SmartImage({ alt, ...props }: ImageProps) {
  const src = typeof props.src === "string" ? props.src : null;
  const cld = src ? parseCloudinaryUrl(src) : null;
  if (cld) return cld.kind === "image" ? <Image alt={alt} {...props} loader={cloudinaryLoader} /> : <Image alt={alt} {...props} unoptimized />; // video posters come ready-sized
  const host = src ? hostOf(src) : null;
  if (src && host && !OPTIMIZED_HOSTS.includes(host)) return <Image alt={alt} {...props} unoptimized />;
  return <Image alt={alt} {...props} />;
}
