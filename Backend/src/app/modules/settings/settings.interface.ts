import type { Types } from "mongoose";

export interface ISettings {
  key: string;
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
  createdAt?: Date;
  updatedAt?: Date;
}

/** Public payload: the contract fields only, no singleton key or timestamps. */
export interface SettingsRecord {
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

/** Admin responses return the raw singleton document. */
export interface AdminSettingsRecord extends SettingsRecord {
  _id: Types.ObjectId;
  key: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface SettingsFiles {
  logoLight?: Express.Multer.File;
  logoDark?: Express.Multer.File;
  favicon?: Express.Multer.File;
}
