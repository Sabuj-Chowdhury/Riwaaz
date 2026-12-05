import { Collection } from "../collection/collection.model";
import { Product } from "../product/product.model";
import { Review } from "../review/review.model";
import type { DashboardStats, RecentProduct } from "./dashboard.interface";

const RECENT_PRODUCT_PROJECTION =
  "_id name slug price images collections stockStatus status isFeatured createdAt";

const RECENT_PRODUCT_LIMIT = 5;

/**
 * Admin dashboard counts and the five newest products.
 *
 * Assumptions (documented for the admin UI):
 * - `products` counts every status (DRAFT and PUBLISHED).
 * - `inStock` / `outOfStock` are driven by `stockStatus`.
 * - `collections` counts every collection, active or not.
 * - `reviews` counts every review, including hidden ones.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const [
    products,
    inStock,
    outOfStock,
    collections,
    reviews,
    recentProducts,
  ] = await Promise.all([
    Product.countDocuments({}),
    Product.countDocuments({ stockStatus: "IN_STOCK" }),
    Product.countDocuments({ stockStatus: "OUT_OF_STOCK" }),
    Collection.countDocuments({}),
    Review.countDocuments({}),
    Product.find({})
      .select(RECENT_PRODUCT_PROJECTION)
      .populate({ path: "collections", select: "_id name slug" })
      .sort({ createdAt: -1 })
      .limit(RECENT_PRODUCT_LIMIT)
      .lean<RecentProduct[]>(),
  ]);

  return {
    products,
    inStock,
    outOfStock,
    collections,
    reviews,
    recentProducts,
  };
}
