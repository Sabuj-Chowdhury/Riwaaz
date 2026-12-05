"use client";

import { startTransition } from "react";
import { useQueryStates } from "nuqs";
import { catalogParsers } from "../catalog-parsers";

export function ClearFiltersButton({ label = "Clear filters" }: { label?: string }) {
  const [, setParams] = useQueryStates(catalogParsers, {
    history: "push",
    scroll: false,
    shallow: false,
  });

  return (
    <button
      type="button"
      onClick={() =>
        startTransition(() => {
          setParams({
            collection: null,
            minPrice: null,
            maxPrice: null,
            stockStatus: null,
            limit: null,
          });
        })
      }
      className="inline-flex h-11 items-center justify-center border border-ink px-6 text-sm transition-colors hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {label}
    </button>
  );
}
