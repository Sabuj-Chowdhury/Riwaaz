"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Container } from "@/components/shared/container";
import type { ProductDetail, Review, Size } from "@/types/api";
import { MobilePurchaseBar } from "./add-to-cart";
import { ProductBreadcrumb } from "./product-breadcrumb";
import { ProductGallery } from "./product-gallery";
import { ProductSummary } from "./product-summary";
import { ProductTabs } from "./product-tabs";
import { RelatedProducts } from "./related-products";
import { resolveProductSizes } from "../size-guide";

export function ProductDetailView({
  product,
  reviews,
}: {
  product: ProductDetail;
  reviews: Review[];
}) {
  const sizes = useMemo(() => resolveProductSizes(product.sizes), [product.sizes]);
  const [selectedSize, setSelectedSize] = useState<Size | "">("");
  const [sizeError, setSizeError] = useState(false);
  const sizeGroupRef = useRef<HTMLDivElement>(null);

  const handleSelectSize = useCallback((size: Size) => {
    setSelectedSize(size);
    setSizeError(false);
  }, []);

  const handleRequireSize = useCallback(() => {
    setSizeError(true);

    const node = sizeGroupRef.current;
    if (!node) return;

    const reduceMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    node.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "center",
    });
    node.focus({ preventScroll: true });
  }, []);

  return (
    <div className="pb-24 lg:pb-0">
      <Container className="pt-3 lg:pt-5">
        <ProductBreadcrumb
          name={product.name}
          collection={product.collections[0]}
        />

        <div className="mt-3 grid gap-8 lg:mt-5 lg:grid-cols-2 lg:gap-14">
          <ProductGallery name={product.name} images={product.images} />
          <div>
            <ProductSummary
              product={product}
              sizes={sizes}
              selectedSize={selectedSize}
              onSelectSize={handleSelectSize}
              sizeError={sizeError}
              sizeGroupRef={sizeGroupRef}
              onRequireSize={handleRequireSize}
            />
          </div>
        </div>

        <div className="mt-12 lg:mt-16">
          <ProductTabs product={product} reviews={reviews} />
        </div>
      </Container>

      <RelatedProducts products={product.related} />
      <MobilePurchaseBar
        product={product}
        sizes={sizes}
        selectedSize={selectedSize}
        onRequireSize={handleRequireSize}
      />
    </div>
  );
}
