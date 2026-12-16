import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Crumb {
  label: string;
  href?: string;
}

/** "Home › Category › …" trail. The last item is the current page (not a link). */
export function Breadcrumbs({
  items,
  label,
  className,
  tone = "default",
}: {
  items: Crumb[];
  label: string;
  className?: string;
  /** "inverse" for dark (cinematic) backgrounds. */
  tone?: "default" | "inverse";
}) {
  const dark = tone === "inverse";
  return (
    <nav aria-label={label} className={cn("text-sm", className)}>
      <ol className={cn("flex flex-wrap items-center gap-1", dark ? "text-white/65" : "text-silver-600")}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-1">
              {i > 0 && <ChevronRight className={cn("size-3.5 shrink-0", dark ? "text-white/40" : "text-silver-400")} aria-hidden="true" />}
              {item.href && !last ? (
                <Link href={item.href} className={cn("inline-flex items-center gap-1 font-medium", dark ? "hover:text-white" : "hover:text-flame-600")}>
                  {i === 0 && <Home className="size-3.5" aria-hidden="true" />}
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? "page" : undefined} className={cn("truncate", last && (dark ? "font-semibold text-white" : "font-semibold text-navy-900"))}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
