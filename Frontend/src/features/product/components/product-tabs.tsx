"use client";

import { Star } from "lucide-react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { EmptyState } from "@/components/shared/empty-state";
import { formatDate } from "@/lib/format";
import type { ProductDetail, Review } from "@/types/api";
import { useProductReviews } from "../use-product-reviews";
import { ReviewForm } from "./review-form";
import { StarRating } from "./star-rating";

const tabTriggerClass =
  "relative -mb-px inline-flex min-h-11 min-w-11 items-center justify-center border-b-2 border-transparent px-0 text-base text-body transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 data-[state=active]:border-ink data-[state=active]:text-ink";

const detailTermClass = "text-sm text-body";
const detailValueClass = "mt-1 text-base leading-6";

export function ProductTabs({
  product,
  reviews: baseReviews,
}: {
  product: ProductDetail;
  reviews: Review[];
}) {
  const { reviews, average, count, addReview } = useProductReviews(
    product._id,
    baseReviews,
  );

  return (
    <TabsPrimitive.Root defaultValue="details" className="flex flex-col">
      <TabsPrimitive.List
        aria-label="Product information"
        className="flex items-center gap-8 border-b border-line"
      >
        <TabsPrimitive.Trigger value="details" className={tabTriggerClass}>
          Details
        </TabsPrimitive.Trigger>
        <TabsPrimitive.Trigger value="reviews" className={tabTriggerClass}>
          Reviews{count > 0 ? ` (${count})` : ""}
        </TabsPrimitive.Trigger>
      </TabsPrimitive.List>

      <TabsPrimitive.Content
        value="details"
        className="mt-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-14">
          <div>
            <h2 className="text-xl">The piece</h2>
            <p className="mt-3 text-base leading-7 text-body">
              {product.description?.trim() ||
                "A considered piece from the Riwaaz collection, made in small batches with attention to fabric, fit and finish."}
            </p>
          </div>

          <dl className="space-y-5 border-t border-line pt-5 lg:border-t-0 lg:pt-0">
            <div>
              <dt className={detailTermClass}>Fabric</dt>
              <dd className={detailValueClass}>
                {product.fabric?.trim() || "—"}
              </dd>
            </div>
            <div>
              <dt className={detailTermClass}>Care</dt>
              <dd className={detailValueClass}>
                {product.careInstructions?.trim() || "Dry clean only."}
              </dd>
            </div>
            <div>
              <dt className={detailTermClass}>Tags</dt>
              <dd className="mt-2 flex flex-wrap gap-2">
                {product.tags.length > 0 ? (
                  product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="border border-line px-2.5 py-1 text-xs uppercase tracking-wide text-body"
                    >
                      {tag}
                    </span>
                  ))
                ) : (
                  <span className={detailValueClass}>—</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </TabsPrimitive.Content>

      <TabsPrimitive.Content
        value="reviews"
        className="mt-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl">Reviews</h2>
            <div className="mt-2 flex items-center gap-3">
              <StarRating rating={average} />
              <p className="text-sm text-body">
                {count > 0
                  ? `${average.toFixed(1)} out of 5 · ${count} ${
                      count === 1 ? "review" : "reviews"
                    }`
                  : "No reviews yet"}
              </p>
            </div>
          </div>
        </div>

        {reviews.length > 0 ? (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {reviews.map((review) => (
              <li key={review._id} className="py-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-base font-medium">{review.name}</p>
                    <StarRating
                      rating={review.rating}
                      className="mt-1"
                      label={`${review.rating} out of 5 stars`}
                    />
                  </div>
                  <time
                    dateTime={review.createdAt}
                    className="text-sm text-body"
                  >
                    {formatDate(review.createdAt)}
                  </time>
                </div>
                <p className="mt-3 text-base leading-7 text-body">
                  {review.comment}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<Star aria-hidden className="size-7" strokeWidth={1.25} />}
            title="No reviews yet"
            description="Be the first to share how this piece fits, feels and wears."
            className="py-12"
          />
        )}

        <ReviewForm onSubmitReview={addReview} />
      </TabsPrimitive.Content>
    </TabsPrimitive.Root>
  );
}
