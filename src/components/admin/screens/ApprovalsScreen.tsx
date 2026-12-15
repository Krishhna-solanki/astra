"use client";

import { Clock, Image as ImageIcon, Video } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { ArticleStatusPill, categoryName, StoryTitle, userName } from "../common";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { EmptyState, PageHeader, Panel } from "../ui";

export function ApprovalsScreen() {
  const { t, lang, fmtDateTime } = useT();
  const A = t.approvals;
  return (
    <RequirePermission permission="articles.publish">
      {({ state }) => {
        const queue = state.articles
          .filter((a) => a.status === "pending")
          .sort((a, b) => Date.parse(a.submittedAt ?? a.updatedAt) - Date.parse(b.submittedAt ?? b.updatedAt));
        const returned = state.articles.filter((a) => a.status === "changes_requested");

        return (
          <>
            <PageHeader title={A.title} description={A.intro} />
            {queue.length === 0 ? (
              <EmptyState title={A.empty}>{A.emptyHint}</EmptyState>
            ) : (
              <ul className="flex flex-col gap-3">
                {queue.map((a) => {
                  const author = state.users.find((u) => u.id === a.authorId);
                  const images = a.media.filter((m) => m.type === "image").length;
                  const videos = a.media.filter((m) => m.type === "video").length;
                  return (
                    <li key={a.id} className="flex flex-col gap-3 rounded-lg border border-silver-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
                      <div className="min-w-0 flex-1">
                        <p className="font-headline text-lg text-navy-950"><StoryTitle article={a} /></p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-silver-600">
                          <span>
                            {userName(state, a.authorId, t)}
                            {author?.district && `, ${author.district}`}
                          </span>
                          <span>{categoryName(state, a.category, lang)}</span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3.5" aria-hidden="true" /> {fmtDateTime(a.submittedAt)}
                          </span>
                          {images > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <ImageIcon className="size-3.5" aria-hidden="true" /> {images}
                            </span>
                          )}
                          {videos > 0 && (
                            <span className="inline-flex items-center gap-1">
                              <Video className="size-3.5" aria-hidden="true" /> {videos}
                            </span>
                          )}
                          {a.en && <span lang="en">+ English</span>}
                        </p>
                      </div>
                      <Button href={`/admin/articles/${a.id}`} variant="secondary">
                        {A.review}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            )}

            {returned.length > 0 && (
              <Panel title={A.withReporter} className="mt-8">
                <ul className="divide-y divide-silver-100">
                  {returned.map((a) => (
                    <li key={a.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
                      <div className="min-w-0 flex-1">
                        <Link href={`/admin/articles/${a.id}`} className="font-semibold text-navy-950 hover:text-flame-700">
                          <StoryTitle article={a} />
                        </Link>
                        <p className="text-sm text-silver-600">
                          {userName(state, a.authorId, t)} · {A.note(a.reviewNote ?? "")}
                        </p>
                      </div>
                      <ArticleStatusPill status={a.status} />
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
          </>
        );
      }}
    </RequirePermission>
  );
}
