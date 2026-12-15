"use client";

import { Search } from "lucide-react";
import { useDeferredValue, useState } from "react";
import { cn } from "@/lib/utils";
import type { ActivityEntry } from "@/types/admin";
import { activityText, userName } from "../common";
import { useT } from "../i18n";
import { RequirePermission } from "../session";
import { EmptyState, Input, PageHeader } from "../ui";

const GROUPS: (ActivityEntry["targetType"] | "all")[] = ["all", "article", "user", "payment", "media", "category", "system"];

const PAGE = 50;

export function ActivityScreen() {
  const [group, setGroup] = useState<(typeof GROUPS)[number]>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const q = useDeferredValue(query.trim().toLowerCase());
  const { t, fmtDateTime, money } = useT();
  const A = t.activity;

  return (
    <RequirePermission permission="activity.view">
      {({ state }) => {
        const rows = state.activity
          .map((e) => ({ e, text: activityText(t, e.action, e.details, money), who: userName(state, e.actorId, t) }))
          .filter(({ e, text, who }) => (group === "all" || e.targetType === group) && (!q || text.toLowerCase().includes(q) || who.toLowerCase().includes(q)));
        return (
          <>
            <PageHeader title={A.title} description={A.intro} />
            <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 lg:mx-0 lg:px-0" role="tablist" aria-label={t.media.type}>
                {GROUPS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="tab"
                    aria-selected={group === g}
                    onClick={() => setGroup(g)}
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                      group === g ? "border-navy-800 bg-navy-800 text-white" : "border-silver-300 bg-white text-navy-800",
                    )}
                  >
                    {A.groups[g]}
                  </button>
                ))}
              </div>
              <div className="relative lg:w-72">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-silver-400" aria-hidden="true" />
                <Input type="search" aria-label={A.searchLabel} placeholder={A.searchPlaceholder} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
              </div>
            </div>
            {rows.length === 0 ? (
              <EmptyState title={A.empty} />
            ) : (
              <>
                <ol className="divide-y divide-silver-100 rounded-lg border border-silver-200 bg-white shadow-xs">
                  {rows.slice(0, limit).map(({ e, text, who }) => (
                    <li key={e.id} className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-3">
                      <time dateTime={e.at} className="shrink-0 text-xs text-silver-500 tabular-nums sm:w-36">
                        {fmtDateTime(e.at)}
                      </time>
                      <span className="font-semibold text-navy-950">{who}</span>
                      <span className="text-silver-700">{text}</span>
                    </li>
                  ))}
                </ol>
                {rows.length > limit && (
                  <button type="button" onClick={() => setLimit(limit + PAGE)} className="mt-3 text-sm font-semibold text-electric-600 hover:underline">
                    {t.common.showMore(rows.length - limit)}
                  </button>
                )}
              </>
            )}
          </>
        );
      }}
    </RequirePermission>
  );
}
