import { NewsCard } from "@/components/news/NewsCard";
import { Pagination } from "@/components/news/Pagination";
import { listArticles, type CategorySlug } from "@/lib/data/news";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const PAGE_SIZE = 12;

function readPage(value: string | string[] | undefined): number {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
}

/**
 * Paginated story list (reads ?page=N). Rendered inside <Suspense> because
 * the page number is only known at request time.
 */
export async function ArticleListing({
  locale,
  category,
  basePath,
  searchParams,
  t,
}: {
  locale: Locale;
  category?: CategorySlug;
  basePath: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  t: Dictionary;
}) {
  const page = readPage((await searchParams).page);
  const { items, pageCount, page: current } = await listArticles({ locale, category, page, pageSize: PAGE_SIZE });

  if (items.length === 0) {
    return <p className="rounded-lg border border-dashed border-silver-300 p-10 text-center text-silver-600">{t.listing.empty}</p>;
  }

  // First page leads with a big card; later pages are a plain grid.
  const [lead, ...rest] = current === 1 ? items : [undefined, ...items];

  return (
    <div className="flex flex-col gap-10">
      {lead && <NewsCard article={lead} variant="featured" preload />}
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {rest.map((a) => a && <NewsCard key={a.slug} article={a} showExcerpt />)}
      </div>
      <Pagination page={current} pageCount={pageCount} basePath={basePath} t={t.listing} />
    </div>
  );
}

/** Placeholder shown while the list streams in. */
export function ArticleListingSkeleton({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-10" role="status" aria-label={label}>
      <div className="aspect-4/3 animate-pulse rounded-lg bg-silver-100 sm:aspect-video" />
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex flex-col gap-3">
            <div className="aspect-video animate-pulse rounded-md bg-silver-100" />
            <div className="h-4 w-1/3 animate-pulse rounded bg-silver-100" />
            <div className="h-5 w-full animate-pulse rounded bg-silver-100" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-silver-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
