import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/ui/Container";
import { localizePath, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { companyNav, mediaNav, navLabel, type NavItem } from "@/lib/navigation";
import { siteConfig, type SocialNetwork } from "@/lib/site";

const socialLabels: Record<SocialNetwork, string> = {
  facebook: "Facebook",
  x: "X",
  instagram: "Instagram",
  youtube: "YouTube",
  whatsapp: "WhatsApp",
};

export function Footer({ locale, t, nav }: { locale: Locale; t: Dictionary; nav: NavItem[] }) {
  const href = (path: string) => localizePath(locale, path);
  const categories = nav.filter((i) => i.href !== "/");
  // Only networks with a real URL are shown (configured in src/lib/site.ts).
  const socials = (Object.entries(siteConfig.social) as [SocialNetwork, string][]).filter(
    ([, url]) => url,
  );
  const year = siteConfig.copyrightYear;

  const column = (title: string, items: NavItem[], cols = 1) => (
    <div>
      <h2 className="mb-4 text-sm font-bold tracking-wider text-gold-400 uppercase">{title}</h2>
      <ul className={cols === 2 ? "grid grid-cols-2 gap-x-6 gap-y-2.5" : "flex flex-col gap-2.5"}>
        {items.map((item) => (
          <li key={item.key}>
            <Link href={href(item.href)} className="text-white/75 transition-colors hover:text-white">
              {navLabel(item, t)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <footer className="surface-cinematic mt-auto text-white">
      <div className="brand-stripe h-1" aria-hidden="true" />
      <Container className="grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1.6fr_1fr_1fr] lg:gap-12">
        <div className="flex flex-col gap-4">
          <Logo href={href("/")} className="h-24 self-start" sizes="170px" />
          <p className="max-w-sm text-[0.95rem] text-white/70">{t.brand.about}</p>
          {socials.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {socials.map(([network, url]) => (
                <li key={network}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex rounded-md border border-white/20 px-3 py-1.5 text-sm hover:border-white hover:bg-white/10"
                  >
                    {socialLabels[network]}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        {column(t.footer.categories, categories, 2)}
        {column(t.footer.media, mediaNav)}
        <div>
          {column(t.footer.company, companyNav)}
          {/* The newsroom panel is Hindi-only and has no language prefix. */}
          <ul className="mt-2.5 flex flex-col gap-2.5">
            <li>
              <Link href="/admin/register" className="font-semibold text-gold-400 transition-colors hover:text-white">
                {t.footer.joinReporter}
              </Link>
            </li>
            <li>
              <Link href="/admin/login" className="text-white/75 transition-colors hover:text-white">
                {t.footer.staffLogin}
              </Link>
            </li>
          </ul>
        </div>
      </Container>
      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-1 py-5 text-sm text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {t.brand.full}. {t.footer.rights}
          </p>
          <p lang="en" className="font-english tracking-wide">ASTRA NEWS NETWORK</p>
        </Container>
      </div>
    </footer>
  );
}
