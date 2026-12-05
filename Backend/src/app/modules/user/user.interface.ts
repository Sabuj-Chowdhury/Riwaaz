import type { Types } from "mongoose";

export enum Role {
  SUPER_ADMIN = "SUPER_ADMIN",
  ADMIN = "ADMIN",
}

export interface IUser {
  _id?: Types.ObjectId;
  name: string;
  username: string;
  password?: string;
  role: Role;
  isActive: boolean;
  isDeleted: boolean;
  lastLoginAt?: Date;
  tokenVersion: number;
  createdAt?: Date;
  updatedAt?: Date;
}
