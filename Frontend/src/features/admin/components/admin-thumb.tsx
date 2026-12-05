import Image from "next/image";
import { cloudinaryImage } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";

export function AdminThumb({
  src,
  alt,
  className,
  size = 56,
}: {
  src?: string | null;
  alt: string;
  className?: string;
  size?: 40 | 56 | 72 | 96;
}) {
  const sizeClass = {
    40: "size-10",
    56: "size-14",
    72: "size-18",
    96: "size-24",
  }[size];

  if (!src) {
    return (
      <div
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-lg border border-line bg-cream-deep text-xs text-body",
          sizeClass,
          className,
        )}
      >
        —
      </div>
    );
  }

  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-lg border border-line bg-cream-deep", sizeClass, className)}>
      <Image
        src={cloudinaryImage(src, size * 2)}
        alt={alt}
        fill
        // Admin thumbnails are tiny and repeated in tables: let Cloudinary
        // serve the pre-sized asset directly instead of paying the image
        // optimizer round trip. The transform already caps the pixel size.
        unoptimized
        sizes={`${size}px`}
        className="object-cover"
      />
    </div>
  );
}
