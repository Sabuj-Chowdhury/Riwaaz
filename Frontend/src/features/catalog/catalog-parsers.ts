import { parseAsInteger, parseAsString, parseAsStringLiteral } from "nuqs";
import { PAGE_LIMIT, SORT_VALUES, STOCK_VALUES } from "./search-params";

/**
 * Client-side URL parsers. Kept separate from the pure catalog helpers so
 * Server Components can import search-param parsing without pulling in nuqs.
 */
export const catalogParsers = {
  collection: parseAsString,
  minPrice: parseAsInteger,
  maxPrice: parseAsInteger,
  stockStatus: parseAsStringLiteral(STOCK_VALUES),
  sort: parseAsStringLiteral(SORT_VALUES).withDefault("newest"),
  limit: parseAsInteger.withDefault(PAGE_LIMIT),
  search: parseAsString,
  q: parseAsString,
};
