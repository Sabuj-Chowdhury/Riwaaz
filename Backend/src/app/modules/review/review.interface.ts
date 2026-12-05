import type { Types } from "mongoose";

export interface IReview {
  product: Types.ObjectId;
  name: string;
  email?: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

/** Review as returned by the public product-reviews endpoint. */
export interface PublicReview {
  _id: Types.ObjectId;
  name: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface PublicReviewSummary {
  reviews: PublicReview[];
  ratingAverage: number;
  reviewCount: number;
}

/** Small product object embedded in admin review rows. */
export interface ReviewProductRef {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  images: string[];
}

/** Review as returned by the admin list/update endpoints. */
export interface AdminReview {
  _id: Types.ObjectId;
  product: ReviewProductRef | null;
  name: string;
  email?: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: Date;
}

/** Review as returned right after public submission. */
export interface CreatedReview {
  _id: Types.ObjectId;
  product: Types.ObjectId;
  name: string;
  email?: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: Date;
}

export interface AdminReviewQuery {
  page: number;
  limit: number;
  isVisible?: boolean;
  product?: string;
}

export interface ReviewListMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}
