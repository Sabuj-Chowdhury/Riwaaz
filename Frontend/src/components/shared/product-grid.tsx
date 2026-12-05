import type { ProductCard as ProductCardType } from "@/types/api";
import { cn } from "@/lib/utils";
import { ProductCard } from "./product-card";

export function ProductGrid({
  products,
  variant = "catalog",
  className,
}: {
  products: ProductCardType[];
  variant?: "home" | "catalog";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid",
        variant === "home"
          ? "grid-cols-2 gap-0.5 lg:grid-cols-3"
          : "grid-cols-2 gap-x-3.5 gap-y-8 md:grid-cols-3 xl:grid-cols-4",
        className,
      )}
    >
      {products.map((product, index) => (
        <ProductCard
          key={product._id}
          product={product}
          priority={index < 3}
        />
      ))}
    </div>
  );
}
