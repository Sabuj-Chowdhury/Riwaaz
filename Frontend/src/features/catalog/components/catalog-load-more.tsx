"use client";

import { startTransition } from "react";
import { useQueryStates } from "nuqs";
import { cn } from "@/lib/utils";
import { catalogParsers } from "../catalog-parsers";
import { MAX_LIMIT, PAGE_LIMIT } from "../search-params";

export function CatalogLoadMore({
  total,
  showing,
  limit,
}: {
  total: number;
  showing: number;
  limit: number;
}) {
  const [, setParams] = useQueryStates(catalogParsers, {
    history: "replace",
    scroll: false,
    shallow: false,
  });

  if (total === 0) return null;

  const remaining = Math.max(0, total - showing);
  const capped = remaining > 0 && limit >= MAX_LIMIT;
  const nextLimit = Math.min(MAX_LIMIT, limit + PAGE_LIMIT);

  if (remaining === 0) {
    return (
      <p className="pt-16 text-center text-xs uppercase tracking-widest text-body">
        All {total} {total === 1 ? "piece" : "pieces"} shown
      </p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 pt-16">
      <button
        type="button"
        disabled={capped}
        onClick={() =>
          startTransition(() => {
            setParams({ limit: nextLimit });
          })
        }
        className={cn(
          "flex h-12 min-w-48 items-center justify-center border border-ink px-8 text-sm transition-colors",
          capped
            ? "cursor-not-allowed border-line text-body"
            : "hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        )}
      >
        Load more
      </button>
      <p className="text-xs uppercase tracking-widest text-body">
        {showing} of {total} pieces
      </p>
      {capped ? (
        <p className="text-xs text-body">
          Showing the first {MAX_LIMIT} pieces. Narrow the filters to see more.
        </p>
      ) : null}
    </div>
  );
}
