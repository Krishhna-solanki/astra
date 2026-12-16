import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui/Container";
import { ShortsFeed, ShortsFeedSkeleton, type FeedShort } from "@/components/video/ShortsFeed";
import { clock, getShorts } from "@/lib/data/videos";
import { hasLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/shorts">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = getDictionary(lang);
  return pageMetadata({ locale: lang, path: "/shorts", title: t.home.shortsTitle, description: t.home.shortsIntro });
}

/** Astra Shorts: vertical feed of short videos, newest first. ?v=<slug> opens one Short. */
export default async function ShortsPage({ params }: PageProps<"/[lang]/shorts">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = getDictionary(lang);
  const items: FeedShort[] = (await getShorts(lang, 50)).map((s) => ({
    slug: s.slug,
    lang: s.lang,
    title: s.title,
    category: s.category,
    source: s.source,
    url: s.url,
    poster: s.poster,
    duration: clock(s.durationSec),
  }));

  return (
    <div className="surface-cinematic text-white">
      <h1 className="sr-only">{t.home.shortsTitle}</h1>
      {items.length === 0 ? (
        <Container className="py-20">
          <p className="rounded-lg border border-dashed border-white/25 p-10 text-center text-white/70">{t.media.shortsEmpty}</p>
        </Container>
      ) : (
        <Suspense fallback={<ShortsFeedSkeleton label={t.listing.loading} />}>
          <ShortsFeed
            items={items}
            labels={{
              feed: t.media.shortsFeed,
              mute: t.media.mute,
              unmute: t.media.unmute,
              play: t.media.play,
              pause: t.media.pause,
              previous: t.media.previousShort,
              next: t.media.nextShort,
              share: t.article.share,
              copied: t.article.copied,
              tapForSound: t.media.tapForSound,
              videoUnsupported: t.article.videoUnsupported,
            }}
          />
        </Suspense>
      )}
    </div>
  );
}
