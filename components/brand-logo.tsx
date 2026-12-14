/* eslint-disable @next/next/no-img-element -- static brand SVGs are served verbatim from /public */
import type { CSSProperties } from "react";

type BrandVariant = "horizontal" | "symbol";

const DIMENSIONS: Record<BrandVariant, { width: number; height: number }> = {
  horizontal: { width: 1000, height: 260 },
  symbol: { width: 386, height: 334 },
};

interface BrandLogoProps {
  variant?: BrandVariant;
  className?: string;
  style?: CSSProperties;
  alt?: string;
}

/**
 * Renders the canonical Navtally brand asset for the active theme.
 *
 * `navtally-*-light.svg` uses midnight navy (#08131F) and is shown on light
 * surfaces; `navtally-*-dark.svg` uses platinum white (#F4F7FA) and is shown on
 * dark surfaces. Both images are emitted and toggled with Tailwind's
 * class-based `dark:` variant, so the correct mark paints on the first frame
 * with no client JavaScript and no flash.
 */
export function BrandLogo({
  variant = "horizontal",
  className = "",
  style,
  alt = "",
}: BrandLogoProps) {
  const { width, height } = DIMENSIONS[variant];

  return (
    <>
      <img
        src={`/brand/navtally-${variant}-light.svg`}
        alt={alt}
        width={width}
        height={height}
        style={style}
        draggable={false}
        className={`${className} block dark:hidden`}
      />
      <img
        src={`/brand/navtally-${variant}-dark.svg`}
        alt={alt}
        width={width}
        height={height}
        style={style}
        draggable={false}
        className={`${className} hidden dark:block`}
      />
    </>
  );
}