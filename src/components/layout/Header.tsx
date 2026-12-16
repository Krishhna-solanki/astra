import Link from "next/link";
import { Clapperboard, Newspaper, PlaySquare } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitch } from "@/components/layout/LanguageSwitch";
import { MainNav } from "@/components/layout/MainNav";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { TodayDate } from "@/components/layout/TodayDate";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { localizePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { NavItem } from "@/lib/navigation";

/**
 * Three-tier header:
 *  1. utility bar  — date, e-paper, language switch
 *  2. brand bar    — logo on the cinematic navy surface it was designed for
 *  3. category bar — white, sticky, with the brand stripe underneath
 */
export function Header({ locale, t, nav }: { locale: Locale; t: Dictionary; nav: NavItem[] }) {
  const href = (path: string) => localizePath(locale, path);

  return (
    <>
      <a
        href="#main"
        className="sr-only z-[60] rounded-md bg-flame-600 px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {t.ui.skipToContent}
      </a>

      <header className="surface-cinematic text-white">
        {/* 1. utility bar */}
        <div className="border-b border-white/10 bg-ink/60">
          <Container className="flex h-9 items-center justify-between gap-4 text-xs text-white/75">
            <TodayDate locale={locale} />
            <div className="flex items-center gap-4">
              <Link href={href("/epaper")} className="inline-flex items-center gap-1.5 hover:text-white max-sm:hidden">
                <Newspaper className="size-3.5" aria-hidden="true" />
                {t.nav.epaper}
              </Link>
              <LanguageSwitch locale={locale} label={t.ui.language} />
            </div>
          </Container>
        </div>

        {/* 2. brand bar */}
        <Container className="flex items-center justify-between gap-4 py-2 sm:py-3">
          <Logo
            href={href("/")}
            label={`${t.brand.full} — ${t.nav.home}`}
            preload
            className="h-16 sm:h-20 lg:h-24"
            sizes="(min-width: 1024px) 170px, 140px"
          />
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 lg:flex">
              <Button href={href("/shorts")} variant="brand" size="md">
                <Clapperboard aria-hidden="true" />
                {t.nav.shorts}
              </Button>
              <Button href={href("/videos")} variant="outline-inverse" size="md">
                <PlaySquare aria-hidden="true" />
                {t.nav.videos}
              </Button>
            </div>
            <MobileMenu locale={locale} t={t} items={nav} />
          </div>
        </Container>
      </header>

      {/* 3. category bar */}
      <div className="sticky top-0 z-40 bg-white/95 shadow-[0_1px_0_0_var(--color-silver-200)] backdrop-blur supports-backdrop-filter:bg-white/85">
        <Container>
          <MainNav locale={locale} t={t} items={nav} />
        </Container>
        <div className="brand-stripe h-[3px]" aria-hidden="true" />
      </div>
    </>
  );
}
