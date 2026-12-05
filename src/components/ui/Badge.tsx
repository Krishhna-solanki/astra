import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const tones = {
  /** Category label on light backgrounds. */
  category: "bg-flame-50 text-flame-700",
  /** Category label over images / dark sections. */
  "category-solid": "bg-flame-600 text-white",
  breaking: "bg-flame-600 text-white",
  live: "bg-flame-600 text-white",
  exclusive: "bg-gold-400 text-ink",
  navy: "bg-navy-800 text-white",
  muted: "bg-silver-100 text-silver-700",
  glass: "bg-black/55 text-white backdrop-blur-sm",
} as const;

export type BadgeTone = keyof typeof tones;

interface BadgeProps {
  tone?: BadgeTone;
  pulse?: boolean;
  className?: string;
  children: ReactNode;
}

export function Badge({ tone = "category", pulse, className, children }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-bold leading-5 tracking-wide uppercase [&_svg]:size-3.5",
        tones[tone],
        className,
      )}
    >
      {pulse && (
        <span className="relative flex size-2" aria-hidden="true">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-white" />
        </span>
      )}
      {children}
    </span>
  );
}
