import type { ProductFilters, StockStatus } from "@/types/api";
import { formatPrice } from "@/lib/format";

export const PAGE_LIMIT = 16;
export const MAX_LIMIT = 48;

export const SORT_VALUES = ["newest", "price-asc", "price-desc", "name"] as const;
export type CatalogSort = (typeof SORT_VALUES)[number];

export const SORT_OPTIONS: ReadonlyArray<{ value: CatalogSort; label: string }> = [
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name", label: "Name: A to Z" },
];

export const STOCK_VALUES = ["IN_STOCK", "OUT_OF_STOCK"] as const;

export const STOCK_OPTIONS: ReadonlyArray<{ value: StockStatus; label: string }> = [
  { value: "IN_STOCK", label: "In stock" },
  { value: "OUT_OF_STOCK", label: "Out of stock" },
];

export interface CatalogUrlState {
  collection: string | null;
  minPrice: number | null;
  maxPrice: number | null;
  stockStatus: StockStatus | null;
  sort: CatalogSort;
  limit: number;
  search: string | null;
  q: string | null;
}

export interface PricePreset {
  id: string;
  label: string;
  min: number | null;
  max: number | null;
}

export const PRICE_PRESETS: ReadonlyArray<PricePreset> = [
  { id: "under-20000", label: "Under ৳20,000", min: null, max: 19999 },
  { id: "20000-30000", label: "৳20,000 – ৳30,000", min: 20000, max: 30000 },
  { id: "over-30000", label: "Over ৳30,000", min: 30001, max: null },
];

export function pricePresetFor(
  minPrice: number | null,
  maxPrice: number | null,
): PricePreset | null {
  return (
    PRICE_PRESETS.find((preset) => preset.min === minPrice && preset.max === maxPrice) ?? null
  );
}

export function priceRangeLabel(minPrice: number | null, maxPrice: number | null): string {
  const preset = pricePresetFor(minPrice, maxPrice);
  if (preset) return preset.label;
  if (minPrice != null && maxPrice != null) {
    return `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`;
  }
  if (minPrice != null) return `From ${formatPrice(minPrice)}`;
  if (maxPrice != null) return `Up to ${formatPrice(maxPrice)}`;
  return "";
}

export function normalizeLimit(value: number | null | undefined): number {
  if (value == null || !Number.isFinite(value) || value <= PAGE_LIMIT) return PAGE_LIMIT;
  if (value >= MAX_LIMIT) return MAX_LIMIT;
  return Math.min(MAX_LIMIT, Math.ceil(value / PAGE_LIMIT) * PAGE_LIMIT);
}

export function countActiveFilters(filters: ProductFilters): number {
  let count = 0;
  if (filters.collection) count += 1;
  if (filters.minPrice != null || filters.maxPrice != null) count += 1;
  if (filters.stockStatus) count += 1;
  return count;
}

function readParam(
  raw: Record<string, string | string[] | undefined>,
  key: string,
): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

function parsePrice(value: string | undefined): number | null {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.min(10_000_000, Math.round(parsed));
}

function parseSort(value: string | undefined): CatalogSort {
  return SORT_VALUES.find((sort) => sort === value) ?? "newest";
}

export interface ParsedCatalogParams {
  filters: ProductFilters;
}

export function parseCatalogSearchParams(
  raw: Record<string, string | string[] | undefined>,
): ParsedCatalogParams {
  const collection = readParam(raw, "collection")?.trim() || undefined;
  let minPrice = parsePrice(readParam(raw, "minPrice"));
  let maxPrice = parsePrice(readParam(raw, "maxPrice"));
  if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const stockValue = readParam(raw, "stockStatus");
  const stockStatus = STOCK_VALUES.find((value) => value === stockValue);
  const sort = parseSort(readParam(raw, "sort"));
  const limit = normalizeLimit(parsePrice(readParam(raw, "limit")));

  return {
    filters: {
      collection,
      minPrice: minPrice ?? undefined,
      maxPrice: maxPrice ?? undefined,
      stockStatus,
      sort,
      page: 1,
      limit,
    },
  };
}

export function parsePriceInput(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed);
}
