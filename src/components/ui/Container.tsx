import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Centered page width with responsive side padding (16px → 24px → 32px). */
export function Container({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={cn("mx-auto w-full max-w-site px-4 sm:px-6 lg:px-8", className)} {...props} />
  );
}
