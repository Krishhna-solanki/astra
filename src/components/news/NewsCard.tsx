import { SmartImage as Image } from "@/components/ui/SmartImage";
import Link from "next/link";
import { Clock, Images, Play, PlayCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/format";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { localizePath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";
import type { NewsCardData } from "@/types/news";

export type NewsCardVariant = "featured" | "standard" | "horizontal" | "compact";

interface NewsCardProps {
  article: NewsCardData;
  variant?: NewsCardVariant;
  /** Show the excerpt (standard/featured). */
  showExcerpt?: boolean;
  /** Rank number for trending lists (compact variant). */
  rank?: number;
  /** Load the image eagerly — use only for the first above-the-fold card. */
  preload?: boolean;
  /** next/image `sizes` hint; sensible defaults are set per variant. */
  sizes?: string;
  className?: string;
}

/**
 * One card component, four layouts (+ automatic text-only fallback). Labels, date format and typography follow
 * the article's own language, so Hindi and English cards can sit side by side.
 * Articles without an image fall back to a text-only layout automatically.
 */
export function NewsCard({
  article,
  variant = "standard",
  showExcerpt,
  rank,
  preload,
  sizes,
  className,
}: NewsCardProps) {
  const t = getDictionary(article.lang);
  const href = localizePath(article.lang, `/news/${article.slug}`);
  const hasImage = Boolean(article.image);

  const common = { article, href, t };

  if (variant === "compact") return <CompactCard {...common} rank={rank} className={className} />;
  if (variant === "horizontal")
    return (
      <HorizontalCard {...common} preload={preload} sizes={sizes ?? "160px"} className={className} />
    );
  if (!hasImage) return <TextCard {...common} showExcerpt={showExcerpt} className={className} />;
  if (variant === "featured")
    return (
      <FeaturedCard
        {...common}
        showExcerpt={showExcerpt ?? true}
        preload={preload}
        sizes={sizes ?? "(min-width: 1024px) 66vw, 100vw"}
        className={className}
      />
    );
  return (
    <StandardCard
      {...common}
      showExcerpt={showExcerpt}
      preload={preload}
      sizes={sizes ?? "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
      className={className}
    />
  );
}

/* ------------------------------------------------------------------ */

type T = ReturnType<typeof getDictionary>;

interface PartProps {
  article: NewsCardData;
  href: string;
  t: T;
  className?: string;
}

interface ImagePartProps extends PartProps {
  preload?: boolean;
  sizes: string;
  showExcerpt?: boolean;
}

/** The whole card is clickable through this stretched link on the headline. */
function HeadlineLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="after:absolute after:inset-0 after:z-10 focus-visible:outline-none">
      {children}
    </Link>
  );
}

function FlagBadges({ article, t }: { article: NewsCardData; t: T }) {
  return (
    <>
      {article.flags?.breaking && <Badge tone="breaking">{t.ui.breaking}</Badge>}
      {article.flags?.exclusive && <Badge tone="exclusive">{t.ui.exclusive}</Badge>}
    </>
  );
}

function Meta({ article, t, inverse }: { article: NewsCardData; t: T; inverse?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.8rem]",
        inverse ? "text-white/75" : "text-silver-600",
      )}
    >
      {article.reporter && (
        <span className={cn("font-semibold", inverse ? "text-white" : "text-navy-800")}>
          {t.ui.by ? `${t.ui.by} ` : ""}
          {article.reporter}
        </span>
      )}
      <time dateTime={article.publishedAt} className="inline-flex items-center gap-1">
        <Clock className="size-3.5" aria-hidden="true" />
        {formatDateTime(article.publishedAt, article.lang)}
      </time>
    </div>
  );
}

/** Small chips telling the reader the article has videos and/or photo galleries. */
function MediaChips({ article, t }: { article: NewsCardData; t: T }) {
  const videos = article.media?.videos ?? 0;
  const images = article.media?.images ?? 0;
  if (!videos && images < 2) return null;
  return (
    <div className="absolute bottom-2 left-2 z-[5] flex gap-1.5">
      {videos > 0 && (
        <Badge tone="glass" className="normal-case">
          <Play className="fill-current" aria-hidden="true" />
          <span>
            {videos} {t.ui.video}
          </span>
        </Badge>
      )}
      {images > 1 && (
        <Badge tone="glass" className="normal-case">
          <Images aria-hidden="true" />
          <span>
            {images} {t.ui.photos}
          </span>
        </Badge>
      )}
    </div>
  );
}

function CardImage({
  article,
  sizes,
  preload,
  className,
}: {
  article: NewsCardData;
  sizes: string;
  preload?: boolean;
  className?: string;
}) {
  if (!article.image) return null;
  return (
    <Image
      src={article.image.src}
      alt={article.image.alt}
      fill
      sizes={sizes}
      preload={preload}
      className={cn(
        "object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]",
        className,
      )}
    />
  );
}

/* ---- featured: big image, headline over a dark gradient ---- */
function FeaturedCard({ article, href, t, showExcerpt, preload, sizes, className }: ImagePartProps) {
  const hasVideo = (article.media?.videos ?? 0) > 0;
  return (
    <article
      lang={article.lang}
      className={cn("group relative isolate overflow-hidden rounded-lg bg-navy-950", className)}
    >
      <div className="relative aspect-4/3 sm:aspect-video">
        <CardImage article={article} sizes={sizes} preload={preload} />
        <div className="absolute inset-0 bg-linear-to-t from-ink via-ink/55 to-transparent" />
        {hasVideo && (
          <PlayCircle
            className="absolute top-4 right-4 size-11 text-white/90 drop-shadow-lg"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        )}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2.5 p-4 sm:p-6 lg:p-8">
        <div className="flex flex-wrap gap-2">
          <FlagBadges article={article} t={t} />
          <Badge tone="category-solid">{article.category.name}</Badge>
        </div>
        <h3 className="font-headline text-2xl text-white text-balance sm:text-3xl lg:text-4xl group-hover:text-gold-200">
          <HeadlineLink href={href}>{article.title}</HeadlineLink>
        </h3>
        {showExcerpt && article.excerpt && (
          <p className="line-clamp-2 max-w-3xl text-white/80 max-sm:hidden">{article.excerpt}</p>
        )}
        <Meta article={article} t={t} inverse />
      </div>
    </article>
  );
}

/* ---- standard: image on top, text below ---- */
function StandardCard({ article, href, t, showExcerpt, preload, sizes, className }: ImagePartProps) {
  return (
    <article lang={article.lang} className={cn("group relative flex flex-col gap-3", className)}>
      <div className="relative aspect-video overflow-hidden rounded-md bg-silver-100">
        <CardImage article={article} sizes={sizes} preload={preload} />
        <MediaChips article={article} t={t} />
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <FlagBadges article={article} t={t} />
          <span className="text-xs font-bold tracking-wide text-flame-600 uppercase">
            {article.category.name}
          </span>
        </div>
        <h3 className="font-headline line-clamp-3 text-lg text-navy-900 group-hover:text-flame-700">
          <HeadlineLink href={href}>{article.title}</HeadlineLink>
        </h3>
        {showExcerpt && article.excerpt && (
          <p className="line-clamp-2 text-[0.95rem] text-silver-600">{article.excerpt}</p>
        )}
        <Meta article={article} t={t} />
      </div>
    </article>
  );
}

/* ---- horizontal: thumbnail left, headline right (lists, sidebars).
        Without a photo it becomes a plain text row with a red accent. ---- */
function HorizontalCard({ article, href, t, preload, sizes, className }: ImagePartProps) {
  const hasVideo = (article.media?.videos ?? 0) > 0;
  return (
    <article
      lang={article.lang}
      className={cn(
        "group relative flex gap-3 sm:gap-4",
        !article.image && "border-l-[3px] border-flame-600 pl-3",
        className,
      )}
    >
      {article.image && (
        <div className="relative aspect-4/3 w-28 shrink-0 overflow-hidden rounded-md bg-silver-100 sm:w-36">
          <CardImage article={article} sizes={sizes} preload={preload} />
          {hasVideo && (
            <span className="absolute bottom-1.5 left-1.5 z-[5] grid size-7 place-items-center rounded-full bg-flame-600 text-white">
              <Play className="size-3.5 fill-current" aria-hidden="true" />
              <span className="sr-only">{t.ui.video}</span>
            </span>
          )}
        </div>
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-xs font-bold tracking-wide text-flame-600 uppercase">
          {article.category.name}
        </span>
        <h3 className="font-headline line-clamp-3 text-base text-navy-900 group-hover:text-flame-700">
          <HeadlineLink href={href}>{article.title}</HeadlineLink>
        </h3>
        <Meta article={article} t={t} />
      </div>
    </article>
  );
}

/* ---- compact: numbered text row (trending / most read) ---- */
function CompactCard({ article, href, t, rank, className }: PartProps & { rank?: number }) {
  return (
    <article lang={article.lang} className={cn("group relative flex gap-3 py-3", className)}>
      {rank !== undefined && (
        <span
          className="brand-text-gradient w-8 shrink-0 font-english text-3xl leading-none font-extrabold"
          aria-hidden="true"
        >
          {rank}
        </span>
      )}
      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="font-headline line-clamp-2 text-[0.98rem] text-navy-900 group-hover:text-flame-700">
          <HeadlineLink href={href}>{article.title}</HeadlineLink>
        </h3>
        <span className="text-xs text-silver-600">
          {article.category.name} · {formatDateTime(article.publishedAt, article.lang)}
        </span>
      </div>
      <span className="sr-only">{t.ui.readMore}</span>
    </article>
  );
}

/* ---- text-only: for articles published without any media ---- */
function TextCard({ article, href, t, showExcerpt, className }: PartProps & { showExcerpt?: boolean }) {
  return (
    <article
      lang={article.lang}
      className={cn(
        "group relative flex flex-col gap-2 rounded-md border border-silver-200 border-l-4 border-l-flame-600 bg-paper-warm p-4 transition-shadow hover:shadow-md",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <FlagBadges article={article} t={t} />
        <span className="text-xs font-bold tracking-wide text-flame-600 uppercase">
          {article.category.name}
        </span>
      </div>
      <h3 className="font-headline line-clamp-3 text-lg text-navy-900 group-hover:text-flame-700">
        <HeadlineLink href={href}>{article.title}</HeadlineLink>
      </h3>
      {(showExcerpt ?? true) && article.excerpt && (
        <p className="line-clamp-3 text-[0.95rem] text-silver-600">{article.excerpt}</p>
      )}
      <Meta article={article} t={t} />
    </article>
  );
}
