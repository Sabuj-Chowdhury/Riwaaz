"use client";

import type { Ref } from "react";
import { cn } from "@/lib/utils";
import type { Size } from "@/types/api";
import { SizeGuideDialog } from "./size-guide-dialog";

export const SIZE_SELECTOR_ID = "product-size-selector";
export const SIZE_ERROR_ID = "product-size-error";

const sizeButtonClass =
  "inline-flex h-11 min-h-11 min-w-11 flex-1 items-center justify-center border text-sm font-medium uppercase tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

export function SizeSelector({
  sizes,
  value,
  onChange,
  error = false,
  className,
  ref,
}: {
  sizes: Size[];
  value: Size | "";
  onChange: (size: Size) => void;
  error?: boolean;
  className?: string;
  ref?: Ref<HTMLDivElement>;
}) {
  return (
    <div className={cn("mt-6", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-ink">Size</span>
        <SizeGuideDialog />
      </div>

      <div
        id={SIZE_SELECTOR_ID}
        ref={ref}
        role="group"
        aria-label="Select a size"
        aria-describedby={error ? SIZE_ERROR_ID : undefined}
        tabIndex={-1}
        className={cn(
          "mt-2 grid grid-cols-3 gap-2 scroll-mt-24 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          error && "ring-1 ring-ink ring-offset-2",
        )}
      >
        {sizes.map((size) => {
          const selected = value === size;

          return (
            <button
              key={size}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(size)}
              className={cn(
                sizeButtonClass,
                selected
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink hover:border-ink",
              )}
            >
              {size}
            </button>
          );
        })}
      </div>

      {error ? (
        <p id={SIZE_ERROR_ID} role="alert" className="mt-2 text-sm font-medium text-ink">
          Select a size
        </p>
      ) : null}
    </div>
  );
}
