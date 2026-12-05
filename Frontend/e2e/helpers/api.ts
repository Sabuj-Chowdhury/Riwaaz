import type {
  AdminUser,
  Collection,
  Hero,
  Homepage,
  PaginationMeta,
  ProductCard,
  ProductDetail,
  ProductStatus,
  Review,
  SiteSettings,
  StockStatus,
} from "../../src/types/api";
import type { AdminCredentials } from "./env";
import { stackUrls } from "./env";

interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ProductQuery {
  search?: string;
  collection?: string;
  minPrice?: number;
  maxPrice?: number;
  stockStatus?: StockStatus;
  sort?: "newest" | "price-asc" | "price-desc" | "name";
  page?: number;
  limit?: number;
  status?: ProductStatus;
}

export interface ProductListResult {
  data: ProductCard[];
  meta: PaginationMeta;
}

export interface AdminProductListItem extends ProductCard {
  status: ProductStatus;
}

export interface AdminProductListResult {
  data: AdminProductListItem[];
  meta: PaginationMeta;
}

export interface ProductReviewsResult {
  reviews: Review[];
  ratingAverage: number;
  reviewCount: number;
}

export interface AdminSession {
  accessToken: string;
  refreshToken: string;
  user: AdminUser;
}

export interface AdminHomepage {
  _id?: string;
  hero: Hero;
  sections: Array<{
    _id?: string;
    title: string;
    collection: string;
    limit: number;
    displayOrder: number;
    isActive: boolean;
    showShopAll: boolean;
  }>;
}

function requestUrl(path: string): string {
  return `${stackUrls.api}${path}`;
}

async function readEnvelope<T>(
  response: Response,
  label: string,
): Promise<ApiEnvelope<T>> {
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  const envelope = payload as ApiEnvelope<T> | null;
  if (!response.ok || !envelope || envelope.success !== true) {
    throw new Error(
      `API request failed: ${label} (HTTP ${response.status}).`,
    );
  }

  return envelope;
}

export async function apiGetEnvelope<T>(
  path: string,
  token?: string,
): Promise<ApiEnvelope<T>> {
  const response = await fetch(requestUrl(path), {
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  return readEnvelope<T>(response, path);
}

export async function apiGet<T>(path: string, token?: string): Promise<T> {
  const envelope = await apiGetEnvelope<T>(path, token);
  return envelope.data;
}

export async function apiDelete(path: string, token: string): Promise<void> {
  const response = await fetch(requestUrl(path), {
    method: "DELETE",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });

  await readEnvelope<unknown>(response, path);
}

async function apiMultipart<T>(
  method: "PATCH" | "POST",
  path: string,
  data: Record<string, unknown>,
  token: string,
): Promise<T> {
  const form = new FormData();
  form.append("data", JSON.stringify(data));

  const response = await fetch(requestUrl(path), {
    method,
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: form,
  });

  const envelope = await readEnvelope<T>(response, path);
  return envelope.data;
}

function buildProductQuery(query: ProductQuery): string {
  const params = new URLSearchParams();

  if (query.search) params.set("search", query.search);
  if (query.collection) params.set("collection", query.collection);
  if (query.minPrice != null) params.set("minPrice", String(query.minPrice));
  if (query.maxPrice != null) params.set("maxPrice", String(query.maxPrice));
  if (query.stockStatus) params.set("stockStatus", query.stockStatus);
  if (query.sort) params.set("sort", query.sort);
  if (query.status) params.set("status", query.status);
  params.set("page", String(query.page ?? 1));
  params.set("limit", String(query.limit ?? 12));

  return params.toString();
}

export async function getProducts(
  query: ProductQuery = {},
): Promise<ProductListResult> {
  const search = buildProductQuery(query);
  const envelope = await apiGetEnvelope<ProductCard[]>(
    `/products?${search}`,
  );

  return {
    data: envelope.data,
    meta:
      envelope.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 12,
        total: envelope.data.length,
        totalPage: 1,
      },
  };
}

export async function getProduct(slug: string): Promise<ProductDetail> {
  return apiGet<ProductDetail>(`/products/${encodeURIComponent(slug)}`);
}

export async function getCollections(): Promise<Collection[]> {
  return apiGet<Collection[]>("/collections");
}

export async function getHomepage(): Promise<Homepage> {
  return apiGet<Homepage>("/homepage");
}

export async function getSettings(): Promise<SiteSettings> {
  return apiGet<SiteSettings>("/settings");
}

export async function getProductReviews(
  slug: string,
): Promise<ProductReviewsResult> {
  return apiGet<ProductReviewsResult>(
    `/products/${encodeURIComponent(slug)}/reviews`,
  );
}

export async function loginAdmin(
  credentials: AdminCredentials,
): Promise<AdminSession> {
  const response = await fetch(requestUrl("/auth/login"), {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: credentials.username,
      password: credentials.password,
    }),
  });

  const envelope = await readEnvelope<AdminSession>(response, "/auth/login");
  return envelope.data;
}

export async function listAdminProducts(
  token: string,
  query: ProductQuery = {},
): Promise<AdminProductListResult> {
  const search = buildProductQuery(query);
  const envelope = await apiGetEnvelope<AdminProductListItem[]>(
    `/products/admin?${search}`,
    token,
  );

  return {
    data: envelope.data,
    meta:
      envelope.meta ?? {
        page: query.page ?? 1,
        limit: query.limit ?? 12,
        total: envelope.data.length,
        totalPage: 1,
      },
  };
}

export async function findAdminProductByName(
  token: string,
  name: string,
): Promise<AdminProductListItem | undefined> {
  const result = await listAdminProducts(token, {
    search: name,
    limit: 48,
  });
  return result.data.find((product) => product.name === name);
}

export async function deleteProduct(
  token: string,
  id: string,
): Promise<void> {
  await apiDelete(`/products/${encodeURIComponent(id)}`, token);
}

export async function updateProductStock(
  token: string,
  id: string,
  stockStatus: StockStatus,
): Promise<void> {
  await apiMultipart("PATCH", `/products/${encodeURIComponent(id)}`, {
    stockStatus,
  }, token);
}

export async function listAdminCollections(
  token: string,
): Promise<Collection[]> {
  return apiGet<Collection[]>("/collections/admin", token);
}

export async function deleteCollection(
  token: string,
  id: string,
): Promise<void> {
  await apiDelete(`/collections/${encodeURIComponent(id)}`, token);
}

export async function getAdminHomepage(
  token: string,
): Promise<AdminHomepage> {
  return apiGet<AdminHomepage>("/homepage/admin", token);
}

export async function updateHomepage(
  token: string,
  homepage: AdminHomepage,
): Promise<AdminHomepage> {
  return apiMultipart<AdminHomepage>("PATCH", "/homepage", {
    hero: homepage.hero,
    sections: homepage.sections.map((section) => ({
      title: section.title,
      collection: String(section.collection),
      limit: section.limit,
      displayOrder: section.displayOrder,
      isActive: section.isActive,
      showShopAll: section.showShopAll,
    })),
  }, token);
}

export async function updateSettings(
  token: string,
  settings: SiteSettings,
): Promise<SiteSettings> {
  return apiMultipart<SiteSettings>(
    "PATCH",
    "/settings",
    { ...settings },
    token,
  );
}

export async function deleteReview(
  token: string,
  id: string,
): Promise<void> {
  await apiDelete(`/reviews/${encodeURIComponent(id)}`, token);
}
