"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { isActivePath } from "@/components/layout/MainNav";
import { localizePath, stripLocale, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { companyNav, mediaNav, navLabel, type NavItem } from "@/lib/navigation";
import { cn } from "@/lib/utils";

/** Full-screen slide-in menu for phones and tablets (hidden on desktop). */
export function MobileMenu({ locale, t, items }: { locale: Locale; t: Dictionary; items: NavItem[] }) {
  const [open, setOpen] = useState(false);
  const current = stripLocale(usePathname());
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Lock page scroll, close on Escape, and move focus in/out of the panel.
  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      trigger?.focus();
    };
  }, [open]);

  const close = () => setOpen(false);

  const linkClass = (item: NavItem) =>
    cn(
      "flex items-center rounded-md px-3 py-2.5 font-semibold transition-colors",
      isActivePath(current, item.href)
        ? "bg-flame-600 text-white"
        : "text-white/90 hover:bg-white/10",
    );

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={t.ui.openMenu}
        className="grid size-11 place-items-center rounded-md text-white hover:bg-white/10 lg:hidden"
      >
        <Menu className="size-6" aria-hidden="true" />
      </button>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" id="mobile-menu">
            <motion.div
              className="absolute inset-0 bg-ink/70 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={close}
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t.ui.menu}
              className="surface-cinematic absolute inset-y-0 right-0 flex w-full max-w-sm flex-col overflow-y-auto shadow-2xl"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
            >
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                <Logo href={localizePath(locale, "/")} className="h-12" />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={close}
                  aria-label={t.ui.closeMenu}
                  className="grid size-11 place-items-center rounded-md text-white hover:bg-white/10"
                >
                  <X className="size-6" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center justify-between px-4 py-4">
                <span className="text-sm font-semibold text-white/70">{t.ui.language}</span>
                <LanguageSwitch locale={locale} label={t.ui.language} />
              </div>

              <nav aria-label={t.ui.mainNav} className="flex flex-col gap-6 px-4 pb-8">
                <ul className="grid grid-cols-2 gap-1">
                  {items.map((item) => (
                    <li key={item.key}>
                      <Link href={localizePath(locale, item.href)} onClick={close} className={linkClass(item)}>
                        {navLabel(item, t)}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="brand-stripe h-px opacity-60" aria-hidden="true" />
                <ul className="grid grid-cols-2 gap-1">
                  {[...mediaNav, ...companyNav].map((item) => (
                    <li key={item.key}>
                      <Link href={localizePath(locale, item.href)} onClick={close} className={linkClass(item)}>
                        {navLabel(item, t)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
