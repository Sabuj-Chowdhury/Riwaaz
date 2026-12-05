"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Price } from "@/components/shared/price";
import { cloudinaryImage } from "@/lib/cloudinary";
import {
  cartLineTotal,
  MAX_QUANTITY,
  useCartStore,
  type CartItem,
} from "@/stores/cart";

const control =
  "flex size-11 items-center justify-center text-ink transition-colors hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export function CartLineItem({ item }: { item: CartItem }) {
  const increment = useCartStore((state) => state.increment);
  const decrement = useCartStore((state) => state.decrement);
  const removeItem = useCartStore((state) => state.removeItem);
  const itemLabel = item.size
    ? `${item.name}, size ${item.size}`
    : item.name;

  return (
    <li className="flex gap-4 border-b border-line py-5 first:pt-0 sm:gap-6">
      <Link
        href={`/products/${item.slug}`}
        className="relative block aspect-[3/4] w-20 shrink-0 overflow-hidden bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 sm:w-24"
        aria-label={`View ${itemLabel}`}
      >
        {item.image ? (
          <Image
            src={cloudinaryImage(item.image, 192)}
            alt={`${item.name} — Riwaaz`}
            fill
            sizes="(max-width: 640px) 80px, 96px"
            className="object-cover object-top"
          />
        ) : null}
      </Link>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg leading-6">
              <Link
                href={`/products/${item.slug}`}
                className="transition-opacity hover:opacity-60 focus-visible:outline-none focus-visible:underline focus-visible:underline-offset-4"
              >
                {item.name}
              </Link>
            </h2>
            {item.size ? (
              <p className="mt-1 text-sm text-body">Size: {item.size}</p>
            ) : null}
            <Price value={item.price} className="mt-1 block text-sm text-body" />
          </div>
          <button
            type="button"
            onClick={() => removeItem(item.lineId)}
            aria-label={`Remove ${itemLabel} from bag`}
            className="-mr-2 -mt-2 flex size-11 items-center justify-center text-body transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <Trash2 className="size-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
          <div
            className="inline-flex items-center border border-line"
            role="group"
            aria-label={`Quantity for ${itemLabel}`}
          >
            <button
              type="button"
              onClick={() => decrement(item.lineId)}
              aria-label={
                item.quantity <= 1
                  ? `Remove ${itemLabel} from bag`
                  : `Decrease quantity of ${itemLabel}`
              }
              className={control}
            >
              <Minus className="size-3.5" strokeWidth={1.8} />
            </button>
            <span
              className="min-w-8 text-center text-sm tabular-nums"
              aria-live="polite"
              aria-atomic="true"
            >
              {item.quantity}
            </span>
            <button
              type="button"
              onClick={() => increment(item.lineId)}
              disabled={item.quantity >= MAX_QUANTITY}
              aria-label={`Increase quantity of ${itemLabel}`}
              className={`${control} disabled:pointer-events-none disabled:opacity-40`}
            >
              <Plus className="size-3.5" strokeWidth={1.8} />
            </button>
          </div>

          <p className="text-right text-base font-medium">
            <span className="sr-only">Line total for {item.name}: </span>
            <Price value={cartLineTotal(item)} />
          </p>
        </div>
      </div>
    </li>
  );
}
