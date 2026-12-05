import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoVariant = "wordmark" | "lockup" | "emblem" | "favicon";
type LogoTone = "dark" | "light";

/**
 * Intrinsic sizes come from `scripts/logo/logo-manifest.json`. The brand files
 * are exact transparent PNG exports of the supplied artwork, so the component
 * only positions them and never redraws the mark.
 */
const dimensions: Record<
  LogoVariant,
  { width: number; height: number; display: number }
> = {
  wordmark: { width: 1208, height: 275, display: 160 },
  lockup: { width: 1208, height: 791, display: 240 },
  emblem: { width: 574, height: 526, display: 64 },
  favicon: { width: 512, height: 512, display: 32 },
};

/**
 * Admin-uploaded logo URLs live in the settings document. Ignore blanks and
 * anything that is not a local path or an http(s) URL so a bad setting can
 * never break the shared header or footer.
 */
export function resolveLogoSrc(source?: string | null): string | undefined {
  const value = source?.trim();

  if (!value) return undefined;
  if (value.startsWith("/") || /^https?:\/\//i.test(value)) return value;

  return undefined;
}

export function RiwaazLogo({
  variant = "wordmark",
  tone = "dark",
  src,
  width,
  widthClassName,
  className,
  priority = false,
}: {
  variant?: LogoVariant;
  tone?: LogoTone;
  /** Optional override, normally a settings logo. Falls back to the local asset. */
  src?: string | null;
  /** Fixed display width in pixels. Also sets the responsive `sizes` hint. */
  width?: number;
  /**
   * Responsive display width as Tailwind classes, e.g. `w-20 lg:w-25`. When set
   * the fixed `width` style is skipped so breakpoints can take over; pass a
   * `width` too only to describe the largest rendered size to `sizes`.
   */
  widthClassName?: string;
  className?: string;
  priority?: boolean;
}) {
  const size = dimensions[variant];
  const displayWidth = width ?? size.display;
  const color = tone === "light" ? "white" : "black";
  const override = resolveLogoSrc(src);
  const responsive = Boolean(widthClassName);

  // Next.js 16 renamed `priority` for images to `preload`; keep the public
  // prop for existing callers while using the new API internally. Local PNGs
  // go through the optimizer; admin overrides may be remote and stay as-is.
  return (
    <Image
      src={
        override ??
        (variant === "favicon"
          ? "/images/brand/favicon.png"
          : `/images/brand/riwaaz-${variant}-${color}.png`)
      }
      alt="Riwaaz"
      width={size.width}
      height={size.height}
      sizes={`${displayWidth}px`}
      preload={priority}
      unoptimized={Boolean(override)}
      className={cn("h-auto", responsive ? widthClassName : "w-auto", className)}
      style={responsive ? undefined : { width: displayWidth }}
    />
  );
}
