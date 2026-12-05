import { model, Schema } from "mongoose";
import type { ISettings } from "./settings.interface";

export const SETTINGS_SINGLETON_KEY = "settings" as const;

const settingsSchema = new Schema<ISettings>(
  {
    key: {
      type: String,
      default: SETTINGS_SINGLETON_KEY,
      enum: [SETTINGS_SINGLETON_KEY],
      immutable: true,
      required: true,
    },
    logoLight: {
      type: String,
      trim: true,
      default: "",
    },
    logoDark: {
      type: String,
      trim: true,
      default: "",
    },
    favicon: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      required: true,
    },
    phones: {
      type: [String],
      default: [],
    },
    whatsapp: {
      type: String,
      trim: true,
      required: true,
    },
    messenger: {
      type: String,
      trim: true,
      required: true,
    },
    instagram: {
      type: String,
      trim: true,
      required: true,
    },
    facebook: {
      type: String,
      trim: true,
      required: true,
    },
    address: {
      type: String,
      trim: true,
      required: true,
    },
    footerBlurb: {
      type: String,
      trim: true,
      required: true,
    },
    seoTitle: {
      type: String,
      trim: true,
      required: true,
    },
    seoDescription: {
      type: String,
      trim: true,
      required: true,
    },
    copyright: {
      type: String,
      trim: true,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

settingsSchema.index({ key: 1 }, { unique: true });

export const Settings = model<ISettings>("Settings", settingsSchema);
