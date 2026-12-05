import type { Types } from "mongoose";
import type { CollectionRef, ProductCard } from "../product/product.interface";

export interface IHero {
  image: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface IHomeSection {
  title: string;
  collection: Types.ObjectId;
  limit: number;
  displayOrder: number;
  isActive: boolean;
  showShopAll: boolean;
}

export interface IHomepage {
  key: string;
  hero: IHero;
  sections: IHomeSection[];
  createdAt?: Date;
  updatedAt?: Date;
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
  hero: IHero;
  sections: HomeSection[];
}

/**
 * Admin responses return the raw singleton document (see the report for the
 * shape assumption). The section `collection` value is a plain ObjectId that
 * serialises to a hex string.
 */
export interface AdminHomepageRecord {
  _id: Types.ObjectId;
  key: string;
  hero: IHero;
  sections: IHomeSection[];
  createdAt?: Date;
  updatedAt?: Date;
}

export interface PopulatedHomeSection
  extends Omit<IHomeSection, "collection"> {
  collection: CollectionRef | null;
}

export interface PopulatedHomepage {
  _id: Types.ObjectId;
  hero: IHero;
  sections: PopulatedHomeSection[];
  createdAt?: Date;
  updatedAt?: Date;
}
