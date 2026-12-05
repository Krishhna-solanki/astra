import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  title: string;
  /** Optional "view all" link. */
  href?: string;
  linkLabel?: string;
  /** Use on dark/cinematic sections. */
  inverse?: boolean;
  as?: "h2" | "h3";
  className?: string;
}

/** Section title with the brand accent bar and an optional "view all" link. */
export function SectionHeading({
  title,
  href,
  linkLabel,
  inverse,
  as: Tag = "h2",
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex items-end justify-between gap-4 border-b pb-2",
        inverse ? "border-white/15" : "border-silver-200",
        className,
      )}
    >
      <Tag
        className={cn(
          "font-headline relative pl-3.5 text-xl sm:text-2xl",
          "before:absolute before:inset-y-1 before:left-0 before:w-1.5 before:rounded-full before:bg-linear-to-b before:from-flame-600 before:to-blaze-500",
          inverse ? "text-white" : "text-navy-900",
        )}
      >
        {title}
      </Tag>
      {href && linkLabel && (
        <Link
          href={href}
          className={cn(
            "group inline-flex shrink-0 items-center gap-0.5 text-sm font-semibold",
            inverse ? "text-gold-400 hover:text-gold-200" : "text-flame-600 hover:text-flame-700",
          )}
        >
          {linkLabel}
          <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}
