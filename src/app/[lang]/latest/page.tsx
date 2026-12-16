import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleListing, ArticleListingSkeleton } from "@/components/news/ArticleListing";
import { ListingHeader } from "@/components/news/ListingHeader";
import { NewsSidebar } from "@/components/news/NewsSidebar";
import { Container } from "@/components/ui/Container";
import { getTrending, listArticles } from "@/lib/data/news";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/latest">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({ locale: lang, path: "/latest", title: t.listing.latestTitle, description: t.listing.latestIntro });
}

/** All news, newest first. */
export default async function LatestPage({ params, searchParams }: PageProps<"/[lang]/latest">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const [{ total }, trending] = await Promise.all([listArticles({ locale: lang }), getTrending(lang)]);
  const basePath = localizePath(lang, "/latest");

  return (
    <>
      <ListingHeader
        title={t.listing.latestTitle}
        intro={t.listing.latestIntro}
        count={`${total} ${t.listing.stories}`}
        crumbs={[{ label: t.nav.home, href: localizePath(lang, "/") }, { label: t.nav.latest }]}
        breadcrumbLabel={t.article.breadcrumb}
      />
      <Container className="grid gap-10 py-8 lg:grid-cols-12 lg:py-10">
        <section aria-label={t.listing.latestTitle} className="lg:col-span-8">
          <Suspense fallback={<ArticleListingSkeleton label={t.listing.loading} />}>
            <ArticleListing locale={lang} basePath={basePath} searchParams={searchParams} t={t} />
          </Suspense>
        </section>
        <div className="lg:col-span-4">
          <NewsSidebar trending={trending} locale={lang} t={t} />
        </div>
      </Container>
    </>
  );
}
