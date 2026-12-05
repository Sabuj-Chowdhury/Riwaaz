"use client";

import { useHydrated } from "@/hooks/use-hydrated";
import { cartCount, useCartStore } from "@/stores/cart";

export function CartCount() {
  const hydrated = useHydrated();
  const items = useCartStore((state) => state.items);
  const count = hydrated ? cartCount(items) : 0;

  if (count === 0) return null;

  return (
    <span className="absolute -right-1.5 -top-1.5 flex min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold leading-none text-white">
      {count}
    </span>
  );
}
