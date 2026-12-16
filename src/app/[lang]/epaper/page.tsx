import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen, Download } from "lucide-react";
import { EditionCover } from "@/components/epaper/EditionCover";
import { ListingHeader } from "@/components/news/ListingHeader";
import { Container } from "@/components/ui/Container";
import { listEditions } from "@/lib/data/epaper";
import { formatEditionDate } from "@/lib/format";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/epaper">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({ locale: lang, path: "/epaper", title: t.epaper.title, description: t.epaper.intro });
}

/** Latest edition up front, older editions below. */
export default async function EpaperPage({ params }: PageProps<"/[lang]/epaper">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const { items } = await listEditions(60);
  const [latest, ...older] = items;

  return (
    <>
      <ListingHeader
        title={t.epaper.title}
        intro={t.epaper.intro}
        crumbs={[{ label: t.nav.home, href: localizePath(lang, "/") }, { label: t.nav.epaper }]}
        breadcrumbLabel={t.article.breadcrumb}
      />
      <Container className="flex flex-col gap-12 py-10">
        {!latest ? (
          <p className="rounded-lg border border-dashed border-silver-300 p-10 text-center text-silver-600">{t.epaper.empty}</p>
        ) : (
          <section aria-labelledby="latest-edition" className="grid items-center gap-8 md:grid-cols-[minmax(0,20rem)_1fr]">
            <EditionCover edition={latest} locale={lang} pagesLabel={t.epaper.pages} size="lg" />
            <div className="flex flex-col gap-4">
              <p className="text-sm font-bold tracking-wide text-flame-600 uppercase">{t.epaper.latest}</p>
              <h2 id="latest-edition" className="font-headline text-3xl text-navy-950 sm:text-4xl">
                {formatEditionDate(latest.date, lang)}
              </h2>
              <p className="text-silver-600">
                {(lang === "en" && latest.titleEn) || latest.titleHi ? `${(lang === "en" && latest.titleEn) || latest.titleHi} · ` : ""}
                {latest.pages} {t.epaper.pages}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href={localizePath(lang, `/epaper/${latest.date}`)}
                  className="inline-flex items-center gap-2 rounded-md bg-flame-600 px-5 py-2.5 font-semibold text-white hover:bg-flame-700"
                >
                  <BookOpen className="size-4" aria-hidden="true" /> {t.epaper.read}
                </Link>
                <a
                  href={latest.pdfUrl}
                  download
                  className="inline-flex items-center gap-2 rounded-md border border-silver-300 px-5 py-2.5 font-semibold text-navy-900 hover:bg-silver-50"
                >
                  <Download className="size-4" aria-hidden="true" /> {t.epaper.download}
                </a>
              </div>
            </div>
          </section>
        )}

        {older.length > 0 && (
          <section aria-labelledby="past-editions" className="flex flex-col gap-6">
            <h2 id="past-editions" className="font-headline text-2xl text-navy-950">
              {t.epaper.archive}
            </h2>
            <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
              {older.map((e) => (
                <EditionCover key={e.date} edition={e} locale={lang} pagesLabel={t.epaper.pages} />
              ))}
            </div>
          </section>
        )}
      </Container>
    </>
  );
}
