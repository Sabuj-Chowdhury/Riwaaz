"use client";

import { startTransition, useEffect, useId, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQueryStates } from "nuqs";
import { Check } from "lucide-react";
import type { Collection, StockStatus } from "@/types/api";
import { cn } from "@/lib/utils";
import { catalogParsers } from "../catalog-parsers";
import {
  parsePriceInput,
  PRICE_PRESETS,
  pricePresetFor,
  STOCK_OPTIONS,
  type CatalogUrlState,
} from "../search-params";

interface FilterDraft {
  collection: string | null;
  minPrice: string;
  maxPrice: string;
  stockStatus: StockStatus | null;
}

function draftFromState(
  state: Pick<CatalogUrlState, "collection" | "minPrice" | "maxPrice" | "stockStatus">,
): FilterDraft {
  return {
    collection: state.collection,
    minPrice: state.minPrice != null ? String(state.minPrice) : "",
    maxPrice: state.maxPrice != null ? String(state.maxPrice) : "",
    stockStatus: state.stockStatus,
  };
}

function liveDraftFromUrl(): { signature: string; draft: FilterDraft } {
  if (typeof window === "undefined") {
    return {
      signature: "",
      draft: {
        collection: null,
        minPrice: "",
        maxPrice: "",
        stockStatus: null,
      },
    };
  }

  const params = new URLSearchParams(window.location.search);
  const collection = params.get("collection");
  const minPrice = params.get("minPrice") ?? "";
  const maxPrice = params.get("maxPrice") ?? "";
  const stockStatusRaw = params.get("stockStatus");
  const stockStatus: StockStatus | null =
    stockStatusRaw === "IN_STOCK" || stockStatusRaw === "OUT_OF_STOCK"
      ? stockStatusRaw
      : null;

  return {
    signature: [collection ?? "", minPrice, maxPrice, stockStatus ?? ""].join("|"),
    draft: {
      collection: collection || null,
      minPrice,
      maxPrice,
      stockStatus,
    },
  };
}

export function FilterPanel({
  collections,
  onApplied,
  className,
}: {
  collections: Collection[];
  onApplied?: () => void;
  className?: string;
}) {
  const searchParams = useSearchParams();
  // Remount the form when the URL filter state changes (e.g. a chip removal).
  // This is what prevents a stale draft from resurrecting a cleared filter.
  const filterKey = [
    searchParams.get("collection") ?? "",
    searchParams.get("minPrice") ?? "",
    searchParams.get("maxPrice") ?? "",
    searchParams.get("stockStatus") ?? "",
  ].join("|");

  // Derive the first draft from the URL on both server and client so hydration
  // matches. `liveDraftFromUrl` then handles remount timing on the client.
  const stockStatusRaw = searchParams.get("stockStatus");
  const initialDraft: FilterDraft = {
    collection: searchParams.get("collection") || null,
    minPrice: searchParams.get("minPrice") ?? "",
    maxPrice: searchParams.get("maxPrice") ?? "",
    stockStatus:
      stockStatusRaw === "IN_STOCK" || stockStatusRaw === "OUT_OF_STOCK"
        ? stockStatusRaw
        : null,
  };

  return (
    <FilterPanelForm
      key={filterKey}
      filterKey={filterKey}
      initialDraft={initialDraft}
      collections={collections}
      onApplied={onApplied}
      className={className}
    />
  );
}

function FilterPanelForm({
  filterKey,
  initialDraft,
  collections,
  onApplied,
  className,
}: {
  filterKey: string;
  initialDraft: FilterDraft;
  collections: Collection[];
  onApplied?: () => void;
  className?: string;
}) {
  const [params, setParams] = useQueryStates(catalogParsers, {
    history: "push",
    scroll: false,
    shallow: false,
  });
  const id = useId();
  const collectionHeadingId = `${id}-collection`;
  const priceHeadingId = `${id}-price`;
  const availabilityHeadingId = `${id}-availability`;
  const [draft, setDraftState] = useState<FilterDraft>(initialDraft);
  const filterSignature = [
    params.collection ?? "",
    params.minPrice ?? "",
    params.maxPrice ?? "",
    params.stockStatus ?? "",
  ].join("|");

  useEffect(() => {
    // Re-sync the draft when the URL changes outside this panel (for example
    // an active chip is removed). Without this, a stale draft can re-apply a
    // just-cleared filter.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDraftState(
      draftFromState({
        collection: params.collection,
        minPrice: params.minPrice,
        maxPrice: params.maxPrice,
        stockStatus: params.stockStatus,
      }),
    );
  }, [filterSignature, params.collection, params.minPrice, params.maxPrice, params.stockStatus]);

  function setDraft(updater: (current: FilterDraft) => FilterDraft) {
    setDraftState((current) => {
      const live = liveDraftFromUrl();
      const base = live.signature === filterKey ? current : live.draft;
      const next = updater(base);
      return next;
    });
  }

  function effectiveDraft(): FilterDraft {
    const live = liveDraftFromUrl();
    return live.signature === filterKey ? draft : live.draft;
  }

  const minPrice = parsePriceInput(draft.minPrice);
  const maxPrice = parsePriceInput(draft.maxPrice);
  const invalidRange = minPrice != null && maxPrice != null && minPrice > maxPrice;
  const selectedPreset = pricePresetFor(minPrice, maxPrice);

  function selectPreset(preset: (typeof PRICE_PRESETS)[number]) {
    const isActive = selectedPreset?.id === preset.id;
    setDraft((current) => ({
      ...current,
      minPrice: isActive || preset.min == null ? "" : String(preset.min),
      maxPrice: isActive || preset.max == null ? "" : String(preset.max),
    }));
  }

  function applyFilters() {
    const resolved = effectiveDraft();
    const resolvedMin = parsePriceInput(resolved.minPrice);
    const resolvedMax = parsePriceInput(resolved.maxPrice);
    const resolvedInvalid =
      resolvedMin != null && resolvedMax != null && resolvedMin > resolvedMax;

    if (resolvedInvalid) return;

    startTransition(() => {
      setParams({
        collection: resolved.collection,
        minPrice: resolvedMin,
        maxPrice: resolvedMax,
        stockStatus: resolved.stockStatus,
        limit: null,
      });
    });
    onApplied?.();
  }

  function clearFilters() {
    setDraftState({
      collection: null,
      minPrice: "",
      maxPrice: "",
      stockStatus: null,
    });
    startTransition(() => {
      setParams({
        collection: null,
        minPrice: null,
        maxPrice: null,
        stockStatus: null,
        limit: null,
      });
    });
    onApplied?.();
  }

  return (
    <div className={cn("space-y-7", className)}>
      <section aria-labelledby={collectionHeadingId}>
        <h3
          id={collectionHeadingId}
          className="text-xs uppercase tracking-widest text-body"
        >
          Collection
        </h3>
        <div className="mt-3 space-y-1" role="group" aria-labelledby={collectionHeadingId}>
          <CollectionOption
            label="All collections"
            selected={draft.collection == null}
            onSelect={() => setDraft((current) => ({ ...current, collection: null }))}
          />
          {collections.map((collection) => (
            <CollectionOption
              key={collection._id}
              label={collection.name}
              selected={draft.collection === collection.slug}
              onSelect={() =>
                setDraft((current) => ({ ...current, collection: collection.slug }))
              }
            />
          ))}
        </div>
      </section>

      <section aria-labelledby={priceHeadingId}>
        <h3 id={priceHeadingId} className="text-xs uppercase tracking-widest text-body">
          Price
        </h3>
        <div className="mt-3 space-y-1">
          {PRICE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              aria-pressed={selectedPreset?.id === preset.id}
              onClick={() => selectPreset(preset)}
              className={cn(
                "flex min-h-11 w-full items-center justify-between gap-3 border-b border-line py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                selectedPreset?.id === preset.id ? "text-ink" : "text-body hover:text-ink",
              )}
            >
              <span>{preset.label}</span>
              {selectedPreset?.id === preset.id ? (
                <Check className="size-4 shrink-0" aria-hidden />
              ) : null}
            </button>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <label className="min-w-0 space-y-1.5">
            <span className="text-xs text-body">Min</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              value={draft.minPrice}
              onChange={(event) =>
                setDraft((current) => ({ ...current, minPrice: event.target.value }))
              }
              placeholder="0"
              aria-label="Minimum price in BDT"
              className="h-11 w-full min-w-0 rounded-none border border-body/70 bg-transparent px-3 text-sm outline-none transition-colors focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="text-xs text-body">Max</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              value={draft.maxPrice}
              onChange={(event) =>
                setDraft((current) => ({ ...current, maxPrice: event.target.value }))
              }
              placeholder="Any"
              aria-label="Maximum price in BDT"
              className="h-11 w-full min-w-0 rounded-none border border-body/70 bg-transparent px-3 text-sm outline-none transition-colors focus-visible:border-ink focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            />
          </label>
        </div>
        {invalidRange ? (
          <p className="mt-2 text-xs text-ink" role="alert">
            Minimum price must be lower than maximum price.
          </p>
        ) : null}
      </section>

      <section aria-labelledby={availabilityHeadingId}>
        <h3
          id={availabilityHeadingId}
          className="text-xs uppercase tracking-widest text-body"
        >
          Availability
        </h3>
        <div className="mt-3 space-y-1">
          {STOCK_OPTIONS.map((option) => {
            const selected = draft.stockStatus === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    stockStatus: selected ? null : option.value,
                  }))
                }
                className={cn(
                  "flex min-h-11 w-full items-center justify-between gap-3 border-b border-line py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                  selected ? "text-ink" : "text-body hover:text-ink",
                )}
              >
                <span>{option.label}</span>
                {selected ? <Check className="size-4 shrink-0" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
      </section>

      <div className="sticky bottom-0 z-10 -mx-4 mt-4 space-y-2 border-t border-line bg-popover px-4 py-3">
        <button
          type="button"
          onClick={applyFilters}
          disabled={invalidRange}
          className="flex h-11 w-full items-center justify-center bg-ink px-6 text-sm text-white transition-colors hover:bg-ink/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Apply filters
        </button>
        <button
          type="button"
          onClick={clearFilters}
          className="flex h-11 w-full items-center justify-center border border-body/70 px-6 text-sm transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          Clear all
        </button>
      </div>
    </div>
  );
}

function CollectionOption({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "flex min-h-11 w-full items-center justify-between gap-3 border-b border-line py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        selected ? "text-ink" : "text-body hover:text-ink",
      )}
    >
      <span className="min-w-0 truncate">{label}</span>
      {selected ? <Check className="size-4 shrink-0" aria-hidden /> : null}
    </button>
  );
}
