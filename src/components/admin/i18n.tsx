"use client";

import { Languages } from "lucide-react";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { priceBreakdown } from "@/lib/admin/backend";
import { adminDict, type AdminDict, type AdminLang } from "@/lib/admin/i18n";
import { cn } from "@/lib/utils";
import type { BillingSettings } from "@/types/admin";

/* The panel language is a personal choice, saved in this browser. */

const KEY = "astra-admin-lang";
const listeners = new Set<() => void>();

function read(): AdminLang {
  try {
    return localStorage.getItem(KEY) === "en" ? "en" : "hi";
  } catch {
    return "hi";
  }
}

export function setAdminLang(lang: AdminLang) {
  try {
    localStorage.setItem(KEY, lang);
  } catch {
    /* blocked storage: still switch for this page */
  }
  current = lang;
  listeners.forEach((l) => l());
}

let current: AdminLang | null = null;
function getSnapshot() {
  current ??= read();
  return current;
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      current = read();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Dictionary for code outside React render (toasts after an action). */
export function currentDict(): AdminDict {
  return adminDict[typeof window === "undefined" ? "hi" : getSnapshot()];
}

export function useAdminLang(): AdminLang {
  return useSyncExternalStore(subscribe, getSnapshot, () => "hi");
}

/** Dictionary + formatters for the chosen language. */
export function useT() {
  const lang = useAdminLang();
  return useMemo(() => {
    const t: AdminDict = adminDict[lang];
    const locale = lang === "hi" ? "hi-IN" : "en-IN";
    const date = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
    const dateTime = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
    const inr = new Intl.NumberFormat(locale, { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
    const money = (n: number) => inr.format(n);
    return {
      t,
      lang,
      fmtDate: (iso?: string) => (iso ? date.format(new Date(iso)) : "—"),
      fmtDateTime: (iso?: string) => (iso ? dateTime.format(new Date(iso)) : "—"),
      money,
      /** "₹99" or "₹99 + 18% GST (₹17.82) = ₹116.82" when a GSTIN is set. */
      priceText: (s: BillingSettings) => {
        const p = priceBreakdown(s);
        return p.rate ? t.price.withGst(money(p.base), p.rate, money(p.gst), money(p.total)) : money(p.base);
      },
    };
  }, [lang]);
}

/** Keeps <html lang> in step so fonts and screen readers follow the chosen language. */
export function AdminLangSync() {
  const lang = useAdminLang();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}

export function LanguageToggle({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const { t, lang } = useT();
  const other: AdminLang = lang === "hi" ? "en" : "hi";
  return (
    <button
      type="button"
      onClick={() => setAdminLang(other)}
      lang={other}
      aria-label={t.switchLabel}
      title={t.switchLabel}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-semibold transition-colors",
        tone === "light" ? "border-silver-300 text-navy-800 hover:border-navy-800" : "border-white/30 text-white hover:bg-white/10",
        className,
      )}
    >
      <Languages className="size-4" aria-hidden="true" />
      {t.switchTo}
    </button>
  );
}
