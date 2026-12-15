"use client";

import { Badge } from "@/components/ui/Badge";
import { cldUrl } from "@/lib/media/cloudinary";
import { youTubeId, youTubeThumbnail } from "@/lib/video";
import type { AdminState, ArticleTranslation } from "@/types/admin";
import type { MediaItem } from "@/types/article";
import { userName } from "../common";
import { RichTextView } from "./RichText";

function Media({ item }: { item: MediaItem }) {
  const yt = item.source === "youtube" ? youTubeId(item.url) : null;
  return (
    <figure>
      {item.type === "image" ? (
        // eslint-disable-next-line @next/next/no-img-element -- preview of any host
        <img src={cldUrl(item.url, { width: 1200 })} alt={item.alt ?? ""} className="aspect-video w-full rounded-md bg-silver-100 object-cover" />
      ) : yt ? (
        <div className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element -- YouTube poster */}
          <img src={youTubeThumbnail(yt)} alt="" className="aspect-video w-full rounded-md object-cover" />
          <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-0.5 text-xs text-white">YouTube वीडियो</span>
        </div>
      ) : (
        <video src={item.url} poster={item.thumbnail} controls preload="metadata" className="aspect-video w-full rounded-md bg-ink" />
      )}
      {(item.caption || item.credit) && (
        <figcaption className="mt-1.5 text-sm text-silver-600">
          {item.caption}
          {item.credit && <span className="text-silver-500"> · {item.credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}

/** How the story will look to readers (layout of the public article page). */
export function ArticlePreview({
  state,
  lang,
  t,
  category,
  authorId,
  media,
  coverId,
  tags,
  flags,
}: {
  state: AdminState;
  lang: "hi" | "en";
  t: ArticleTranslation;
  category: string;
  authorId: string;
  media: MediaItem[];
  coverId?: string;
  tags: string[];
  flags: { breaking: boolean; exclusive: boolean };
}) {
  const cover = media.find((m) => m.id === coverId);
  const rest = media.filter((m) => m.id !== coverId);
  const cat = state.categories.find((c) => c.slug === category);

  return (
    <article lang={lang} className="mx-auto max-w-3xl">
      <div className="mb-3 flex flex-wrap gap-2">
        {flags.breaking && (
          <Badge tone="breaking" pulse>
            {lang === "hi" ? "ब्रेकिंग" : "Breaking"}
          </Badge>
        )}
        {flags.exclusive && <Badge tone="exclusive">{lang === "hi" ? "एक्सक्लूसिव" : "Exclusive"}</Badge>}
        <Badge>{cat ? cat[lang] : category}</Badge>
      </div>
      <h1 className="font-headline text-3xl text-navy-950 sm:text-4xl">{t.title || "(शीर्षक)"}</h1>
      {t.subtitle && <p className="mt-3 text-lg text-silver-700">{t.subtitle}</p>}
      <p className="mt-3 text-sm text-silver-600">{userName(state, authorId)}</p>
      {cover && (
        <div className="mt-5">
          <Media item={cover} />
        </div>
      )}
      <div className="mt-5">{t.bodyHtml ? <RichTextView html={t.bodyHtml} lang={lang} /> : <p className="text-silver-500">(खबर का मुख्य भाग खाली है)</p>}</div>
      {rest.length > 0 && (
        <section className="mt-8 border-t border-silver-200 pt-5">
          <h2 className="mb-3 text-lg font-bold text-navy-950">{lang === "hi" ? "फ़ोटो और वीडियो" : "Photos & videos"}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {rest.map((m) => (
              <Media key={m.id} item={m} />
            ))}
          </div>
        </section>
      )}
      {tags.length > 0 && (
        <ul className="mt-6 flex flex-wrap gap-2">
          {tags.map((tag) => (
            <li key={tag} className="rounded-full bg-silver-100 px-3 py-1 text-sm text-silver-700">
              #{tag}
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}
