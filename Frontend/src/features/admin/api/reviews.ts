import { apiClient } from "@/lib/axios";
import type { ApiResponse } from "@/types/api";
import type { AdminReview, Paginated, ReviewListParams } from "../types";
import { REVIEW_PAGE_SIZE } from "../constants";
import { fallbackMeta, unwrap } from "./http";

export async function listReviews(
  params: ReviewListParams,
): Promise<Paginated<AdminReview>> {
  const page = params.page ?? 1;
  const limit = params.limit ?? REVIEW_PAGE_SIZE;
  const response = await apiClient.get<ApiResponse<AdminReview[]>>("/reviews", {
    params: {
      page,
      limit,
      isVisible: params.isVisible,
      product: params.product || undefined,
    },
  });

  const data = response.data.data;
  return {
    data,
    meta: response.data.meta ?? fallbackMeta(data.length, page, limit),
  };
}

export async function setReviewVisibility(
  id: string,
  isVisible: boolean,
): Promise<AdminReview> {
  return unwrap(
    apiClient.patch<ApiResponse<AdminReview>>(
      `/reviews/${encodeURIComponent(id)}`,
      { isVisible },
    ),
  );
}

export async function deleteReview(id: string): Promise<void> {
  await apiClient.delete<ApiResponse<null>>(
    `/reviews/${encodeURIComponent(id)}`,
  );
}
