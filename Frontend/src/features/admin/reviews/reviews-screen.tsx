"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, RotateCw, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import type { ProductCard } from "@/types/api";
import type { AdminReview, Paginated } from "@/features/admin/types";
import { listProducts } from "@/features/admin/api/products";
import { deleteReview, listReviews, setReviewVisibility } from "@/features/admin/api/reviews";
import { REVIEW_PAGE_SIZE } from "@/features/admin/constants";
import { AdminPageHeader, AdminPanel } from "@/features/admin/components/admin-page-header";
import { AdminEmptyState } from "@/features/admin/components/admin-empty-state";
import { AdminTableSkeleton } from "@/features/admin/components/admin-skeletons";
import { AdminPagination } from "@/features/admin/components/admin-pagination";
import { VisibilityBadge } from "@/features/admin/components/admin-badge";
import { ConfirmDialog } from "@/features/admin/components/confirm-dialog";
import { getErrorMessage } from "@/features/admin/utils";
import { formatDate } from "@/lib/format";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type VisibilityFilter = "ALL" | "VISIBLE" | "HIDDEN";

interface ReviewMutationContext {
  previous?: Paginated<AdminReview>;
}

function reviewProduct(review: AdminReview): ProductCard | null {
  return typeof review.product === "string" ? null : review.product;
}

function productLabel(review: AdminReview): string {
  const product = reviewProduct(review);
  if (product) return product.name;
  return "Product unavailable";
}

function Stars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap">
      <span aria-hidden="true" className="text-xs tracking-tight text-ink">
        {"★".repeat(Math.max(0, Math.min(5, rating)))}
        <span className="text-line">{"★".repeat(Math.max(0, 5 - rating))}</span>
      </span>
      <span className="sr-only">{rating} out of 5</span>
    </span>
  );
}

export function ReviewsScreen() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [visibility, setVisibility] = useState<VisibilityFilter>("ALL");
  const [product, setProduct] = useState("ALL");
  const [pendingDelete, setPendingDelete] = useState<AdminReview | null>(null);

  const params = useMemo(
    () => ({
      page,
      limit: REVIEW_PAGE_SIZE,
      isVisible: visibility === "ALL" ? undefined : visibility === "VISIBLE",
      product: product === "ALL" ? undefined : product,
    }),
    [page, visibility, product],
  );

  const query = useQuery({
    queryKey: ["admin", "reviews", params],
    queryFn: () => listReviews(params),
  });

  const productsQuery = useQuery({
    queryKey: ["admin", "products", "review-filter"],
    queryFn: () => listProducts({ page: 1, limit: 48 }),
  });

  const visibilityMutation = useMutation({
    mutationFn: ({ id, isVisible }: { id: string; isVisible: boolean }) =>
      setReviewVisibility(id, isVisible),
    onMutate: async ({ id, isVisible }): Promise<ReviewMutationContext> => {
      await queryClient.cancelQueries({ queryKey: ["admin", "reviews", params] });
      const previous = queryClient.getQueryData<Paginated<AdminReview>>([
        "admin",
        "reviews",
        params,
      ]);
      queryClient.setQueryData<Paginated<AdminReview>>(["admin", "reviews", params], (old) =>
        old
          ? {
              ...old,
              data: old.data.map((review) =>
                review._id === id ? { ...review, isVisible } : review,
              ),
            }
          : old,
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      queryClient.setQueryData(["admin", "reviews", params], context?.previous);
      toast.error(getErrorMessage(error));
    },
    onSuccess: (_review, variables) => {
      toast.success(variables.isVisible ? "Review is visible" : "Review hidden");
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteReview(id),
    onMutate: async (id: string): Promise<ReviewMutationContext> => {
      await queryClient.cancelQueries({ queryKey: ["admin", "reviews", params] });
      const previous = queryClient.getQueryData<Paginated<AdminReview>>([
        "admin",
        "reviews",
        params,
      ]);
      queryClient.setQueryData<Paginated<AdminReview>>(["admin", "reviews", params], (old) =>
        old
          ? {
              ...old,
              data: old.data.filter((review) => review._id !== id),
              meta: { ...old.meta, total: Math.max(0, old.meta.total - 1) },
            }
          : old,
      );
      return { previous };
    },
    onError: (error, _id, context) => {
      queryClient.setQueryData(["admin", "reviews", params], context?.previous);
      toast.error(getErrorMessage(error));
    },
    onSuccess: () => {
      toast.success("Review deleted");
      void queryClient.invalidateQueries({ queryKey: ["admin", "dashboard"] });
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin", "reviews"] });
    },
  });

  const reviews = query.data?.data ?? [];
  const meta = query.data?.meta;
  const productOptions = productsQuery.data?.data ?? [];
  const hasFilters = visibility !== "ALL" || product !== "ALL";

  useEffect(() => {
    if (meta && meta.totalPage >= 1 && meta.page > meta.totalPage) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clamp pagination after a delete or refetch drops the last page
      setPage(Math.max(1, meta.totalPage));
    }
  }, [meta]);

  function updateVisibility(value: VisibilityFilter) {
    setVisibility(value);
    setPage(1);
  }

  function updateProduct(value: string) {
    setProduct(value);
    setPage(1);
  }

  function clearFilters() {
    setVisibility("ALL");
    setProduct("ALL");
    setPage(1);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Reviews"
        description="Reviews publish automatically. Hide a review to remove it from the product page without deleting it."
      />

      <AdminPanel>
        <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:items-center sm:p-5">
          <Select
            value={visibility}
            onValueChange={(value) => updateVisibility(value as VisibilityFilter)}
          >
            <SelectTrigger className="h-11 w-full min-w-40 rounded-lg" aria-label="Filter by visibility">
              <SelectValue placeholder="Visibility" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All reviews</SelectItem>
              <SelectItem value="VISIBLE">Visible</SelectItem>
              <SelectItem value="HIDDEN">Hidden</SelectItem>
            </SelectContent>
          </Select>

          <Select value={product} onValueChange={updateProduct}>
            <SelectTrigger className="h-11 w-full min-w-44 rounded-lg" aria-label="Filter by product">
              <SelectValue placeholder="Product" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All products</SelectItem>
              {productOptions.map((option) => (
                <SelectItem key={option._id} value={option._id}>
                  {option.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {query.isPending ? (
          <AdminTableSkeleton rows={6} />
        ) : query.isError ? (
          <div className="flex flex-col items-start gap-4 p-4 sm:p-6">
            <p className="text-sm text-ink">{getErrorMessage(query.error)}</p>
            <button
              type="button"
              onClick={() => void query.refetch()}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
            >
              <RotateCw className="size-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : reviews.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              title={hasFilters ? "No matching reviews" : "No reviews yet"}
              description={
                hasFilters
                  ? "Try a different visibility or product filter."
                  : "Customer reviews appear here automatically after they are submitted."
              }
              actionLabel={hasFilters ? "Clear filters" : undefined}
              onAction={hasFilters ? clearFilters : undefined}
            />
          </div>
        ) : (
          <>
            <div className="hidden lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line text-left text-xs font-medium uppercase tracking-wider text-body">
                    <th scope="col" className="px-6 py-3">Product</th>
                    <th scope="col" className="px-4 py-3">Reviewer</th>
                    <th scope="col" className="px-4 py-3">Rating</th>
                    <th scope="col" className="px-4 py-3">Comment</th>
                    <th scope="col" className="px-4 py-3">Visibility</th>
                    <th scope="col" className="px-4 py-3">Date</th>
                    <th scope="col" className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {reviews.map((review) => (
                    <tr key={review._id} className="align-top transition-colors hover:bg-cream/40">
                      <td className="px-6 py-3 font-medium text-ink">{productLabel(review)}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-ink">{review.name}</p>
                        {review.email ? <p className="text-xs text-body">{review.email}</p> : null}
                      </td>
                      <td className="px-4 py-3">
                        <Stars rating={review.rating} />
                      </td>
                      <td className="max-w-72 px-4 py-3">
                        <p className="line-clamp-3 text-body">{review.comment}</p>
                      </td>
                      <td className="px-4 py-3">
                        <VisibilityBadge visible={review.isVisible} />
                      </td>
                      <td className="px-4 py-3 text-body">{formatDate(review.createdAt)}</td>
                      <td className="px-6 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              visibilityMutation.mutate({
                                id: review._id,
                                isVisible: !review.isVisible,
                              })
                            }
                            aria-label={review.isVisible ? "Hide review" : "Show review"}
                            className="inline-flex size-11 items-center justify-center rounded-lg text-body transition-colors hover:bg-cream-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          >
                            {review.isVisible ? (
                              <EyeOff className="size-4" aria-hidden="true" />
                            ) : (
                              <Eye className="size-4" aria-hidden="true" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(review)}
                            aria-label="Delete review"
                            className="inline-flex size-11 items-center justify-center rounded-lg text-body transition-colors hover:bg-cream-deep hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line lg:hidden">
              {reviews.map((review) => (
                <li key={review._id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{productLabel(review)}</p>
                      <p className="mt-0.5 text-xs text-body">
                        {review.name} · {formatDate(review.createdAt)}
                      </p>
                    </div>
                    <VisibilityBadge visible={review.isVisible} />
                  </div>
                  <div className="mt-2">
                    <Stars rating={review.rating} />
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-body">{review.comment}</p>
                  <div className="mt-3 flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        visibilityMutation.mutate({
                          id: review._id,
                          isVisible: !review.isVisible,
                        })
                      }
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
                    >
                      {review.isVisible ? (
                        <EyeOff className="size-4" aria-hidden="true" />
                      ) : (
                        <Eye className="size-4" aria-hidden="true" />
                      )}
                      {review.isVisible ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(review)}
                      className="inline-flex h-11 items-center gap-2 rounded-lg border border-line px-4 text-sm font-medium text-ink transition-colors hover:bg-cream-deep"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {meta ? (
              <AdminPagination meta={meta} onPageChange={setPage} busy={query.isFetching} />
            ) : null}
          </>
        )}
      </AdminPanel>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open) setPendingDelete(null);
        }}
        title="Delete review?"
        description={
          pendingDelete
            ? `The review by ${pendingDelete.name} will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete review"
        onConfirm={() => {
          if (!pendingDelete) return;
          const id = pendingDelete._id;
          setPendingDelete(null);
          deleteMutation.mutate(id);
        }}
      />
    </div>
  );
}
