import { apiBaseUrl } from "@/lib/api";
import type {
  ApiResponse,
  Collection,
  Homepage,
  PaginationMeta,
  ProductCard,
  ProductDetail,
  ProductFilters,
  Review,
  SiteSettings,
} from "@/types/api";

const PAGE_SIZE = 12;

interface ProductReviewsResponse {
  reviews: Review[];
  ratingAverage: number;
  reviewCount: number;
}

function buildQuery(
  values: Record<string, string | number | undefined>,
): string {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === "") continue;
    params.set(key, String(value));
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}

async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResponse<T>> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      Accept: "application/json",
      ...(init?.headers ?? {}),
    },
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<T>
    | null;

  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || "The store is temporarily unavailable.");
  }

  return payload;
}

export async function getProducts(
  filters: ProductFilters = {},
): Promise<{ data: ProductCard[]; meta: PaginationMeta }> {
  const query = buildQuery({
    search: filters.search,
    collection: filters.collection,
    minPrice: filters.minPrice,
    maxPrice: filters.maxPrice,
    stockStatus: filters.stockStatus,
    sort: filters.sort,
    page: filters.page ?? 1,
    limit: filters.limit ?? PAGE_SIZE,
  });

  const payload = await apiRequest<ProductCard[]>(`/products${query}`);

  return {
    data: payload.data ?? [],
    meta:
      payload.meta ?? {
        page: filters.page ?? 1,
        limit: filters.limit ?? PAGE_SIZE,
        total: payload.data?.length ?? 0,
        totalPage: 1,
      },
  };
}

export async function getProductBySlug(
  slug: string,
): Promise<ProductDetail | null> {
  const response = await fetch(
    `${apiBaseUrl}/products/${encodeURIComponent(slug)}`,
    { cache: "no-store", headers: { Accept: "application/json" } },
  );

  if (response.status === 404) return null;

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<ProductDetail>
    | null;

  if (!response.ok || !payload?.success) {
    throw new Error(payload?.message || "The product could not be loaded.");
  }

  return payload.data;
}

export async function getCollections(): Promise<Collection[]> {
  const payload = await apiRequest<Collection[]>("/collections");
  return payload.data ?? [];
}

export async function getHomepage(): Promise<Homepage> {
  const payload = await apiRequest<Homepage>("/homepage");
  return payload.data;
}

export async function getSettings(): Promise<SiteSettings> {
  const payload = await apiRequest<SiteSettings>("/settings");
  return payload.data;
}

export async function getReviewsForProduct(slug: string): Promise<Review[]> {
  const payload = await apiRequest<ProductReviewsResponse>(
    `/products/${encodeURIComponent(slug)}/reviews`,
  );

  return payload.data?.reviews ?? [];
}

export async function getFeaturedProducts(limit = 6): Promise<ProductCard[]> {
  const { data } = await getProducts({ limit: 48 });

  return data
    .filter((product) => product.isFeatured)
    .slice(0, Math.max(0, limit));
}

export interface ProductSearchResult {
  _id: string;
  name: string;
  slug: string;
  price: number;
  image: string;
}

export async function getProductSearchResults(
  query: string,
  limit = 8,
): Promise<ProductSearchResult[]> {
  const term = query.trim();
  if (term.length < 2) return [];

  const max = Math.min(12, Math.max(1, limit));
  const { data } = await getProducts({ search: term, limit: max });

  return data.slice(0, max).map((product) => ({
    _id: product._id,
    name: product.name,
    slug: product.slug,
    price: product.price,
    image: product.images[0] ?? "",
  }));
}
