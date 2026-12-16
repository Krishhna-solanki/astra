import { Quote } from "lucide-react";
import type { ReactNode } from "react";
import { ArticleMedia } from "@/components/article/ArticleMedia";
import { PhotoGallery } from "@/components/article/PhotoGallery";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import type { Article, Inline, MediaItem } from "@/types/article";

/** Editor formatting as React elements (built by lib/data/html — never raw HTML). */
function Rich({ nodes }: { nodes: Inline[] }) {
  return nodes.map((n, i) => {
    if ("br" in n) return <br key={i} />;
    let el: ReactNode = n.text;
    if (n.marks?.includes("b")) el = <strong className="font-bold text-ink">{el}</strong>;
    if (n.marks?.includes("i")) el = <em>{el}</em>;
    if (n.marks?.includes("u")) el = <u>{el}</u>;
    if (n.marks?.includes("s")) el = <s>{el}</s>;
    if (n.href) {
      const external = !n.href.startsWith("mailto:");
      el = (
        <a href={n.href} className="text-electric-600 underline underline-offset-2 hover:text-electric-700" {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}>
          {el}
        </a>
      );
    }
    return <span key={i}>{el}</span>;
  });
}

/**
 * Renders the story text with photos, galleries and videos placed between
 * paragraphs. Any media the editor attached but did not place in the text
 * (other than the cover) is collected in a "Photos & videos" section at the end,
 * so nothing uploaded is ever hidden.
 */
export function ArticleBody({ article, t }: { article: Article; t: Dictionary["article"] }) {
  const byId = new Map(article.media.map((m) => [m.id, m]));
  const placed = new Set<string>(article.cover ? [article.cover.id] : []);
  for (const b of article.body) {
    if (b.type === "media") placed.add(b.mediaId);
    if (b.type === "gallery") b.mediaIds.forEach((id) => placed.add(id));
  }
  const unplaced = article.media.filter((m) => !placed.has(m.id));
  const extraImages = unplaced.filter((m) => m.type === "image");
  const extraVideos = unplaced.filter((m) => m.type === "video");

  return (
    <div className="flex flex-col gap-6 text-[1.0625rem] text-ink/90 sm:text-[1.125rem]">
      {article.body.map((block, i) => {
        switch (block.type) {
          case "paragraph":
            return <p key={i}>{block.rich ? <Rich nodes={block.rich} /> : block.text}</p>;
          case "heading":
            return block.level === 3 ? (
              <h3 key={i} className="font-headline mt-1 text-xl text-navy-900">
                {block.rich ? <Rich nodes={block.rich} /> : block.text}
              </h3>
            ) : (
              <h2 key={i} className="font-headline mt-2 text-2xl text-navy-900">
                {block.rich ? <Rich nodes={block.rich} /> : block.text}
              </h2>
            );
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List key={i} className={`flex flex-col gap-2 pl-6 marker:text-flame-600 ${block.ordered ? "list-decimal" : "list-disc"}`}>
                {block.items.map((item, j) => (
                  <li key={j} className="pl-1">
                    <Rich nodes={item} />
                  </li>
                ))}
              </List>
            );
          }
          case "quote":
            return (
              <blockquote key={i} className="relative my-2 rounded-r-md border-l-4 border-flame-600 bg-flame-50/60 py-4 pr-5 pl-12">
                <Quote className="absolute top-4 left-4 size-5 text-flame-600" aria-hidden="true" />
                <p className="font-headline text-xl text-navy-900">{block.rich ? <Rich nodes={block.rich} /> : block.text}</p>
                {block.cite && <footer className="mt-2 text-sm text-silver-600">— {block.cite}</footer>}
              </blockquote>
            );
          case "media": {
            const media = byId.get(block.mediaId);
            return media ? <ArticleMedia key={i} media={media} t={t} /> : null;
          }
          case "gallery": {
            const images = block.mediaIds
              .map((id) => byId.get(id))
              .filter((m): m is MediaItem => m?.type === "image");
            return <PhotoGallery key={i} images={images} title={block.title} t={t} />;
          }
        }
      })}

      {unplaced.length > 0 && (
        <section aria-label={t.mediaSection} className="mt-4 flex flex-col gap-5 border-t border-silver-200 pt-6">
          <h2 className="font-headline text-xl text-navy-900">{t.mediaSection}</h2>
          {extraVideos.map((m) => (
            <ArticleMedia key={m.id} media={m} t={t} />
          ))}
          {extraImages.length > 0 && <PhotoGallery images={extraImages} t={t} />}
        </section>
      )}
    </div>
  );
}
