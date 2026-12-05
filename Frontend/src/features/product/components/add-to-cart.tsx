"use client";

import { useMemo } from "react";
import toast from "react-hot-toast";
import { Price } from "@/components/shared/price";
import { useCartStore } from "@/stores/cart";
import type { ProductCard, ProductDetail, Size } from "@/types/api";
import { resolveProductSizes } from "../size-guide";
import { cn } from "@/lib/utils";

function toCartProduct(product: ProductDetail): ProductCard {
  return {
    _id: product._id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    images: product.images,
    collections: product.collections,
    stockStatus: product.stockStatus,
    sizes: resolveProductSizes(product.sizes),
    isFeatured: product.isFeatured,
  };
}

const buttonClass =
  "inline-flex h-12 w-full items-center justify-center bg-ink px-6 text-base font-medium text-white transition-colors hover:bg-body focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-faint disabled:text-white";

export function AddToCartButton({
  product,
  sizes,
  selectedSize,
  onRequireSize,
  className,
}: {
  product: ProductDetail;
  sizes: Size[];
  selectedSize: Size | "";
  onRequireSize: () => void;
  className?: string;
}) {
  const addItem = useCartStore((state) => state.addItem);
  const cartProduct = useMemo(() => toCartProduct(product), [product]);
  const outOfStock = product.stockStatus === "OUT_OF_STOCK";

  const handleAdd = () => {
    if (outOfStock) return;

    if (sizes.length > 0 && !selectedSize) {
      onRequireSize();
      return;
    }

    addItem(cartProduct, selectedSize);
    toast.success(`${product.name} added to cart`);
  };

  return (
    <button
      type="button"
      onClick={handleAdd}
      disabled={outOfStock}
      aria-label={
        outOfStock
          ? `${product.name} is out of stock`
          : `Pre-order ${product.name}`
      }
      className={cn(buttonClass, className)}
    >
      {outOfStock ? "Out of Stock" : "Pre-Order"}
    </button>
  );
}

/**
 * Mobile-only purchase bar. It sits at the bottom edge while FE-02's
 * scroll-to-top control sits 96px above it, so the two never overlap.
 */
export function MobilePurchaseBar({
  product,
  sizes,
  selectedSize,
  onRequireSize,
}: {
  product: ProductDetail;
  sizes: Size[];
  selectedSize: Size | "";
  onRequireSize: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white px-4 py-3 lg:hidden">
      <div className="mx-auto flex max-w-page items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-body">{product.name}</p>
          <div className="flex flex-wrap items-center gap-x-2">
            <Price value={product.price} className="block text-base font-medium" />
            <span className="text-xs uppercase tracking-wide text-body">
              {selectedSize ? `Size ${selectedSize}` : "Select a size"}
            </span>
          </div>
        </div>
        <AddToCartButton
          product={product}
          sizes={sizes}
          selectedSize={selectedSize}
          onRequireSize={onRequireSize}
          className="h-11 w-auto min-w-36 px-5"
        />
      </div>
    </div>
  );
}
