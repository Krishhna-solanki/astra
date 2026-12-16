"use client";

import {
  Activity,
  BadgeCheck,
  Clapperboard,
  Newspaper,
  ClipboardCheck,
  CreditCard,
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Settings,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import type { AdminDict } from "@/lib/admin/i18n";
import { can, type Permission } from "@/lib/admin/permissions";
import { backend, demoBackend, isDemo } from "@/lib/admin/store";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { AdminState, AdminUser } from "@/types/admin";
import { LanguageToggle, useT } from "./i18n";
import { LoadingBlock, useSession } from "./session";
import { Avatar, Modal, Toaster, run } from "./ui";

interface NavEntry {
  href: string;
  label: (t: AdminDict, user: AdminUser) => string;
  icon: LucideIcon;
  permission?: Permission;
  count?: (s: AdminState) => number;
}

const NAV: NavEntry[] = [
  { href: "/admin", label: (t) => t.nav.dashboard, icon: LayoutDashboard },
  { href: "/admin/articles", label: (t, u) => (u.role === "reporter" ? t.nav.myArticles : t.nav.articles), icon: FileText },
  {
    href: "/admin/approvals",
    label: (t) => t.nav.approvals,
    icon: ClipboardCheck,
    permission: "articles.publish",
    count: (s) => s.articles.filter((a) => a.status === "pending").length,
  },
  { href: "/admin/media", label: (t) => t.nav.media, icon: ImageIcon, permission: "media.manage" },
  { href: "/admin/videos", label: (t) => t.nav.videos, icon: Clapperboard, permission: "media.manage" },
  { href: "/admin/epaper", label: (t) => t.nav.epaper, icon: Newspaper, permission: "media.manage" },
  { href: "/admin/categories", label: (t) => t.nav.categories, icon: FolderTree, permission: "categories.manage" },
  {
    href: "/admin/users",
    label: (t) => t.nav.users,
    icon: Users,
    permission: "users.view",
    count: (s) => s.users.filter((u) => u.verification.status === "pending").length,
  },
  { href: "/admin/payments", label: (t) => t.nav.payments, icon: CreditCard, permission: "payments.manage" },
  { href: "/admin/activity", label: (t) => t.nav.activity, icon: Activity, permission: "activity.view" },
  { href: "/admin/settings", label: (t) => t.nav.settings, icon: Settings, permission: "settings.manage" },
  { href: "/admin/card", label: (t) => t.nav.card, icon: BadgeCheck, permission: "reporter.portal" },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}

function Sidebar({ state, user, onNavigate }: { state: AdminState; user: AdminUser; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { t } = useT();
  const items = NAV.filter((n) => !n.permission || can(user, n.permission));
  return (
    <nav aria-label={t.shell.menu} className="flex flex-col gap-0.5 p-3">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const count = item.count?.(state) ?? 0;
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2.5 text-[0.95rem] font-medium transition-colors",
              active ? "bg-white/12 text-white" : "text-white/70 hover:bg-white/6 hover:text-white",
            )}
          >
            <Icon className={cn("size-[1.15rem] shrink-0", active && "text-blaze-400")} aria-hidden="true" />
            <span className="flex-1">{item.label(t, user)}</span>
            {count > 0 && (
              <span className="rounded-full bg-flame-600 px-2 py-0.5 text-xs font-bold text-white" aria-label={t.shell.pendingCount(count)}>
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  const { t } = useT();
  return (
    <Link href="/admin" className="flex items-center gap-3 px-5 py-4" aria-label={t.brand.home}>
      <Image src={siteConfig.logo.src} alt="" width={siteConfig.logo.width} height={siteConfig.logo.height} className="h-10 w-auto" sizes="70px" preload />
      <span className="text-sm leading-tight font-semibold text-white/80">
        {t.brand.newsroom}
        <span className="block text-xs font-normal text-white/50">{t.brand.panel}</span>
      </span>
    </Link>
  );
}

export function AdminShell({ children }: { children: ReactNode }) {
  const { state, user } = useSession();
  const { t } = useT();
  const router = useRouter();
  const pathname = usePathname();
  const [drawer, setDrawer] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (state && !user) router.replace("/admin/login");
  }, [state, user, router]);

  // Close the mobile drawer whenever the page changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setDrawer(false);
  }

  if (!state || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <LoadingBlock />
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[16.5rem_1fr]">
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        {t.shell.skip}
      </a>

      <aside className="surface-cinematic sticky top-0 hidden h-screen flex-col overflow-y-auto lg:flex">
        <Brand />
        <div className="brand-stripe mx-5 h-0.5 rounded" aria-hidden="true" />
        <Sidebar state={state} user={user} />
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-ink/60" aria-label={t.shell.closeMenu} onClick={() => setDrawer(false)} />
          <aside className="surface-cinematic absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col overflow-y-auto">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button type="button" onClick={() => setDrawer(false)} className="rounded-md p-2 text-white/80 hover:bg-white/10" aria-label={t.shell.closeMenu}>
                <X className="size-5" />
              </button>
            </div>
            <Sidebar state={state} user={user} onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-col">
        {isDemo && (
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-gold-200 px-4 py-1.5 text-center text-xs font-medium text-[#5c3a00] sm:text-sm">
            <span>{t.shell.demoBar}</span>
            <button type="button" onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-1 font-semibold underline underline-offset-2">
              <RotateCcw className="size-3.5" aria-hidden="true" /> {t.shell.demoReset}
            </button>
          </div>
        )}

        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-silver-200 bg-white/95 px-4 backdrop-blur sm:gap-3 sm:px-6">
          <button type="button" className="rounded-md p-2 text-navy-900 hover:bg-silver-100 lg:hidden" aria-label={t.shell.openMenu} onClick={() => setDrawer(true)}>
            <Menu className="size-5" />
          </button>
          <div className="flex-1" />
          <LanguageToggle />
          <Link href="/" target="_blank" className="hidden items-center gap-1.5 text-sm font-medium text-navy-700 hover:text-flame-600 md:inline-flex">
            {t.shell.viewSite} <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>
          <div className="flex items-center gap-2.5 border-l border-silver-200 pl-3">
            <Avatar name={user.name} className="size-8 text-xs" />
            <div className="hidden text-sm leading-tight sm:block">
              <p className="font-semibold text-navy-950">{user.name}</p>
              <p className="text-xs text-silver-600">
                {t.role[user.role]}
                {user.status !== "active" && ` · ${t.userStatus[user.status]}`}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await backend.logout();
                router.replace("/admin/login");
              }}
              className="rounded-md p-2 text-silver-600 hover:bg-silver-100 hover:text-flame-700"
              aria-label={t.shell.logout}
              title={t.shell.logout}
            >
              <LogOut className="size-[1.1rem]" />
            </button>
          </div>
        </header>

        <main id="admin-main" className="w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>

      {isDemo && (
        <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title={t.shell.resetTitle}>
          <p className="text-silver-700">{t.shell.resetBody}</p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmReset(false)}>
              {t.common.cancel}
            </Button>
            <Button
              onClick={async () => {
                await run(() => demoBackend.resetDemo(), t.shell.resetDone);
                setConfirmReset(false);
              }}
            >
              {t.shell.resetConfirm}
            </Button>
          </div>
        </Modal>
      )}
      <Toaster />
    </div>
  );
}
