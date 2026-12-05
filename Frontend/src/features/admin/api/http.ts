import type { AxiosResponse } from "axios";
import type { ApiResponse, PaginationMeta } from "@/types/api";

export async function unwrap<T>(
  promise: Promise<AxiosResponse<ApiResponse<T>>>,
): Promise<T> {
  const response = await promise;
  return response.data.data;
}

export function fallbackMeta(
  total: number,
  page: number,
  limit: number,
): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPage: Math.max(1, Math.ceil(total / limit)),
  };
}
