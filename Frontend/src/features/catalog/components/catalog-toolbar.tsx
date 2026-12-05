"use client";

import { startTransition } from "react";
import { useQueryStates } from "nuqs";
import { ArrowUpDown } from "lucide-react";
import type { Collection } from "@/types/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { catalogParsers } from "../catalog-parsers";
import { SORT_OPTIONS } from "../search-params";
import { CatalogFilterSheet } from "./catalog-filter-sheet";

export function CatalogToolbar({
  collections,
  activeFilterCount,
  total,
}: {
  collections: Collection[];
  activeFilterCount: number;
  total: number;
}) {
  const [params, setParams] = useQueryStates(catalogParsers, {
    history: "push",
    scroll: false,
    shallow: false,
  });
  const pieceLabel = total === 1 ? "piece" : "pieces";

  function changeSort(value: string) {
    const next = SORT_OPTIONS.find((option) => option.value === value);
    if (!next) return;
    startTransition(() => {
      setParams({ sort: next.value === "newest" ? null : next.value });
    });
  }

  return (
    <div className="flex items-center justify-between gap-3 py-2">
      <div className="flex min-w-0 items-center gap-3">
        <CatalogFilterSheet
          collections={collections}
          activeFilterCount={activeFilterCount}
        />
        {activeFilterCount > 0 ? (
          <p className="min-w-0 truncate text-xs uppercase tracking-widest text-body">
            {total} {pieceLabel}
          </p>
        ) : null}
      </div>

      <Select value={params.sort} onValueChange={changeSort}>
        <SelectTrigger
          aria-label="Sort products"
          className="h-11 min-w-0 shrink-0 rounded-none border-body/70 bg-transparent px-3 text-sm sm:w-56"
        >
          <span className="flex min-w-0 items-center gap-2">
            <ArrowUpDown className="size-4 shrink-0" aria-hidden />
            <span className="truncate">
              {SORT_OPTIONS.find((option) => option.value === params.sort)?.label ??
                "Newest"}
            </span>
          </span>
        </SelectTrigger>
        <SelectContent position="popper" align="end">
          {SORT_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
