import Link from "next/link";
import type { RefObject } from "react";
import { Price } from "@/components/shared/price";
import type { ProductDetail, Size } from "@/types/api";
import { cn } from "@/lib/utils";
import { AddToCartButton } from "./add-to-cart";
import { ProductInfoBoxes } from "./product-info-boxes";
import { SizeSelector } from "./size-selector";

const categoryLinkClass =
  "underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export function ProductSummary({
  product,
  sizes,
  selectedSize,
  onSelectSize,
  sizeError,
  sizeGroupRef,
  onRequireSize,
}: {
  product: ProductDetail;
  sizes: Size[];
  selectedSize: Size | "";
  onSelectSize: (size: Size) => void;
  sizeError: boolean;
  sizeGroupRef: RefObject<HTMLDivElement | null>;
  onRequireSize: () => void;
}) {
  const inStock = product.stockStatus === "IN_STOCK";
  const primaryCollection = product.collections[0];

  return (
    <div className="flex flex-col">
      {product.collections.length > 0 ? (
        <p className="text-sm text-body">
          Category:{" "}
          {product.collections.map((collection, index) => (
            <span key={collection._id}>
              {index > 0 ? ", " : null}
              <Link
                href={`/products?collection=${encodeURIComponent(collection.slug)}`}
                className={categoryLinkClass}
              >
                {collection.name}
              </Link>
            </span>
          ))}
        </p>
      ) : null}

      <h1 className="mt-2 text-2xl leading-tight sm:text-3xl">{product.name}</h1>

      <span
        className={cn(
          "mt-3 inline-flex h-7 w-fit items-center border px-2.5 text-xs uppercase tracking-wide",
          inStock ? "border-ink text-ink" : "border-faint text-body",
        )}
      >
        {inStock ? "In Stock" : "Out of Stock"}
      </span>

      <Price value={product.price} className="mt-4 block text-2xl" />

      {sizes.length > 0 ? (
        <SizeSelector
          sizes={sizes}
          value={selectedSize}
          onChange={onSelectSize}
          error={sizeError}
          ref={sizeGroupRef}
        />
      ) : null}

      <div className="mt-4">
        <AddToCartButton
          product={product}
          sizes={sizes}
          selectedSize={selectedSize}
          onRequireSize={onRequireSize}
        />
      </div>

      {primaryCollection ? (
        <p className="mt-4 text-sm text-body">
          Category:{" "}
          <Link
            href={`/products?collection=${encodeURIComponent(primaryCollection.slug)}`}
            className={categoryLinkClass}
          >
            {primaryCollection.name}
          </Link>
        </p>
      ) : null}

      <ProductInfoBoxes
        deliveryInfo={product.deliveryInfo}
        returnPolicy={product.returnPolicy}
        className="mt-6"
      />
    </div>
  );
}
