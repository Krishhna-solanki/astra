import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MapPin, MessageCircle, Phone, QrCode, UserPlus } from "lucide-react";
import { ListingHeader } from "@/components/news/ListingHeader";
import { Container } from "@/components/ui/Container";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";
import { siteConfig } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/[lang]/contact">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({ locale: lang, path: "/contact", title: t.contact.title, description: t.contact.intro });
}

/** Only details that are filled in (src/lib/site.ts) are shown — never placeholders that look real. */
export default async function ContactPage({ params }: PageProps<"/[lang]/contact">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const C = t.contact;
  const c = siteConfig.contact;
  const digits = (s: string) => s.replace(/[^\d+]/g, "");
  const address = c.address[lang] || c.address.hi;
  const lines = [
    c.email && { icon: Mail, label: C.email, text: c.email, href: `mailto:${c.email}` },
    c.phone && { icon: Phone, label: C.phone, text: c.phone, href: `tel:${digits(c.phone)}` },
    c.whatsapp && { icon: MessageCircle, label: C.whatsapp, text: c.whatsapp, href: `https://wa.me/${digits(c.whatsapp).replace(/^\+/, "")}` },
    address && { icon: MapPin, label: C.address, text: address },
  ].filter(Boolean) as { icon: typeof Mail; label: string; text: string; href?: string }[];

  return (
    <>
      <ListingHeader
        title={C.title}
        intro={C.intro}
        crumbs={[{ label: t.nav.home, href: localizePath(lang, "/") }, { label: t.nav.contact }]}
        breadcrumbLabel={t.article.breadcrumb}
      />
      <Container className="grid gap-8 py-10 lg:grid-cols-2">
        <section aria-label={C.title} className="rounded-lg border border-silver-200 p-6">
          {lines.length === 0 ? (
            <p className="text-silver-600">{C.soon}</p>
          ) : (
            <dl className="flex flex-col gap-5">
              {lines.map(({ icon: Icon, label, text, href }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="mt-0.5 size-5 shrink-0 text-flame-600" aria-hidden="true" />
                  <div>
                    <dt className="text-sm font-semibold text-silver-600">{label}</dt>
                    <dd className="text-lg text-navy-950">
                      {href ? (
                        <a href={href} className="hover:text-flame-700 hover:underline" {...(href.startsWith("https") ? { target: "_blank", rel: "noopener" } : {})}>
                          {text}
                        </a>
                      ) : (
                        text
                      )}
                    </dd>
                  </div>
                </div>
              ))}
            </dl>
          )}
        </section>
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-lg bg-paper-warm p-6">
            <UserPlus className="mt-0.5 size-5 shrink-0 text-flame-600" aria-hidden="true" />
            <div>
              <h2 className="font-headline text-lg text-navy-950">{C.reporters}</h2>
              <p className="mt-1 text-silver-700">{C.reportersBody}</p>
              <Link href="/admin/register" className="mt-3 inline-block font-semibold text-flame-700 hover:underline">
                {t.footer.joinReporter} →
              </Link>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-lg bg-paper-warm p-6">
            <QrCode className="mt-0.5 size-5 shrink-0 text-flame-600" aria-hidden="true" />
            <p className="text-silver-700">{C.verify}</p>
          </div>
        </div>
      </Container>
    </>
  );
}
