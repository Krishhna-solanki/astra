import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { VideoCard } from "@/components/media/VideoCard";
import { ListingHeader } from "@/components/news/ListingHeader";
import { Pagination } from "@/components/news/Pagination";
import { Container } from "@/components/ui/Container";
import { listVideos, toVideoCard } from "@/lib/data/videos";
import { hasLocale, localizePath, type Locale } from "@/lib/i18n/config";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";

const PAGE_SIZE = 12;

export async function generateMetadata({ params }: PageProps<"/[lang]/videos">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({ locale: lang, path: "/videos", title: t.home.videoNews, description: t.home.videoIntro });
}

/** All published videos, newest first (Shorts have their own feed). */
export default async function VideosPage({ params, searchParams }: PageProps<"/[lang]/videos">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const { total } = await listVideos({ locale: lang, pageSize: PAGE_SIZE });

  return (
    <>
      <ListingHeader
        title={t.home.videoNews}
        intro={t.home.videoIntro}
        count={`${total} ${t.media.videos}`}
        crumbs={[{ label: t.nav.home, href: localizePath(lang, "/") }, { label: t.nav.videos }]}
        breadcrumbLabel={t.article.breadcrumb}
      />
      <section aria-label={t.home.videoNews} className="surface-cinematic py-10 text-white lg:py-12">
        <Container>
          <Suspense fallback={<VideoGridSkeleton label={t.media.loadingVideos} />}>
            <VideoGrid locale={lang} searchParams={searchParams} t={t} />
          </Suspense>
        </Container>
      </section>
    </>
  );
}

function readPage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/** Reads ?page=N, so it renders at request time inside <Suspense>. */
async function VideoGrid({
  locale,
  searchParams,
  t,
}: {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  t: Dictionary;
}) {
  const wanted = readPage((await searchParams).page);
  const { items, page, pageCount } = await listVideos({ locale, page: wanted, pageSize: PAGE_SIZE });

  if (items.length === 0) {
    return <p className="rounded-lg border border-dashed border-white/25 p-10 text-center text-white/70">{t.media.videosEmpty}</p>;
  }

  const cards = items.map(toVideoCard);
  const [lead, ...rest] = page === 1 ? cards : [undefined, ...cards];

  return (
    <div className="flex flex-col gap-10">
      {lead && <VideoCard video={lead} size="lg" sizes="(min-width: 1280px) 1200px, 100vw" />}
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {rest.map((v) => v && <VideoCard key={v.slug} video={v} />)}
      </div>
      {pageCount > 1 && (
        <div className="rounded-lg bg-white p-3">
          <Pagination page={page} pageCount={pageCount} basePath={localizePath(locale, "/videos")} t={t.listing} />
        </div>
      )}
    </div>
  );
}

function VideoGridSkeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-10" role="status" aria-label={label}>
      <div className="aspect-video animate-pulse rounded-md bg-white/10" />
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="aspect-video animate-pulse rounded-md bg-white/10" />
            <div className="h-5 w-full animate-pulse rounded bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
