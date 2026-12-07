"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Link2, MessageCircle, Share2 } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

/* Brand marks (Facebook, X) — lucide no longer ships brand logos. */
function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const noop = () => () => {};

/**
 * Share bar: WhatsApp, Facebook, X, copy link, and the phone's own share
 * sheet where available. The link is read from the address bar when clicked,
 * so it is always the exact page (and language) the reader is on.
 */
export function ShareButtons({
  title,
  t,
  className,
  size = "md",
}: {
  title: string;
  t: Dictionary["article"];
  className?: string;
  size?: "sm" | "md";
}) {
  const [copied, setCopied] = useState(false);
  const canNativeShare = useSyncExternalStore(
    noop,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false,
  );

  const pageUrl = () => window.location.href.split("#")[0];
  const open = (url: string) => window.open(url, "_blank", "noopener,noreferrer,width=640,height=560");

  const targets = [
    {
      key: "whatsapp",
      label: "WhatsApp",
      icon: MessageCircle,
      className: "bg-[#25D366] text-white hover:bg-[#1ebe5b]",
      go: () => open(`https://wa.me/?text=${encodeURIComponent(`${title} ${pageUrl()}`)}`),
    },
    {
      key: "facebook",
      label: "Facebook",
      icon: FacebookIcon,
      className: "bg-[#1877F2] text-white hover:bg-[#0f63d4]",
      go: () => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl())}`),
    },
    {
      key: "x",
      label: "X",
      icon: XIcon,
      className: "bg-ink text-white hover:bg-navy-900",
      go: () =>
        open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(pageUrl())}`),
    },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(pageUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt(t.copyLink, pageUrl());
    }
  }

  async function nativeShare() {
    try {
      await navigator.share({ title, url: pageUrl() });
    } catch {
      /* reader cancelled */
    }
  }

  const btn = cn(
    "grid place-items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
    size === "sm" ? "size-9 [&_svg]:size-4" : "size-10 [&_svg]:size-[1.15rem]",
  );

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="mr-1 text-sm font-semibold text-silver-700">{t.share}:</span>
      {targets.map(({ key, label, icon: Icon, className: tone, go }) => (
        <button key={key} type="button" onClick={go} className={cn(btn, tone)} aria-label={`${t.shareVia} ${label}`} title={label}>
          <Icon />
        </button>
      ))}
      <button
        type="button"
        onClick={copy}
        className={cn(btn, copied ? "bg-green-600 text-white" : "bg-silver-100 text-navy-900 hover:bg-silver-200")}
        aria-label={copied ? t.copied : t.copyLink}
        title={t.copyLink}
      >
        {copied ? <Check /> : <Link2 />}
      </button>
      {canNativeShare && (
        <button
          type="button"
          onClick={nativeShare}
          className={cn(btn, "bg-flame-600 text-white hover:bg-flame-700")}
          aria-label={t.moreShare}
          title={t.moreShare}
        >
          <Share2 />
        </button>
      )}
      <span role="status" className="sr-only">
        {copied ? t.copied : ""}
      </span>
    </div>
  );
}
