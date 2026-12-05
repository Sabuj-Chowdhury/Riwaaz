"use client";

import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { ProductCard as ProductCardType } from "@/types/api";
import { cloudinaryImage } from "@/lib/cloudinary";
import { cn } from "@/lib/utils";
import { Price } from "./price";

export function ProductCard({
  product,
  priority = false,
  className,
}: {
  product: ProductCardType;
  priority?: boolean;
  className?: string;
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: "start" });
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(product.images.length > 1);

  const update = useCallback(() => {
    if (!emblaApi) return;
    setCanPrev(emblaApi.canScrollPrev());
    setCanNext(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on("select", update);
    emblaApi.on("reInit", update);
    return () => {
      emblaApi.off("select", update);
      emblaApi.off("reInit", update);
    };
  }, [emblaApi, update]);

  return (
    <article className={cn("group relative min-w-0", className)}>
      <div className="relative aspect-[3/4] overflow-hidden bg-cream-deep">
        <div ref={emblaRef} className="h-full overflow-hidden">
          <div className="flex h-full touch-pan-y">
            {product.images.map((image, index) => (
              <div key={image} className="relative h-full min-w-0 flex-[0_0_100%]">
                <Link
                  href={`/products/${product.slug}`}
                  className="relative block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  aria-label={product.name}
                >
                  <Image
                    src={cloudinaryImage(image, 800)}
                    alt={
                      product.images.length > 1
                        ? `${product.name} — image ${index + 1} of ${product.images.length}`
                        : `${product.name} — Riwaaz`
                    }
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1280px) 33vw, 25vw"
                    loading={priority && index === 0 ? "eager" : "lazy"}
                    fetchPriority={priority && index === 0 ? "high" : "low"}
                    preload={priority && index === 0}
                    className="object-cover object-top"
                  />
                </Link>
              </div>
            ))}
          </div>
        </div>

        {product.images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => emblaApi?.scrollPrev()}
              disabled={!canPrev}
              aria-label={`Previous image of ${product.name}`}
              className="absolute left-2 top-1/2 z-20 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow-sm transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-0 lg:flex lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
            >
              <ChevronLeft className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => emblaApi?.scrollNext()}
              disabled={!canNext}
              aria-label={`Next image of ${product.name}`}
              className="absolute right-2 top-1/2 z-20 hidden size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink opacity-0 shadow-sm transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-0 lg:flex lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
            >
              <ChevronRight className="size-5" />
            </button>
          </>
        ) : null}
      </div>

      <div className="pt-2 text-center">
        <h3 className="text-base leading-5">
          <Link
            href={`/products/${product.slug}`}
            className="transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
          >
            {product.name}
          </Link>
        </h3>
        <Price value={product.price} className="mt-2.5 block text-sm" />
      </div>
    </article>
  );
}
