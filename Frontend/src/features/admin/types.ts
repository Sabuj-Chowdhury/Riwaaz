import type {
  AdminUser,
  Collection,
  CollectionRef,
  Hero,
  PaginationMeta,
  ProductCard,
  ProductDetail,
  ProductStatus,
  SiteSettings,
  Size,
  StockStatus,
} from "@/types/api";

export type AdminSessionStatus = "loading" | "authenticated" | "unauthenticated";

export interface LoginResult {
  tokens: { accessToken: string; refreshToken: string };
  user: AdminUser;
}

/**
 * Admin products need the full detail shape while editing. The public list
 * endpoint only returns ProductCard, so edit screens fetch the detail by slug.
 */
export type AdminProduct = Omit<ProductDetail, "related"> & {
  related?: ProductCard[];
};

export interface AdminProductInput {
  name: string;
  description: string;
  price: number;
  collections: string[];
  stockStatus: StockStatus;
  status: ProductStatus;
  tags: string[];
  fabric: string;
  careInstructions: string;
  deliveryInfo: string;
  returnPolicy: string;
  isFeatured: boolean;
  displayOrder: number;
  sizes: Size[];
}

export interface ProductWritePayload {
  input: AdminProductInput;
  files: File[];
  deleteImagesUrl: string[];
  /** Full ordered list of existing image URLs, used to persist reordering. */
  imagesOrder: string[];
}

export interface AdminProductListParams {
  search?: string;
  status?: ProductStatus;
  stockStatus?: StockStatus;
  collection?: string;
  page?: number;
  limit?: number;
  sort?: "newest" | "price-asc" | "price-desc" | "name";
}

export interface AdminProductListItem extends ProductCard {
  status: ProductStatus;
}

export interface Paginated<T> {
  data: T[];
  meta: PaginationMeta;
}

export interface CollectionInput {
  name: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
}

export interface CollectionWritePayload {
  input: CollectionInput;
  file: File | null;
}

export interface AdminHomeSection {
  title: string;
  collection: string;
  slug: string;
  limit: number;
  displayOrder: number;
  isActive: boolean;
  showShopAll: boolean;
}

export interface AdminHomepage {
  hero: Hero;
  sections: AdminHomeSection[];
}

export interface HomepageWritePayload {
  hero: Hero;
  sections: AdminHomeSection[];
  file: File | null;
}

export interface SettingsWritePayload {
  settings: SiteSettings;
  files: {
    logoLight: File | null;
    logoDark: File | null;
    favicon: File | null;
  };
}

export interface DashboardStats {
  products: number;
  inStock: number;
  outOfStock: number;
  collections: number;
  reviews: number;
  recentProducts: ProductCard[];
}

/**
 * The API contract allows an admin review's product to be either an id or a
 * populated ProductCard. The shared Review type only models the id form.
 */
export interface AdminReview {
  _id: string;
  product: string | ProductCard;
  name: string;
  email?: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: string;
}

export interface ReviewListParams {
  page?: number;
  limit?: number;
  isVisible?: boolean;
  product?: string;
}

export type { Collection, CollectionRef, Hero, SiteSettings };
