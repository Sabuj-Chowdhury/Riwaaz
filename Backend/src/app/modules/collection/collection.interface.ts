import type { Types } from "mongoose";

export interface ICollection {
  name: string;
  slug: string;
  description?: string;
  image?: string;
  displayOrder: number;
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CollectionRef {
  _id: Types.ObjectId;
  name: string;
  slug: string;
}

export interface CollectionRecord extends CollectionRef {
  description?: string;
  image?: string;
  displayOrder: number;
  isActive: boolean;
}
