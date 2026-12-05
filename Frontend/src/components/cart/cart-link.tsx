"use client";

import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useHydrated } from "@/hooks/use-hydrated";
import { cartCount, useCartStore } from "@/stores/cart";
import { CartCount } from "./cart-count";

/**
 * Header cart link. The accessible name includes the visible item count so
 * speech-input users can refer to the badge they see, while the link keeps the
 * familiar "Open cart" label for assistive tech and end-to-end tests.
 */
export function CartLink({ className }: { className?: string }) {
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);
  const count = hydrated ? cartCount(items) : 0;
  const label =
    count > 0
      ? `Open cart, ${count} ${count === 1 ? "item" : "items"}`
      : "Open cart";

  return (
    <Link href="/cart" aria-label={label} className={className}>
      <ShoppingBag className="size-5" strokeWidth={1.6} aria-hidden />
      <CartCount />
    </Link>
  );
}
