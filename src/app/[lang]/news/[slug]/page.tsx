import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, RefreshCw } from "lucide-react";
import { ArticleBody } from "@/components/article/ArticleBody";
import { ArticleMedia } from "@/components/article/ArticleMedia";
import { ShareButtons } from "@/components/article/ShareButtons";
import { Breadcrumbs } from "@/components/news/Breadcrumbs";
import { NewsCard } from "@/components/news/NewsCard";
import { NewsSidebar } from "@/components/news/NewsSidebar";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getArticle, getArticleSlugs, getRelated, getTrending } from "@/lib/data/news";
import { formatDateTime } from "@/lib/format";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, pageMetadata, publisherJsonLd } from "@/lib/seo";
import type { Article } from "@/types/article";
import type { Locale } from "@/lib/i18n/config";

/** Languages the story is really written in (English only when its English text exists). */
async function storyLanguages(slug: string): Promise<Locale[]> {
  const en = await getArticle(slug, "en");
  return en?.lang === "en" ? ["hi", "en"] : ["hi"];
}

/** Photo for share previews and Google: the cover photo, or the video's poster. */
function shareImage(article: Article) {
  const c = article.cover;
  if (!c) return undefined;
  const url = c.type === "image" ? c.url : c.thumbnail;
  return url ? { url, alt: c.alt ?? article.title } : undefined;
}

/** Pre-renders the newest stories; others render on their first visit and are then cached. */
export async function generateStaticParams() {
  return (await getArticleSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/news/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const article = await getArticle(slug, lang);
  if (!article) return {};
  return pageMetadata({
    locale: lang,
    path: `/news/${slug}`,
    title: article.title,
    description: article.subtitle || article.excerpt || article.card.excerpt,
    languages: await storyLanguages(slug),
    image: shareImage(article),
    type: "article",
    publishedTime: article.publishedAt,
    modifiedTime: article.updatedAt ?? article.publishedAt,
    section: article.category.name,
    tags: article.tags,
    authors: [article.reporter.name],
  });
}

export default async function ArticlePage({ params }: PageProps<"/[lang]/news/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const article = await getArticle(slug, lang);
  if (!article) notFound();

  // Labels follow the article's language (an English page may show a Hindi-only story).
  const t = getDictionary(article.lang);
  const ui = getDictionary(lang);
  const [related, trending] = await Promise.all([getRelated(article, lang), getTrending(lang)]);
  const categoryHref = localizePath(article.lang, `/${article.category.slug}`);
  const initials = article.reporter.name.slice(0, 1);

  const image = shareImage(article);
  const pageUrl = absoluteUrl(localizePath(article.lang, `/news/${article.slug}`));

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          mainEntityOfPage: { "@type": "WebPage", "@id": pageUrl },
          url: pageUrl,
          headline: article.title.slice(0, 110),
          description: article.subtitle || article.excerpt || undefined,
          image: image ? [absoluteUrl(image.url)] : undefined,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt ?? article.publishedAt,
          inLanguage: article.lang === "en" ? "en-IN" : "hi-IN",
          articleSection: article.category.name,
          keywords: article.tags.length ? article.tags.join(", ") : undefined,
          author: [{ "@type": "Person", name: article.reporter.name }],
          publisher: publisherJsonLd(),
        }}
      />
      <Container className="grid gap-10 py-6 lg:grid-cols-12 lg:py-10">
        <article lang={article.lang} className="min-w-0 lg:col-span-8">
          <Breadcrumbs
            label={t.article.breadcrumb}
            className="mb-5"
            items={[
              { label: t.nav.home, href: localizePath(article.lang, "/") },
              { label: article.category.name, href: categoryHref },
              { label: article.title },
            ]}
          />

          {/* ---- headline block ---- */}
          <header className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {article.flags?.breaking && (
                <Badge tone="breaking" pulse>
                  {t.ui.breaking}
                </Badge>
              )}
              {article.flags?.exclusive && <Badge tone="exclusive">{t.ui.exclusive}</Badge>}
              <Link href={categoryHref} className="rounded-sm">
                <Badge tone="category">{article.category.name}</Badge>
              </Link>
            </div>

            <h1 className="font-headline text-[1.9rem] text-balance text-navy-950 sm:text-4xl lg:text-[2.6rem]">
              {article.title}
            </h1>

            {article.subtitle && <p className="text-lg text-silver-700 sm:text-xl">{article.subtitle}</p>}

            <div className="flex flex-col gap-4 border-y border-silver-200 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span
                  className="grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-flame-600 to-blaze-500 text-lg font-bold text-white"
                  aria-hidden="true"
                >
                  {initials}
                </span>
                <div className="flex flex-col text-sm leading-snug">
                  <span className="font-bold text-navy-900">
                    {t.ui.by ? `${t.ui.by} ` : ""}
                    {article.reporter.name}
                  </span>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-silver-600">
                    <time dateTime={article.publishedAt}>
                      {t.article.published}: {formatDateTime(article.publishedAt, article.lang)}
                    </time>
                    {article.updatedAt && (
                      <time dateTime={article.updatedAt} className="inline-flex items-center gap-1">
                        <RefreshCw className="size-3" aria-hidden="true" />
                        {t.article.updated}: {formatDateTime(article.updatedAt, article.lang)}
                      </time>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5" aria-hidden="true" />
                      {article.readingMinutes} {t.article.readTime}
                    </span>
                  </span>
                </div>
              </div>
              <ShareButtons title={article.title} t={t.article} size="sm" />
            </div>
          </header>

          {/* ---- cover photo / video ---- */}
          {article.cover && <ArticleMedia media={article.cover} t={t.article} preload className="mt-6" />}

          {/* ---- story ---- */}
          <div className="mt-8">
            <ArticleBody article={article} t={t.article} />
          </div>

          {/* ---- tags, share, reporter ---- */}
          <footer className="mt-10 flex flex-col gap-6">
            {article.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-silver-700">{t.article.tags}:</span>
                <ul className="flex flex-wrap gap-2">
                  {article.tags.map((tag) => (
                    <li key={tag} className="rounded-full bg-silver-100 px-3 py-1 text-sm text-navy-800">
                      #{tag}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <ShareButtons title={article.title} t={t.article} className="rounded-lg bg-paper-warm p-4" />
            <div className="flex items-center gap-4 rounded-lg border border-silver-200 p-5">
              <span
                className="grid size-14 shrink-0 place-items-center rounded-full bg-navy-900 text-xl font-bold text-white"
                aria-hidden="true"
              >
                {initials}
              </span>
              <div>
                <p className="text-xs font-bold tracking-wide text-flame-600 uppercase">{t.article.aboutReporter}</p>
                <p className="font-headline text-lg text-navy-900">{article.reporter.name}</p>
                <p className="text-sm text-silver-600">{article.reporter.role}</p>
              </div>
            </div>
          </footer>
        </article>

        <div className="lg:col-span-4">
          <NewsSidebar trending={trending.filter((a) => a.slug !== article.slug).slice(0, 5)} locale={lang} t={ui} />
        </div>
      </Container>

      {related.length > 0 && (
        <section aria-label={ui.article.related} className="border-t border-silver-200 bg-silver-50 py-10">
          <Container className="flex flex-col gap-6">
            <SectionHeading title={ui.article.related} href={categoryHref} linkLabel={ui.ui.viewAll} />
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((a) => (
                <NewsCard key={a.slug} article={a} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
