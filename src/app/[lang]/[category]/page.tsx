import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleListing, ArticleListingSkeleton } from "@/components/news/ArticleListing";
import { ListingHeader } from "@/components/news/ListingHeader";
import { NewsSidebar } from "@/components/news/NewsSidebar";
import { Container } from "@/components/ui/Container";
import { CATEGORY_SLUGS, getCategoryName, getTrending, isCategorySlug, listArticles } from "@/lib/data/news";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";

/** Pre-render every category (in both languages via the [lang] layout). */
export function generateStaticParams() {
  return CATEGORY_SLUGS.map((category) => ({ category }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/[category]">): Promise<Metadata> {
  const { lang, category } = await params;
  if (!hasLocale(lang) || !isCategorySlug(category)) return {};
  const name = await getCategoryName(category, lang);
  const t = getDictionary(lang);
  return pageMetadata({ locale: lang, path: `/${category}`, title: name, description: `${name} — ${t.brand.full}` });
}

/** Category page: /politics, /sports, /en/india … */
export default async function CategoryPage({ params, searchParams }: PageProps<"/[lang]/[category]">) {
  const { lang, category } = await params;
  if (!hasLocale(lang) || !isCategorySlug(category)) notFound();
  const t = getDictionary(lang);
  const [name, { total }, trending] = await Promise.all([getCategoryName(category, lang), listArticles({ locale: lang, category }), getTrending(lang)]);
  const basePath = localizePath(lang, `/${category}`);

  return (
    <>
      <ListingHeader
        title={name}
        count={`${total} ${t.listing.stories}`}
        crumbs={[{ label: t.nav.home, href: localizePath(lang, "/") }, { label: name }]}
        breadcrumbLabel={t.article.breadcrumb}
      />
      <Container className="grid gap-10 py-8 lg:grid-cols-12 lg:py-10">
        <section aria-label={name} className="lg:col-span-8">
          <Suspense fallback={<ArticleListingSkeleton label={t.listing.loading} />}>
            <ArticleListing locale={lang} category={category} basePath={basePath} searchParams={searchParams} t={t} />
          </Suspense>
        </section>
        <div className="lg:col-span-4">
          <NewsSidebar trending={trending.filter((a) => a.category.slug !== category).slice(0, 5)} locale={lang} t={t} />
        </div>
      </Container>
    </>
  );
}
