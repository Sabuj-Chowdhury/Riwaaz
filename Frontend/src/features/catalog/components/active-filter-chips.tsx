"use client";

import { startTransition } from "react";
import { useQueryStates } from "nuqs";
import { X } from "lucide-react";
import type { Collection } from "@/types/api";
import { catalogParsers } from "../catalog-parsers";
import {
  priceRangeLabel,
  STOCK_OPTIONS,
} from "../search-params";

interface FilterChip {
  key: string;
  label: string;
  clear: {
    collection?: null;
    minPrice?: null;
    maxPrice?: null;
    stockStatus?: null;
    limit?: null;
  };
}

export function ActiveFilterChips({ collections }: { collections: Collection[] }) {
  const [params, setParams] = useQueryStates(catalogParsers, {
    history: "push",
    scroll: false,
    shallow: false,
  });

  const chips: FilterChip[] = [];

  if (params.collection) {
    const collectionName =
      collections.find((collection) => collection.slug === params.collection)?.name ??
      params.collection;
    chips.push({
      key: "collection",
      label: collectionName,
      clear: { collection: null, limit: null },
    });
  }

  if (params.minPrice != null || params.maxPrice != null) {
    chips.push({
      key: "price",
      label: priceRangeLabel(params.minPrice, params.maxPrice),
      clear: { minPrice: null, maxPrice: null, limit: null },
    });
  }

  if (params.stockStatus) {
    const stockLabel =
      STOCK_OPTIONS.find((option) => option.value === params.stockStatus)?.label ??
      params.stockStatus;
    chips.push({
      key: "stock",
      label: stockLabel,
      clear: { stockStatus: null, limit: null },
    });
  }

  if (chips.length === 0) return null;

  function clearAll() {
    startTransition(() => {
      setParams({
        collection: null,
        minPrice: null,
        maxPrice: null,
        stockStatus: null,
        limit: null,
      });
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2 pb-6">
      <span className="text-xs uppercase tracking-widest text-body">Active</span>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          onClick={() =>
            startTransition(() => {
              setParams(chip.clear);
            })
          }
          aria-label={`Remove ${chip.label} filter`}
          className="flex h-11 max-w-full items-center gap-2 border border-line px-3.5 text-sm transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <span className="min-w-0 truncate">{chip.label}</span>
          <X className="size-3.5 shrink-0" aria-hidden />
        </button>
      ))}
      <button
        type="button"
        onClick={clearAll}
        className="flex h-11 items-center px-2 text-sm text-body underline-offset-4 transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        Clear all
      </button>
    </div>
  );
}
