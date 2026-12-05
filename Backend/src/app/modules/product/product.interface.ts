import type { Types } from "mongoose";

export const stockStatuses = ["IN_STOCK", "OUT_OF_STOCK"] as const;
export const productStatuses = ["DRAFT", "PUBLISHED"] as const;
export const productSizes = ["S", "M", "L"] as const;
export const productSorts = [
  "newest",
  "price-asc",
  "price-desc",
  "name",
] as const;

export type StockStatus = (typeof stockStatuses)[number];
export type ProductStatus = (typeof productStatuses)[number];
export type ProductSize = (typeof productSizes)[number];
export type ProductSort = (typeof productSorts)[number];

export interface IProduct {
  name: string;
  slug: string;
  description?: string;
  price: number;
  images: string[];
  collections: Types.ObjectId[];
  stockStatus: StockStatus;
  sizes: ProductSize[];
  status: ProductStatus;
  tags: string[];
  fabric?: string;
  careInstructions?: string;
  deliveryInfo?: string;
  returnPolicy?: string;
  isFeatured: boolean;
  displayOrder: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CollectionRef {
  _id: Types.ObjectId;
  name: string;
  slug: string;
}

export interface ProductCard {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  price: number;
  images: string[];
  collections: CollectionRef[];
  stockStatus: StockStatus;
  sizes: ProductSize[];
  isFeatured: boolean;
}

export interface ProductDetail extends ProductCard {
  description?: string;
  status: ProductStatus;
  tags: string[];
  fabric?: string;
  careInstructions?: string;
  deliveryInfo?: string;
  returnPolicy?: string;
  displayOrder: number;
  ratingAverage: number;
  reviewCount: number;
  related: ProductCard[];
}

export interface ProductListQuery {
  search?: string;
  collection?: string;
  minPrice?: number;
  maxPrice?: number;
  stockStatus?: StockStatus;
  sort: ProductSort;
  page: number;
  limit: number;
}

export interface AdminProductListQuery extends ProductListQuery {
  status?: ProductStatus;
}

export interface AdminProductCard extends ProductCard {
  status: ProductStatus;
}

export interface ProductListMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}
