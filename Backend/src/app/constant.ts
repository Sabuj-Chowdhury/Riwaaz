export const excludeFields = [
  "search",
  "sort",
  "field",
  "page",
  "limit",
  "collection",
  "minPrice",
  "maxPrice",
  "stockStatus",
] as const;

export const paginationDefaults = {
  page: 1,
  limit: 12,
  maxLimit: 48,
} as const;
