"use client";

import Link from "next/link";
import toast from "react-hot-toast";
import { Price } from "@/components/shared/price";
import { useHydrated } from "@/hooks/use-hydrated";
import { cartCount, cartSubtotal, useCartStore, type CartItem } from "@/stores/cart";
import type { ProductCard, SiteSettings } from "@/types/api";
import { CartLineItem } from "./cart-line-item";
import { CartIslandSkeleton } from "./cart-skeleton";
import { CartSummary } from "./cart-summary";
import { EmptyCart } from "./empty-cart";
import { OrderHandoff } from "./order-handoff";

function MobileOrderBar({ subtotal }: { subtotal: number }) {
  return (
    <div
      role="region"
      aria-label="Checkout summary"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white lg:hidden"
    >
      <div className="mx-auto flex h-16 max-w-page items-center justify-between gap-4 px-4 sm:px-6">
        <div>
          <span className="block text-xs uppercase tracking-widest text-body">
            Subtotal
          </span>
          <Price value={subtotal} className="block text-base font-medium" />
        </div>
        <a
          href="#place-order"
          className="inline-flex min-h-11 items-center justify-center bg-ink px-5 text-sm font-medium text-white transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Complete order
        </a>
      </div>
    </div>
  );
}

function FilledCart({
  settings,
  items,
}: {
  settings: SiteSettings;
  items: CartItem[];
}) {
  const clear = useCartStore((state) => state.clear);
  const count = cartCount(items);

  function handleClear() {
    clear();
    toast.success("Bag cleared", { position: "top-center" });
  }

  return (
    <div>
      <div className="grid gap-10 pt-8 lg:grid-cols-3 lg:items-start lg:gap-14 lg:pt-10">
        <section
          aria-labelledby="cart-items-title"
          className="min-w-0 lg:col-span-2"
        >
          <div className="flex items-baseline justify-between gap-4 border-b border-line pb-4">
            <h2 id="cart-items-title" className="text-xl leading-6">
              In your bag
            </h2>
            <p className="text-sm text-body">
              {count} {count === 1 ? "piece" : "pieces"}
            </p>
          </div>

          <ul className="mt-5">
            {items.map((item) => (
              <CartLineItem key={item.lineId} item={item} />
            ))}
          </ul>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center border-b border-current pb-0.5 text-sm font-medium transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Continue shopping
            </Link>
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex min-h-11 items-center text-sm text-body transition-colors hover:text-ink focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
            >
              Clear bag
            </button>
          </div>
        </section>

        <aside className="min-w-0 space-y-5 lg:col-span-1">
          <CartSummary items={items} />
          <OrderHandoff items={items} settings={settings} />
        </aside>
      </div>

      <MobileOrderBar subtotal={cartSubtotal(items)} />
    </div>
  );
}

export function CartIsland({
  settings,
  suggestions,
}: {
  settings: SiteSettings;
  suggestions: ProductCard[];
}) {
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);

  if (!hydrated) return <CartIslandSkeleton />;
  if (items.length === 0) return <EmptyCart suggestions={suggestions} />;

  return <FilledCart settings={settings} items={items} />;
}
