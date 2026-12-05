import type { Size } from "@/types/api";

/** Canonical size order. `sizes` may be absent from older API responses. */
export const SIZE_OPTIONS: readonly Size[] = ["S", "M", "L"];

export interface SizeGuideRow {
  size: Size;
  long: string;
  body: string;
  chest: string;
  sleeve: string;
  neck: string;
}

/** All measurements are in inches. */
export const SIZE_GUIDE_ROWS: readonly SizeGuideRow[] = [
  { size: "S", long: "38", body: "40", chest: "16+", sleeve: "23+", neck: "15+" },
  { size: "M", long: "39", body: "42", chest: "17", sleeve: "24", neck: "16" },
  { size: "L", long: "40", body: "44", chest: "18", sleeve: "24+", neck: "16+" },
];

export const SIZE_GUIDE_COLUMNS = [
  { key: "long", label: "Long" },
  { key: "body", label: "Body" },
  { key: "chest", label: "Chest" },
  { key: "sleeve", label: "Sleeve" },
  { key: "neck", label: "Neck" },
] as const;

/**
 * Products created before the size field existed have no runtime `sizes`.
 * Fall back to the full S/M/L range so the selector and cart keep working.
 * An explicit empty array means the product is offered without size options.
 */
export function resolveProductSizes(
  sizes: readonly Size[] | null | undefined,
): Size[] {
  if (!Array.isArray(sizes)) return [...SIZE_OPTIONS];
  if (sizes.length === 0) return [];
  return SIZE_OPTIONS.filter((size) => sizes.includes(size));
}
