import httpStatus from "http-status-codes";
import {
  isValidObjectId,
  Types,
  type QueryFilter,
} from "mongoose";
import AppError from "../../errorHelpers/AppError";
import { Product } from "../product/product.model";
import type {
  AdminReview,
  AdminReviewQuery,
  CreatedReview,
  IReview,
  PublicReview,
  PublicReviewSummary,
  ReviewListMeta,
  ReviewProductRef,
} from "./review.interface";
import { Review } from "./review.model";
import type { CreateReviewInput } from "./review.validation";

const PUBLIC_REVIEW_PROJECTION = "_id name rating comment createdAt";
const ADMIN_REVIEW_PROJECTION =
  "_id product name email rating comment isVisible createdAt";

const productPopulate = {
  path: "product",
  select: "_id name slug images",
} as const;

interface AdminReviewSource {
  _id: Types.ObjectId;
  product: ReviewProductRef | null;
  name: string;
  email?: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: Date;
}

const toAdminReview = (review: AdminReviewSource): AdminReview => ({
  _id: review._id,
  product: review.product
    ? {
        _id: review.product._id,
        name: review.product.name,
        slug: review.product.slug,
        images: review.product.images ?? [],
      }
    : null,
  name: review.name,
  ...(review.email ? { email: review.email } : {}),
  rating: review.rating,
  comment: review.comment,
  isVisible: review.isVisible,
  createdAt: review.createdAt,
});

const buildMeta = (
  page: number,
  limit: number,
  total: number,
): ReviewListMeta => ({
  page,
  limit,
  total,
  totalPage: Math.max(1, Math.ceil(total / limit)),
});

/**
 * Creates a public review. Only published products can be reviewed and every
 * submission is auto-published (`isVisible: true`); there is no approval queue.
 */
export async function createReview(
  payload: CreateReviewInput,
): Promise<CreatedReview> {
  const product = await Product.findOne({
    _id: payload.productId,
    status: "PUBLISHED",
  })
    .select("_id")
    .lean<{ _id: Types.ObjectId } | null>();

  if (!product) {
    throw new AppError(httpStatus.NOT_FOUND, "Product not found");
  }

  const review = await Review.create({
    product: product._id,
    name: payload.name,
    ...(payload.email ? { email: payload.email } : {}),
    rating: payload.rating,
    comment: payload.comment,
    isVisible: true,
  });

  return {
    _id: review._id,
    product: product._id,
    name: review.name,
    ...(review.email ? { email: review.email } : {}),
    rating: review.rating,
    comment: review.comment,
    isVisible: review.isVisible,
    createdAt: review.createdAt ?? new Date(),
  };
}

/**
 * Public reviews for a published product. Hidden reviews are excluded, email
 * is never exposed, and the average is computed from the visible set only.
 */
export async function getProductReviews(
  slug: string,
): Promise<PublicReviewSummary> {
  const product = await Product.findOne({
    slug,
    status: "PUBLISHED",
  })
    .select("_id")
    .lean<{ _id: Types.ObjectId } | null>();

  if (!product) {
    throw new AppError(httpStatus.NOT_FOUND, "Product not found");
  }

  const reviews = await Review.find({
    product: product._id,
    isVisible: true,
  })
    .select(PUBLIC_REVIEW_PROJECTION)
    .sort({ createdAt: -1 })
    .lean<PublicReview[]>();

  const reviewCount = reviews.length;
  const ratingAverage =
    reviewCount === 0
      ? 0
      : Math.round(
          (reviews.reduce((total, review) => total + review.rating, 0) /
            reviewCount) *
            10,
        ) / 10;

  return { reviews, ratingAverage, reviewCount };
}

/** Admin list with pagination and optional visibility/product filters. */
export async function getAdminReviews(query: AdminReviewQuery): Promise<{
  data: AdminReview[];
  meta: ReviewListMeta;
}> {
  const filter: QueryFilter<IReview> = {};

  if (query.isVisible !== undefined) {
    filter.isVisible = query.isVisible;
  }
  if (query.product) {
    filter.product = new Types.ObjectId(query.product);
  }

  const skip = (query.page - 1) * query.limit;

  const [records, total] = await Promise.all([
    Review.find(filter)
      .select(ADMIN_REVIEW_PROJECTION)
      .populate(productPopulate)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean<AdminReviewSource[]>(),
    Review.countDocuments(filter),
  ]);

  return {
    data: records.map(toAdminReview),
    meta: buildMeta(query.page, query.limit, total),
  };
}

/** Hide or show a review. Returns the updated admin row. */
export async function setReviewVisibility(
  id: string,
  isVisible: boolean,
): Promise<AdminReview> {
  if (!isValidObjectId(id)) {
    throw new AppError(httpStatus.NOT_FOUND, "Review not found");
  }

  const review = await Review.findByIdAndUpdate(
    id,
    { isVisible },
    { returnDocument: "after", runValidators: true },
  )
    .select(ADMIN_REVIEW_PROJECTION)
    .populate(productPopulate)
    .lean<AdminReviewSource | null>();

  if (!review) {
    throw new AppError(httpStatus.NOT_FOUND, "Review not found");
  }

  return toAdminReview(review);
}

/** Permanently deletes a review. */
export async function deleteReview(id: string): Promise<{ _id: string }> {
  if (!isValidObjectId(id)) {
    throw new AppError(httpStatus.NOT_FOUND, "Review not found");
  }

  const review = await Review.findByIdAndDelete(id)
    .select("_id")
    .lean<{ _id: Types.ObjectId } | null>();

  if (!review) {
    throw new AppError(httpStatus.NOT_FOUND, "Review not found");
  }

  return { _id: review._id.toString() };
}
