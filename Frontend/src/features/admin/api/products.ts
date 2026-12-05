import { apiClient } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type {
  AdminProduct,
  AdminProductListItem,
  AdminProductListParams,
  Paginated,
  ProductWritePayload,
} from "../types";
import { ADMIN_PAGE_SIZE } from "../constants";
import { fallbackMeta, unwrap } from "./http";

function buildProductFormData(
  payload: ProductWritePayload,
  withUpdateFields: boolean,
): FormData {
  const data: Record<string, unknown> = { ...payload.input };

  if (withUpdateFields) {
    data.deleteImagesUrl = payload.deleteImagesUrl;
    if (payload.imagesOrder.length > 0) {
      data.imagesOrder = payload.imagesOrder;
    }
  }

  const form = new FormData();
  form.append("data", JSON.stringify(data));
  payload.files.forEach((file) => form.append("files", file));
  return form;
}

export async function listProducts(
  params: AdminProductListParams,
): Promise<Paginated<AdminProductListItem>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? ADMIN_PAGE_SIZE;

  const response = await apiClient.get<ApiResponse<AdminProductListItem[]>>(
    "/products/admin",
    {
      params: {
        search: params.search || undefined,
        status: params.status,
        stockStatus: params.stockStatus,
        collection: params.collection || undefined,
        sort: params.sort,
        page,
        limit,
      },
    },
  );

  const data = response.data.data;
  return {
    data,
    meta: response.data.meta ?? fallbackMeta(data.length, page, limit),
  };
}

export async function getProduct(slug: string): Promise<AdminProduct> {
  return unwrap(
    apiClient.get<ApiResponse<AdminProduct>>(
      `/products/admin/${encodeURIComponent(slug)}`,
    ),
  );
}

export async function createProduct(
  payload: ProductWritePayload,
): Promise<AdminProduct> {
  return unwrap(
    apiClient.post<ApiResponse<AdminProduct>>(
      "/products",
      buildProductFormData(payload, false),
    ),
  );
}

export async function updateProduct(
  id: string,
  payload: ProductWritePayload,
): Promise<AdminProduct> {
  return unwrap(
    apiClient.patch<ApiResponse<AdminProduct>>(
      `/products/${encodeURIComponent(id)}`,
      buildProductFormData(payload, true),
    ),
  );
}

export async function deleteProduct(id: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(
    `/products/${encodeURIComponent(id)}`,
  );
}
