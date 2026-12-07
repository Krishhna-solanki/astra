import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

/** Page numbers to show: 1 … 4 5 6 … 12 */
function pageList(page: number, count: number): (number | "gap")[] {
  const pages = new Set([1, count, page - 1, page, page + 1].filter((p) => p >= 1 && p <= count));
  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

/** Numbered pagination using ?page=N (page 1 has the clean URL). */
export function Pagination({
  page,
  pageCount,
  basePath,
  t,
}: {
  page: number;
  pageCount: number;
  basePath: string;
  t: Dictionary["listing"];
}) {
  if (pageCount <= 1) return null;
  const href = (p: number) => (p <= 1 ? basePath : `${basePath}?page=${p}`);
  const item = "grid h-10 min-w-10 place-items-center rounded-md px-3 text-sm font-semibold transition-colors";

  return (
    <nav aria-label={t.pagination} className="flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link href={href(page - 1)} rel="prev" aria-label={t.previousPage} className={cn(item, "border border-silver-300 hover:border-navy-800")}>
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={cn(item, "border border-silver-200 text-silver-300")} aria-hidden="true">
          <ChevronLeft className="size-4" />
        </span>
      )}

      {pageList(page, pageCount).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1 text-silver-400" aria-hidden="true">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-label={`${t.page} ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={cn(
              item,
              "font-english tabular-nums",
              p === page ? "bg-flame-600 text-white" : "border border-silver-300 text-navy-900 hover:border-navy-800",
            )}
          >
            {p}
          </Link>
        ),
      )}

      {page < pageCount ? (
        <Link href={href(page + 1)} rel="next" aria-label={t.nextPage} className={cn(item, "border border-silver-300 hover:border-navy-800")}>
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span className={cn(item, "border border-silver-200 text-silver-300")} aria-hidden="true">
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
