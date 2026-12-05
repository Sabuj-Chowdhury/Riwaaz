import { apiBaseUrl } from "@/lib/api";
import type { ApiResponse, Review } from "@/types/api";

export interface ReviewInput {
  name: string;
  email?: string;
  rating: number;
  comment: string;
}

export async function submitReview(
  productId: string,
  input: ReviewInput,
): Promise<Review> {
  const response = await fetch(`${apiBaseUrl}/reviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      productId,
      name: input.name,
      ...(input.email ? { email: input.email } : {}),
      rating: input.rating,
      comment: input.comment,
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | ApiResponse<Review>
    | null;

  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.message || "Your review could not be published. Try again.",
    );
  }

  return payload.data;
}
