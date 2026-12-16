import { notFound } from "next/navigation";
import { Clapperboard, PlaySquare } from "lucide-react";
import { AdSlot } from "@/components/ads/AdSlot";
import { CinematicLogo } from "@/components/brand/CinematicLogo";
import { BreakingTicker } from "@/components/home/BreakingTicker";
import { NewsletterSignup } from "@/components/home/NewsletterSignup";
import { GalleryCard } from "@/components/media/GalleryCard";
import { ShortCard } from "@/components/media/ShortCard";
import { VideoCard } from "@/components/media/VideoCard";
import { NewsCard } from "@/components/news/NewsCard";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getHomepageData } from "@/lib/data/home";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary, type Dictionary } from "@/lib/i18n/dictionaries";
import type { NewsCardData } from "@/types/news";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, pageMetadata, publisherJsonLd } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return { ...pageMetadata({ locale: lang, path: "/", title: t.brand.full, description: t.brand.about }), title: { absolute: `${t.brand.full} — ${t.brand.tagline}` } };
}

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const data = await getHomepageData(lang);
  const href = (path: string) => localizePath(lang, path);
  const sectionTitle = (slug: string) => data.names[slug] ?? slug;

  const [mpLead, ...mpRest] = data.sections.madhyaPradesh;
  const [videoLead, ...videoRest] = data.videos;
  const [galleryLead, ...galleryRest] = data.galleries;

  return (
    <>
      <JsonLd
        data={[
          { "@context": "https://schema.org", "@type": "WebSite", name: t.brand.full, url: absoluteUrl(href("/")), inLanguage: lang === "en" ? "en-IN" : "hi-IN" },
          { "@context": "https://schema.org", ...publisherJsonLd() },
        ]}
      />
      {/* ---------- Breaking news ticker ---------- */}
      <BreakingTicker items={data.breaking} t={t.home} />

      {!data.featured && (
        <Container className="py-16">
          <p className="rounded-lg border border-dashed border-silver-300 p-10 text-center text-lg text-silver-600">{t.home.noStories}</p>
        </Container>
      )}

      {/* ---------- Lead story, top stories, latest ---------- */}
      {data.featured && (
      <Container className="grid gap-8 py-6 lg:grid-cols-12 lg:py-8">
        <section aria-labelledby="top-stories" className="flex flex-col gap-6 lg:col-span-8">
          <h2 id="top-stories" className="sr-only">
            {t.home.topStories}
          </h2>
          <NewsCard article={data.featured} variant="featured" preload />
          <CardRow items={data.topStories} />
        </section>

        <section aria-label={t.home.latest} className="flex flex-col gap-2 lg:col-span-4">
          <SectionHeading title={t.home.latest} href={href("/latest")} linkLabel={t.ui.viewAll} />
          <ol className="flex flex-col divide-y divide-silver-200">
            {data.latest.map((a) => (
              <li key={a.slug} className="py-3.5">
                <NewsCard article={a} variant="horizontal" />
              </li>
            ))}
          </ol>
        </section>
      </Container>
      )}

      <Container>
        <AdSlot format="leaderboard" locale={lang} t={t.home} className="border-y border-silver-200 py-4" />
      </Container>

      {/* ---------- Madhya Pradesh + sidebar (trending, ad) ---------- */}
      <Container className="grid gap-10 py-10 lg:grid-cols-12">
        <section aria-label={sectionTitle("madhya-pradesh")} className="flex flex-col gap-6 lg:col-span-8">
          {mpLead && <SectionHeading title={sectionTitle("madhya-pradesh")} href={href("/madhya-pradesh")} linkLabel={t.ui.viewAll} />}
          {mpLead && (
          <div className="grid gap-6 md:grid-cols-2">
            {mpLead && <NewsCard article={mpLead} showExcerpt sizes="(min-width: 1024px) 400px, (min-width: 768px) 50vw, 100vw" />}
            <ul className="flex flex-col divide-y divide-silver-200">
              {mpRest.slice(0, 4).map((a) => (
                <li key={a.slug} className="py-3.5 first:pt-0">
                  <NewsCard article={a} variant="horizontal" />
                </li>
              ))}
            </ul>
          </div>
          )}
          <LocalStrip items={data.sections.local} title={sectionTitle("local")} href={href("/local")} t={t} />
        </section>

        <aside className="flex flex-col gap-8 lg:col-span-4">
          {data.trending.length > 0 && (
          <section aria-label={t.home.trending} className="rounded-lg border border-silver-200 bg-paper-warm p-5">
            <SectionHeading title={t.home.trending} as="h2" />
            <ol className="mt-1 flex flex-col divide-y divide-silver-200">
              {data.trending.map((a, i) => (
                <li key={a.slug}>
                  <NewsCard article={a} variant="compact" rank={i + 1} />
                </li>
              ))}
            </ol>
          </section>
          )}
          <AdSlot format="rectangle" locale={lang} t={t.home} className="lg:sticky lg:top-20" />
        </aside>
      </Container>

      {/* ---------- Video news (cinematic) ---------- */}
      {videoLead && (
      <section aria-label={t.home.videoNews} className="surface-cinematic py-12 text-white">
        <Container className="flex flex-col gap-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-4">
              <CinematicLogo className="size-16 shrink-0 rounded-lg ring-1 ring-white/15 sm:size-20" sizes="80px" />
              <div>
                <h2 className="font-headline text-2xl sm:text-3xl">{t.home.videoNews}</h2>
                <p className="mt-1 max-w-xl text-white/65">{t.home.videoIntro}</p>
              </div>
            </div>
            <Button href={href("/videos")} variant="outline-inverse" className="self-start sm:self-auto">
              <PlaySquare aria-hidden="true" />
              {t.home.watchAll}
            </Button>
          </div>
          <div className="grid gap-8 lg:grid-cols-12">
            {videoLead && <VideoCard video={videoLead} size="lg" className="lg:col-span-7" />}
            <div className="grid grid-cols-2 gap-x-4 gap-y-6 lg:col-span-5">
              {videoRest.slice(0, 4).map((v) => (
                <VideoCard key={v.slug} video={v} />
              ))}
            </div>
          </div>
        </Container>
      </section>
      )}

      {/* ---------- India | Politics ---------- */}
      {(data.sections.india.length > 0 || data.sections.politics.length > 0) && (
      <Container className="grid gap-10 py-12 lg:grid-cols-2">
        <CategoryColumn title={sectionTitle("india")} href={href("/india")} items={data.sections.india} t={t} />
        <CategoryColumn title={sectionTitle("politics")} href={href("/politics")} items={data.sections.politics} t={t} />
      </Container>
      )}

      {/* ---------- Astra Shorts preview ---------- */}
      {data.shorts.length > 0 && (
      <section aria-label={t.home.shortsTitle} className="border-y border-silver-200 bg-paper-warm py-12">
        <Container className="grid gap-6 lg:grid-cols-[17rem_1fr] lg:gap-8">
          <div className="surface-cinematic flex flex-col overflow-hidden rounded-xl text-white max-lg:flex-row max-lg:items-center">
            <CinematicLogo shape="wide" className="shrink-0 max-lg:w-40 lg:w-full" sizes="(min-width: 1024px) 272px, 160px" />
            <div className="flex flex-col gap-3 p-5">
              <h2 className="font-headline flex items-center gap-2 text-2xl">
                <Clapperboard className="size-6 text-blaze-400" aria-hidden="true" />
                {t.home.shortsTitle}
              </h2>
              <p className="text-sm text-white/70">{t.home.shortsIntro}</p>
              <Button href={href("/shorts")} variant="brand" className="self-start max-sm:hidden">
                {t.home.shortsCta}
              </Button>
            </div>
          </div>
          <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0">
            {data.shorts.slice(0, 5).map((s) => (
              <li key={s.id} className="w-[42vw] max-w-52 shrink-0 snap-start lg:w-auto lg:max-w-none">
                <ShortCard short={s} />
              </li>
            ))}
          </ul>
          <Button href={href("/shorts")} variant="brand" className="sm:hidden">
            <Clapperboard aria-hidden="true" />
            {t.home.shortsCta}
          </Button>
        </Container>
      </section>
      )}

      {/* ---------- Category blocks ---------- */}
      <Container className="py-12">
        <h2 className="sr-only">{t.home.moreNews}</h2>
        <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {data.categoryBlocks.map((block) => {
            const [first, ...rest] = block.items;
            if (!first) return null;
            return (
              <section key={block.slug} aria-label={sectionTitle(block.slug)} className="flex flex-col gap-4">
                <SectionHeading
                  title={sectionTitle(block.slug)}
                  href={href(`/${block.slug}`)}
                  linkLabel={t.ui.viewAll}
                  as="h3"
                  className="[&_h3]:text-lg"
                />
                <NewsCard article={first} />
                <ul className="flex flex-col divide-y divide-silver-200 border-t border-silver-200">
                  {rest.map((a) => (
                    <li key={a.slug}>
                      <NewsCard article={a} variant="compact" />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
          <AdSlot format="rectangle" locale={lang} t={t.home} className="sm:col-span-2 lg:col-span-1 lg:items-stretch" />
        </div>
      </Container>

      {/* ---------- Photo gallery ---------- */}
      {galleryLead && (
      <section aria-label={t.home.gallery} className="bg-silver-50 py-12">
        <Container className="flex flex-col gap-6">
          <SectionHeading title={t.home.gallery} href={href("/photos")} linkLabel={t.ui.viewAll} />
          <div className="grid auto-rows-[11rem] grid-cols-2 gap-3 sm:auto-rows-[13rem] lg:grid-cols-4">
            {galleryLead && (
              <GalleryCard gallery={galleryLead} photosLabel={t.home.photosCount} large className="col-span-2 row-span-2" />
            )}
            {galleryRest.slice(0, 4).map((g) => (
              <GalleryCard key={g.slug} gallery={g} photosLabel={t.home.photosCount} />
            ))}
          </div>
        </Container>
      </section>
      )}

      {/* ---------- Newsletter ---------- */}
      <section aria-label={t.home.newsletterTitle} className="surface-cinematic py-12 text-white">
        <Container className="grid items-center gap-8 md:grid-cols-[14rem_1fr] lg:grid-cols-[18rem_1fr] lg:gap-12">
          <CinematicLogo className="mx-auto w-48 rounded-xl ring-1 ring-white/15 md:w-full" sizes="(min-width: 1024px) 288px, 224px" />
          <div className="flex max-w-2xl flex-col gap-4">
            <h2 className="font-headline text-2xl text-balance sm:text-3xl">{t.home.newsletterTitle}</h2>
            <p className="text-white/70">{t.home.newsletterBody}</p>
            <NewsletterSignup t={t.home} />
          </div>
        </Container>
      </section>
    </>
  );
}

/* ---------------------------------------------------------------- sections */

/**
 * Three stories in a row: image cards from tablet up, compact thumbnail rows
 * on phones (keeps the mobile page short). Only one version is displayed.
 */
function CardRow({ items }: { items: NewsCardData[] }) {
  return (
    <>
      <ul className="flex flex-col divide-y divide-silver-200 sm:hidden">
        {items.map((a) => (
          <li key={a.slug} className="py-3.5 first:pt-0">
            <NewsCard article={a} variant="horizontal" />
          </li>
        ))}
      </ul>
      <div className="hidden gap-x-5 gap-y-8 sm:grid sm:grid-cols-3">
        {items.map((a) => (
          <NewsCard key={a.slug} article={a} />
        ))}
      </div>
    </>
  );
}

function CategoryColumn({
  title,
  href,
  items,
  t,
}: {
  title: string;
  href: string;
  items: NewsCardData[];
  t: Dictionary;
}) {
  const [lead, ...rest] = items;
  if (!lead) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-5">
      <SectionHeading title={title} href={href} linkLabel={t.ui.viewAll} />
      <NewsCard article={lead} showExcerpt sizes="(min-width: 1024px) 600px, 100vw" />
      <ul className="flex flex-col divide-y divide-silver-200">
        {rest.slice(0, 3).map((a) => (
          <li key={a.slug} className="py-3.5">
            <NewsCard article={a} variant="horizontal" />
          </li>
        ))}
      </ul>
    </section>
  );
}

function LocalStrip({
  items,
  title,
  href,
  t,
}: {
  items: NewsCardData[];
  title: string;
  href: string;
  t: Dictionary;
}) {
  if (items.length === 0) return null;
  return (
    <div className="mt-2 flex flex-col gap-4">
      <SectionHeading title={title} href={href} linkLabel={t.ui.viewAll} as="h3" className="[&_h3]:text-lg" />
      <CardRow items={items.slice(0, 3)} />
    </div>
  );
}

