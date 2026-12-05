"use client";

import { useCallback, useMemo, useState } from "react";
import type { Review } from "@/types/api";
import { submitReview, type ReviewInput } from "./reviews-api";

export function useProductReviews(productId: string, baseReviews: Review[]) {
  const [submitted, setSubmitted] = useState<Review[]>([]);

  const reviews = useMemo(() => {
    const seen = new Set<string>();
    const merged = [...submitted, ...baseReviews].filter((review) => {
      if (seen.has(review._id)) return false;
      seen.add(review._id);
      return true;
    });

    return merged
      .filter((review) => review.isVisible)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [baseReviews, submitted]);

  const average = useMemo(() => {
    if (reviews.length === 0) return 0;

    const total = reviews.reduce((sum, review) => sum + review.rating, 0);
    return Math.round((total / reviews.length) * 10) / 10;
  }, [reviews]);

  const addReview = useCallback(
    async (input: ReviewInput) => {
      const review = await submitReview(productId, input);
      setSubmitted((current) => [review, ...current]);
      return review;
    },
    [productId],
  );

  return {
    reviews,
    average,
    count: reviews.length,
    addReview,
  };
}
