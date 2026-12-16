import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { ListingHeader } from "@/components/news/ListingHeader";
import { Container } from "@/components/ui/Container";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({ locale: lang, path: "/about", title: t.about.title, description: t.brand.about });
}

export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);

  return (
    <>
      <ListingHeader
        title={t.about.title}
        intro={t.about.intro}
        crumbs={[{ label: t.nav.home, href: localizePath(lang, "/") }, { label: t.nav.about }]}
        breadcrumbLabel={t.article.breadcrumb}
      />
      <Container className="grid gap-10 py-10 lg:grid-cols-12">
        <div className="flex flex-col gap-5 text-lg leading-relaxed text-silver-800 lg:col-span-7">
          {t.about.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
          <p className="text-base">
            <Link href={localizePath(lang, "/contact")} className="font-semibold text-flame-700 hover:underline">
              {t.about.contact} →
            </Link>
          </p>
        </div>
        <aside className="surface-cinematic flex flex-col overflow-hidden rounded-xl text-white lg:col-span-5">
          <CinematicLogo shape="wide" className="w-full" sizes="(min-width: 1024px) 480px, 100vw" />
          <div className="flex flex-col gap-3 p-6">
            <h2 className="font-headline text-2xl">{t.about.joinTitle}</h2>
            <p className="text-white/75">{t.about.joinBody}</p>
            <Link href="/admin/register" className="self-start rounded-md bg-flame-600 px-4 py-2 font-semibold text-white hover:bg-flame-700">
              {t.footer.joinReporter}
            </Link>
          </div>
        </aside>
      </Container>
    </>
  );
}
