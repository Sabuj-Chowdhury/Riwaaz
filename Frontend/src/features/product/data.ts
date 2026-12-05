import {
  getProductBySlug,
  getReviewsForProduct,
} from "@/features/catalog/repository";

/**
 * Product data is request-time so admin edits (price, stock, copy, images)
 * are reflected on the next page load. Phase 3 can add explicit cache tags once
 * the admin update path invalidates them.
 */
export async function getProductPageData(slug: string) {
  const product = await getProductBySlug(slug);
  if (!product) return null;

  const reviews = await getReviewsForProduct(slug);
  return { product, reviews };
}
