import Image from "next/image";
import { siteConfig } from "@/lib/site";
import { cn } from "@/lib/utils";

interface CinematicLogoProps {
  className?: string;
  sizes?: string;
  /**
   * "square" shows the full artwork. "wide" (16:9) crops the empty top and
   * bottom of the background so the logo fits video-shaped slots — the logo
   * itself is never cut or altered.
   */
  shape?: "square" | "wide";
  /** Decorative when used as a thumbnail fallback next to a headline. */
  decorative?: boolean;
  preload?: boolean;
}

/**
 * The official cinematic logo artwork (logo on its own dark, glowing
 * background), used exactly as supplied. Use it where a dark brand moment is
 * wanted: video/shorts sections, newsletter band, house ads, and as the
 * thumbnail for media that has no poster.
 */
export function CinematicLogo({
  className,
  sizes = "400px",
  shape = "square",
  decorative,
  preload,
}: CinematicLogoProps) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-ink",
        shape === "square" ? "aspect-square" : "aspect-video",
        className,
      )}
    >
      <Image
        src={siteConfig.cinematicLogo.src}
        alt={decorative ? "" : "अस्त्र — Astra News Network"}
        fill
        sizes={sizes}
        preload={preload}
        className="object-cover object-[50%_45%]"
      />
    </div>
  );
}
