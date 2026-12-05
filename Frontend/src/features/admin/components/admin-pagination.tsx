"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PaginationMeta } from "@/types/api";
import { cn } from "@/lib/utils";

export function AdminPagination({
  meta,
  onPageChange,
  busy = false,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  busy?: boolean;
}) {
  const canPrevious = meta.page > 1;
  const canNext = meta.page < meta.totalPage;

  return (
    <div className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
      <p className="text-xs text-body">
        Page {meta.page} of {meta.totalPage} · {meta.total} item{meta.total === 1 ? "" : "s"}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(meta.page - 1)}
          disabled={!canPrevious || busy}
          className={cn(
            "inline-flex h-11 items-center gap-1 rounded-lg border border-line px-3 text-sm font-medium text-ink transition-colors",
            "hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(meta.page + 1)}
          disabled={!canNext || busy}
          className={cn(
            "inline-flex h-11 items-center gap-1 rounded-lg border border-line px-3 text-sm font-medium text-ink transition-colors",
            "hover:bg-cream-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2",
            "disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          Next
          <ChevronRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
