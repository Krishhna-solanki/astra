import Image from "next/image";
import Link from "next/link";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

interface LogoProps {
  /** Where the logo links to (already localized). Omit for a non-link logo. */
  href?: string;
  /** Control size with a height class, e.g. "h-16". Width follows the aspect ratio. */
  className?: string;
  preload?: boolean;
  /** Pixel width hint for next/image srcset. */
  sizes?: string;
  /** Accessible name for the link, e.g. "Astra News Network — Home". */
  label?: string;
}

/**
 * The official ASTRA logo, used exactly as supplied (transparent PNG,
 * only the empty padding trimmed). Never recolour, stretch or redraw it.
 * It is designed for dark backgrounds; on white it still reads but the glow
 * is lost, so prefer navy/ink surfaces.
 */
export function Logo({ href, className, preload, sizes = "240px", label }: LogoProps) {
  const img = (
    <Image
      src={siteConfig.logo.src}
      width={siteConfig.logo.width}
      height={siteConfig.logo.height}
      alt="अस्त्र — Astra News Network"
      sizes={sizes}
      preload={preload}
      className={cn("h-14 w-auto select-none", className)}
    />
  );
  if (!href) return img;
  return (
    <Link href={href} className="inline-flex shrink-0 rounded-sm" aria-label={label ?? "अस्त्र — Astra News Network"}>
      {img}
    </Link>
  );
}
