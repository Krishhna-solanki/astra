import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ShareButtons } from "@/components/article/ShareButtons";
import { VideoPlayer } from "@/components/article/VideoPlayer";
import { VideoCard } from "@/components/media/VideoCard";
import { Breadcrumbs } from "@/components/news/Breadcrumbs";
import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";
import { getVideo, getVideoSlugs, listVideos, toVideoCard } from "@/lib/data/videos";
import { formatDateTime } from "@/lib/format";
import { hasLocale, localizePath } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl, isoDuration, pageMetadata, publisherJsonLd } from "@/lib/seo";
import { youTubeEmbedUrl, youTubeId } from "@/lib/video";

/** Pre-renders the newest videos; others render on their first visit and are then cached. */
export async function generateStaticParams() {
  return (await getVideoSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/videos/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) return {};
  const video = await getVideo(slug, lang);
  if (!video) return {};
  const en = await getVideo(slug, "en");
  return pageMetadata({
    locale: lang,
    path: `/videos/${slug}`,
    title: video.title,
    description: video.description ?? video.title,
    languages: en?.lang === "en" ? ["hi", "en"] : ["hi"],
    image: video.poster ? { url: video.poster, alt: video.title } : undefined,
    type: "video.other",
  });
}

export default async function VideoPage({ params }: PageProps<"/[lang]/videos/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang)) notFound();
  const video = await getVideo(slug, lang);
  if (!video) notFound();

  // Labels follow the video's language (an English page may show a Hindi-only video).
  const t = getDictionary(video.lang);
  const ui = getDictionary(lang);
  const more = (await listVideos({ locale: lang, pageSize: 9 })).items.filter((v) => v.slug !== video.slug).slice(0, 8);
  const categoryHref = localizePath(video.lang, `/${video.category.slug}`);

  const ytId = video.source === "youtube" ? youTubeId(video.url) : null;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: video.title,
          description: video.description || video.title,
          thumbnailUrl: video.poster ? [absoluteUrl(video.poster)] : [absoluteUrl("/brand/astra-logo-cinematic.jpg")],
          uploadDate: video.publishedAt,
          duration: isoDuration(video.durationSec),
          inLanguage: video.lang === "en" ? "en-IN" : "hi-IN",
          ...(ytId ? { embedUrl: youTubeEmbedUrl(ytId).replace("?autoplay=1&", "?") } : { contentUrl: video.url }),
          url: absoluteUrl(localizePath(video.lang, `/videos/${video.slug}`)),
          publisher: publisherJsonLd(),
        }}
      />
      <section className="surface-cinematic pt-6 pb-10 text-white lg:pt-8">
        <Container>
          <div className="mx-auto flex max-w-5xl flex-col gap-6">
          <Breadcrumbs
            label={t.article.breadcrumb}
            tone="inverse"
            items={[
              { label: t.nav.home, href: localizePath(video.lang, "/") },
              { label: t.nav.videos, href: localizePath(video.lang, "/videos") },
              { label: video.title },
            ]}
          />
          <VideoPlayer
            media={{ id: video.slug, type: "video", source: video.source, url: video.url, thumbnail: video.poster, caption: video.title, order: 0 }}
            labels={t.article}
            preload
          />
          </div>
        </Container>
      </section>

      <Container className="py-8">
        <article lang={video.lang} className="mx-auto flex max-w-5xl flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={categoryHref} className="rounded-sm">
              <Badge tone="category">{video.category.name}</Badge>
            </Link>
          </div>
          <h1 className="font-headline text-[1.8rem] text-balance text-navy-950 sm:text-4xl">{video.title}</h1>
          <div className="flex flex-col gap-4 border-y border-silver-200 py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-silver-600">
              {video.author && <span className="font-bold text-navy-900">{video.author} · </span>}
              <time dateTime={video.publishedAt}>
                {t.article.published}: {formatDateTime(video.publishedAt, video.lang)}
              </time>
            </p>
            <ShareButtons title={video.title} t={t.article} size="sm" />
          </div>
          {video.description && <p className="text-lg whitespace-pre-line text-silver-800">{video.description}</p>}
        </article>
      </Container>

      {more.length > 0 && (
        <section aria-label={ui.media.moreVideos} className="surface-cinematic py-10 text-white">
          <Container className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-2xl">{ui.media.moreVideos}</h2>
              <Link href={localizePath(lang, "/videos")} className="text-sm font-semibold text-blaze-300 hover:underline">
                {ui.home.watchAll}
              </Link>
            </div>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
              {more.map((v) => (
                <VideoCard key={v.slug} video={toVideoCard(v)} />
              ))}
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
