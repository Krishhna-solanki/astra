import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

const variants = {
  /** Main action — fiery red from the logo. */
  primary:
    "bg-flame-600 text-white shadow-sm hover:bg-flame-700 active:bg-flame-800",
  /** Strong secondary — midnight navy. */
  secondary:
    "bg-navy-800 text-white shadow-sm hover:bg-navy-900 active:bg-navy-950",
  /** Signature gradient — use sparingly (one per screen). */
  brand:
    "bg-linear-to-r from-flame-600 to-blaze-500 text-white shadow-md shadow-flame-600/20 hover:from-flame-700 hover:to-blaze-600",
  outline:
    "border border-silver-300 bg-white text-ink hover:border-navy-800 hover:bg-silver-50",
  ghost: "text-navy-800 hover:bg-silver-100",
  /** For dark/cinematic sections. */
  inverse: "bg-white text-navy-900 hover:bg-silver-100",
  "outline-inverse":
    "border border-white/30 text-white hover:border-white hover:bg-white/10",
} as const;

const sizes = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-[0.95rem]",
  lg: "h-12 gap-2.5 px-6 text-base",
  icon: "size-10",
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

interface BaseProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

type ButtonAsButton = BaseProps &
  Omit<ComponentProps<"button">, keyof BaseProps> & { href?: undefined };
type ButtonAsLink = BaseProps &
  Omit<ComponentProps<typeof Link>, keyof BaseProps> & { href: string };

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(
    "inline-flex shrink-0 items-center justify-center rounded-md font-semibold whitespace-nowrap transition-colors duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-electric-500",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-[1.1em] [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}

/** Renders a <button>, or a Next.js <Link> when `href` is given. */
export function Button(props: ButtonAsButton | ButtonAsLink) {
  if (props.href !== undefined) {
    const { variant, size, className, children, ...rest } = props as ButtonAsLink;
    return (
      <Link className={buttonClasses(variant, size, className)} {...rest}>
        {children}
      </Link>
    );
  }
  const { variant, size, className, children, type = "button", ...rest } =
    props as ButtonAsButton;
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}
