import { AdSlot } from "@/components/ads/AdSlot";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { NewsCardData } from "@/types/news";

/** Right-hand column on listing and article pages: trending list + ad. */
export function NewsSidebar({ trending, locale, t }: { trending: NewsCardData[]; locale: Locale; t: Dictionary }) {
  return (
    <aside className="flex flex-col gap-8">
      {trending.length > 0 && (
        <section aria-label={t.home.trending} className="rounded-lg border border-silver-200 bg-paper-warm p-5">
          <SectionHeading title={t.home.trending} />
          <ol className="mt-1 flex flex-col divide-y divide-silver-200">
            {trending.map((a, i) => (
              <li key={a.slug}>
                <NewsCard article={a} variant="compact" rank={i + 1} />
              </li>
            ))}
          </ol>
        </section>
      )}
      <AdSlot format="rectangle" locale={locale} t={t.home} className="lg:sticky lg:top-20" />
    </aside>
  );
}
