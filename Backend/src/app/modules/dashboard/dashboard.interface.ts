import type { Types } from "mongoose";
import type {
  CollectionRef,
  ProductStatus,
  StockStatus,
} from "../product/product.interface";

/**
 * Admin dashboard recent-product row. Deliberately small: enough for the
 * dashboard table without shipping full product documents.
 */
export interface RecentProduct {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  price: number;
  images: string[];
  collections: CollectionRef[];
  stockStatus: StockStatus;
  status: ProductStatus;
  isFeatured: boolean;
  createdAt: Date;
}

export interface DashboardStats {
  products: number;
  inStock: number;
  outOfStock: number;
  collections: number;
  reviews: number;
  recentProducts: RecentProduct[];
}
