const bdt = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 0,
});

export function uniqueId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function uniqueName(prefix: string): string {
  return `${prefix} ${uniqueId()}`;
}

/** The order message uses `৳28,500` (no space) per API contract §11. */
export function formatOrderBdt(value: number): string {
  return `৳${bdt.format(Math.max(0, Math.round(value)))}`;
}

export function formatUiBdt(value: number): string {
  return `৳ ${bdt.format(Math.max(0, Math.round(value)))}`;
}
