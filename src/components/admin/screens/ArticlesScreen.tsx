"use client";

import { ExternalLink, Image as ImageIcon, PenSquare, Search, Video } from "lucide-react";
import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { Button } from "@/components/ui/Button";
import { can, canWriteNews } from "@/lib/admin/permissions";
import { isDemo } from "@/lib/admin/store";
import { articles as siteArticles } from "@/lib/mock/home-data";
import { cn } from "@/lib/utils";
import type { AdminArticle, ArticleStatus } from "@/types/admin";
import { ArticleStatusPill, categoryName, StoryTitle, userName } from "../common";
import { useT } from "../i18n";
import { RequireUser } from "../session";
import { EmptyState, Input, Notice, PageHeader, Select } from "../ui";

const PAGE_SIZE = 20;
const TABS: (ArticleStatus | "all")[] = ["all", "draft", "pending", "changes_requested", "published", "rejected", "archived"];

/** Demo mode: only these slugs exist on the website (its demo stories). With the database every published story is live. */
const LIVE_SLUGS = new Set(siteArticles.map((a) => a.slug));

export function ArticlesScreen() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const q = useDeferredValue(query.trim().toLowerCase());
  const { t, lang, fmtDateTime } = useT();
  const L = t.articles;

  return (
    <RequireUser>
      {({ state, user }) => {
        const all = can(user, "articles.viewAll");
        const scope = all ? state.articles : state.articles.filter((a) => a.authorId === user.id);
        const counts = Object.fromEntries(TABS.map((s) => [s, s === "all" ? scope.length : scope.filter((a) => a.status === s).length]));
        const filtered = scope.filter(
          (a: AdminArticle) =>
            (tab === "all" || a.status === tab) &&
            (!category || a.category === category) &&
            (!q || a.hi.title.toLowerCase().includes(q) || a.en?.title.toLowerCase().includes(q) || a.slug.includes(q)),
        );
        const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
        const current = Math.min(page, pages);
        const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

        return (
          <>
            <PageHeader
              title={all ? L.allTitle : L.mineTitle}
              description={all ? L.allIntro : L.mineIntro}
              actions={
                canWriteNews(user) ? (
                  <Button href="/admin/articles/new">
                    <PenSquare aria-hidden="true" /> {L.newShort}
                  </Button>
                ) : undefined
              }
            />

            <div className="no-scrollbar -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0" role="tablist" aria-label={L.byStatus}>
              {TABS.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={tab === s}
                  onClick={() => {
                    setTab(s);
                    setPage(1);
                  }}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                    tab === s ? "border-navy-800 bg-navy-800 text-white" : "border-silver-300 bg-white text-navy-800 hover:border-navy-800",
                  )}
                >
                  {s === "all" ? L.all : t.articleStatus[s]} <span className="opacity-70">{counts[s]}</span>
                </button>
              ))}
            </div>

            <div className="mb-4 flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-silver-400" aria-hidden="true" />
                <Input
                  type="search"
                  placeholder={L.searchPlaceholder}
                  aria-label={L.searchLabel}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  className="pl-9"
                />
              </div>
              <Select
                aria-label={L.category}
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className="sm:w-52"
              >
                <option value="">{L.allCategories}</option>
                {state.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c[lang]}
                  </option>
                ))}
              </Select>
            </div>

            {rows.length === 0 ? (
              <EmptyState title={L.noneFound}>{L.changeFilters}</EmptyState>
            ) : (
              <div className="overflow-hidden rounded-lg border border-silver-200 bg-white shadow-xs">
                <ul className="divide-y divide-silver-100">
                  {rows.map((a) => {
                    const images = a.media.filter((m) => m.type === "image").length;
                    const videos = a.media.filter((m) => m.type === "video").length;
                    return (
                      <li key={a.id} className="flex flex-col gap-2 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <Link href={`/admin/articles/${a.id}`} className="line-clamp-2 font-semibold text-navy-950 hover:text-flame-700">
                            <StoryTitle article={a} fallback={L.untitled} />
                          </Link>
                          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-silver-600">
                            {all && <span>{userName(state, a.authorId, t)}</span>}
                            <span>{categoryName(state, a.category, lang)}</span>
                            <span>{fmtDateTime(a.updatedAt)}</span>
                            {a.en && (
                              <span lang="en" className="rounded bg-silver-100 px-1.5 font-english font-semibold text-silver-700">
                                EN
                              </span>
                            )}
                            {images > 0 && (
                              <span className="inline-flex items-center gap-0.5" aria-label={L.photos(images)}>
                                <ImageIcon className="size-3.5" aria-hidden="true" />
                                {images}
                              </span>
                            )}
                            {videos > 0 && (
                              <span className="inline-flex items-center gap-0.5" aria-label={L.videos(videos)}>
                                <Video className="size-3.5" aria-hidden="true" />
                                {videos}
                              </span>
                            )}
                            {a.flags.breaking && <span className="font-bold text-flame-700">{L.breaking}</span>}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <ArticleStatusPill status={a.status} />
                          {a.status === "published" && (!isDemo || LIVE_SLUGS.has(a.slug)) && (
                            <a
                              href={`/news/${a.slug}`}
                              target="_blank"
                              rel="noopener"
                              className="text-silver-500 hover:text-electric-600"
                              aria-label={L.viewOnSite}
                              title={L.viewOnSite}
                            >
                              <ExternalLink className="size-4" />
                            </a>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {pages > 1 && (
              <nav className="mt-4 flex items-center justify-between text-sm" aria-label={t.common.pages}>
                <Button variant="outline" size="sm" disabled={current === 1} onClick={() => setPage(current - 1)}>
                  {t.common.prev}
                </Button>
                <span className="text-silver-600">
                  {t.common.pageOf(current, pages, filtered.length)}
                </span>
                <Button variant="outline" size="sm" disabled={current === pages} onClick={() => setPage(current + 1)}>
                  {t.common.nextPage}
                </Button>
              </nav>
            )}

            {isDemo && <Notice className="mt-6">{L.siteNotice}</Notice>}
          </>
        );
      }}
    </RequireUser>
  );
}
