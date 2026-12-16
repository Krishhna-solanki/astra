import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ChevronRight, Download, ExternalLink } from "lucide-react";
import { Breadcrumbs } from "@/components/news/Breadcrumbs";
import { Container } from "@/components/ui/Container";
import { editionPage, getEdition, getEditionDates, listEditions } from "@/lib/data/epaper";
import { formatEditionDate } from "@/lib/format";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";

/** Pre-renders the newest editions; others render on their first visit and are then cached. */
export async function generateStaticParams() {
  return (await getEditionDates()).map((date) => ({ date }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/epaper/[date]">): Promise<Metadata> {
  const { lang, date } = await params;
  if (!hasLocale(lang)) return {};
  const edition = await getEdition(date);
  if (!edition) return {};
  const t = getDictionary(lang);
  const cover = editionPage(edition, 1, 1200);
  return pageMetadata({
    locale: lang,
    path: `/epaper/${date}`,
    title: `${t.epaper.title} — ${formatEditionDate(date, lang)}`,
    description: (lang === "en" && edition.titleEn) || edition.titleHi || t.epaper.intro,
    image: cover ? { url: cover, alt: t.epaper.title } : undefined,
  });
}

/** One edition: every page as a picture (Cloudinary PDF), or the PDF itself. */
export default async function EditionPage({ params }: PageProps<"/[lang]/epaper/[date]">) {
  const { lang, date } = await params;
  if (!hasLocale(lang)) notFound();
  const edition = await getEdition(date);
  if (!edition) notFound();
  const t = getDictionary(lang);
  const E = t.epaper;

  const { items } = await listEditions(100);
  const i = items.findIndex((e) => e.date === edition.date);
  const newer = i > 0 ? items[i - 1] : undefined;
  const older = i >= 0 ? items[i + 1] : undefined;
  const dateText = formatEditionDate(edition.date, lang);
  const title = (lang === "en" && edition.titleEn) || edition.titleHi;
  const pages = Array.from({ length: edition.pages }, (_, n) => n + 1);
  const asImages = !!editionPage(edition, 1);

  return (
    <>
      <div className="border-b border-silver-200 bg-paper-warm">
        <Container className="flex flex-col gap-4 py-6">
          <Breadcrumbs
            label={t.article.breadcrumb}
            items={[
              { label: t.nav.home, href: localizePath(lang, "/") },
              { label: E.title, href: localizePath(lang, "/epaper") },
              { label: dateText },
            ]}
          />
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-headline text-3xl text-navy-950 sm:text-4xl">{dateText}</h1>
              <p className="mt-1 text-silver-600">
                {title ? `${title} · ` : ""}
                {edition.pages} {E.pages}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={edition.pdfUrl}
                download
                className="inline-flex items-center gap-2 rounded-md bg-flame-600 px-4 py-2 text-sm font-semibold text-white hover:bg-flame-700"
              >
                <Download className="size-4" aria-hidden="true" /> {E.download}
              </a>
              <a
                href={edition.pdfUrl}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-2 rounded-md border border-silver-300 bg-white px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-silver-50"
              >
                <ExternalLink className="size-4" aria-hidden="true" /> {E.openPdf}
              </a>
            </div>
          </div>
          {asImages && edition.pages > 1 && (
            <nav aria-label={E.jump} className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
              {pages.map((n) => (
                <a
                  key={n}
                  href={`#page-${n}`}
                  className="grid h-8 min-w-8 shrink-0 place-items-center rounded-md border border-silver-300 bg-white px-2 font-english text-sm font-semibold text-navy-900 tabular-nums hover:border-flame-500 hover:text-flame-700"
                >
                  {n}
                </a>
              ))}
            </nav>
          )}
        </Container>
      </div>

      <section aria-label={E.pdfViewer} className="bg-silver-100 py-8">
        <Container>
          {asImages ? (
            <ol className="mx-auto flex max-w-4xl flex-col gap-8">
              {pages.map((n) => (
                <li key={n} id={`page-${n}`} className="scroll-mt-20">
                  <figure className="flex flex-col gap-2">
                    {/* eslint-disable-next-line @next/next/no-img-element -- Cloudinary renders each PDF page at the requested width */}
                    <img
                      src={editionPage(edition, n, 1400)!}
                      srcSet={[800, 1400, 2000].map((w) => `${editionPage(edition, n, w)} ${w}w`).join(", ")}
                      sizes="(min-width: 960px) 896px, 100vw"
                      alt={`${E.page} ${n} — ${dateText}`}
                      loading={n <= 2 ? "eager" : "lazy"}
                      className="w-full rounded-sm bg-white shadow-md"
                    />
                    <figcaption className="text-center font-english text-sm text-silver-600">
                      {E.page} {n} / {edition.pages}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ol>
          ) : (
            <div className="mx-auto flex max-w-4xl flex-col gap-3">
              <iframe src={edition.pdfUrl} title={`${E.pdfViewer} — ${dateText}`} className="h-[85vh] w-full rounded-sm bg-white shadow-md" />
              <p className="text-center text-sm text-silver-600">{E.pdfFallback}</p>
            </div>
          )}
        </Container>
      </section>

      {(older || newer) && (
        <Container className="flex flex-wrap justify-between gap-4 py-8">
          {older ? (
            <Link href={localizePath(lang, `/epaper/${older.date}`)} className="inline-flex items-center gap-2 font-semibold text-navy-900 hover:text-flame-700">
              <ChevronLeft className="size-4" aria-hidden="true" /> {E.previous}: {formatEditionDate(older.date, lang)}
            </Link>
          ) : (
            <span />
          )}
          {newer && (
            <Link href={localizePath(lang, `/epaper/${newer.date}`)} className="inline-flex items-center gap-2 font-semibold text-navy-900 hover:text-flame-700">
              {E.next}: {formatEditionDate(newer.date, lang)} <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </Container>
      )}
    </>
  );
}
