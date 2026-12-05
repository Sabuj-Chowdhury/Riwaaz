"use client";

import { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import type { Collection } from "@/types/api";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { FilterPanel } from "./filter-panel";

export function CatalogFilterSheet({
  collections,
  activeFilterCount,
}: {
  collections: Collection[];
  activeFilterCount: number;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          className="flex h-11 items-center gap-2 border border-body/70 px-4 text-sm transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          <span>Filter</span>
          {activeFilterCount > 0 ? (
            <span className="flex size-5 items-center justify-center rounded-full bg-ink text-xs text-white">
              {activeFilterCount}
              <span className="sr-only"> active filters</span>
            </span>
          ) : null}
        </button>
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="gap-0 overflow-y-auto overscroll-contain p-0 data-[side=left]:w-80 data-[side=left]:sm:w-96"
      >
        <SheetHeader className="sticky top-0 z-10 flex-row items-center justify-between border-b border-line bg-popover p-4">
          <SheetTitle>Filters</SheetTitle>
          <SheetClose asChild>
            <button
              type="button"
              aria-label="Close filters"
              className="flex size-11 items-center justify-center transition-colors hover:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <X className="size-5" aria-hidden />
            </button>
          </SheetClose>
        </SheetHeader>
        <SheetDescription className="sr-only">
          Filter the collection by collection, price and availability.
        </SheetDescription>
        <div className="p-4 pb-0">
          <FilterPanel collections={collections} onApplied={() => setOpen(false)} />
        </div>
      </SheetContent>
    </Sheet>
  );
}
