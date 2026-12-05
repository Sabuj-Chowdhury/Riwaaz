import Link from "next/link";
import { Frown } from "lucide-react";
import { ProductGrid } from "@/components/shared/product-grid";
import type { ProductCard } from "@/types/api";

export function EmptyCart({ suggestions }: { suggestions: ProductCard[] }) {
  return (
    <div>
      <div className="flex flex-col items-center border border-line bg-cream px-6 py-16 text-center sm:py-20">
        <Frown className="size-8 text-ink" strokeWidth={1.2} aria-hidden="true" />
        <h2 className="mt-6 text-2xl leading-7 sm:text-3xl">Your bag is empty</h2>
        <p className="mt-3 max-w-md text-sm leading-6 text-body">
          Nothing here yet. Explore the current collection and add a piece when
          something feels right.
        </p>
        <Link
          href="/products"
          className="mt-7 inline-flex min-h-11 items-center justify-center bg-ink px-7 text-sm font-medium text-white transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          New in store
        </Link>
      </div>

      {suggestions.length > 0 ? (
        <section aria-labelledby="cart-suggestions-title" className="pt-12 lg:pt-16">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="cart-suggestions-title" className="text-xl leading-6">
              New in store
            </h2>
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center border-b border-current pb-0.5 text-sm font-medium transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Shop all
            </Link>
          </div>
          <div className="mt-4 lg:mt-6">
            <ProductGrid products={suggestions} />
          </div>
        </section>
      ) : null}

      <div className="mt-12 border-t border-line pt-6">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center text-sm text-body transition-colors hover:text-ink focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
