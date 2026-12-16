import Link from "next/link";
import { FileText } from "lucide-react";
import { Logo } from "@/components/brand/Logo";
import { editionPage, type Edition } from "@/lib/data/epaper";
import { formatEditionDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n/config";
import { localizePath } from "@/lib/i18n/config";
import { cn } from "@/lib/utils";

/**
 * An edition as a newspaper front page: page 1 as a picture when the PDF is on
 * Cloudinary, otherwise a branded masthead with the date.
 */
export function EditionCover({
  edition,
  locale,
  pagesLabel,
  size = "md",
  className,
}: {
  edition: Edition;
  locale: Locale;
  pagesLabel: string;
  size?: "lg" | "md";
  className?: string;
}) {
  const cover = editionPage(edition, 1, size === "lg" ? 900 : 480);
  const title = (locale === "en" && edition.titleEn) || edition.titleHi;
  const dateText = formatEditionDate(edition.date, locale);

  return (
    <article className={cn("group relative flex flex-col gap-3", className)}>
      <div className="relative aspect-[1/1.414] overflow-hidden rounded-md bg-white shadow-lg ring-1 shadow-navy-950/10 ring-silver-200 transition group-hover:-translate-y-0.5 group-hover:shadow-xl">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element -- Cloudinary renders the PDF page; next/image cannot resize it further
          <img src={cover} alt="" loading={size === "lg" ? "eager" : "lazy"} className="size-full object-cover object-top" />
        ) : (
          <div className="flex size-full flex-col">
            <div className="surface-cinematic flex flex-col items-center gap-2 px-4 py-5">
              <Logo className="h-10 w-auto sm:h-12" sizes="120px" />
              <span className="font-english text-[0.65rem] font-semibold tracking-[0.3em] text-white/70 uppercase">e-paper</span>
            </div>
            <div className="h-1 bg-linear-to-r from-flame-600 to-blaze-500" />
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-4 text-center">
              <FileText className="size-10 text-silver-300" aria-hidden="true" />
              <span className="font-headline text-lg text-navy-900">{dateText}</span>
            </div>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-0.5">
        <h3 className="font-headline text-navy-950">
          <Link href={localizePath(locale, `/epaper/${edition.date}`)} className="after:absolute after:inset-0 focus-visible:outline-none">
            {dateText}
          </Link>
        </h3>
        <p className="text-sm text-silver-600">
          {title ? `${title} · ` : ""}
          {edition.pages} {pagesLabel}
        </p>
      </div>
    </article>
  );
}
