export type StockStatus = "IN_STOCK" | "OUT_OF_STOCK";
export type ProductStatus = "DRAFT" | "PUBLISHED";
export type Size = "S" | "M" | "L";
export type AdminRole = "SUPER_ADMIN" | "ADMIN";

export interface AdminUser {
  _id: string;
  name: string;
  username: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: string;
}

export interface CollectionRef {
  _id: string;
  name: string;
  slug: string;
}

export interface Collection extends CollectionRef {
  description?: string;
  image?: string;
  displayOrder: number;
  isActive: boolean;
}

export interface ProductCard {
  _id: string;
  name: string;
  slug: string;
  price: number;
  images: string[];
  collections: CollectionRef[];
  stockStatus: StockStatus;
  sizes: Size[];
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

export interface Review {
  _id: string;
  product: string;
  name: string;
  email?: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  createdAt: string;
}

export interface Hero {
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface HomeSection {
  title: string;
  slug: string;
  limit: number;
  displayOrder: number;
  isActive: boolean;
  showShopAll: boolean;
  products: ProductCard[];
}

export interface Homepage {
  hero: Hero;
  sections: HomeSection[];
}

export interface SiteSettings {
  logoLight: string;
  logoDark: string;
  favicon: string;
  email: string;
  phones: string[];
  whatsapp: string;
  messenger: string;
  instagram: string;
  facebook: string;
  address: string;
  footerBlurb: string;
  seoTitle: string;
  seoDescription: string;
  copyright: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export interface ProductFilters {
  search?: string;
  collection?: string;
  minPrice?: number;
  maxPrice?: number;
  stockStatus?: StockStatus;
  sort?: "newest" | "price-asc" | "price-desc" | "name";
  page?: number;
  limit?: number;
}
