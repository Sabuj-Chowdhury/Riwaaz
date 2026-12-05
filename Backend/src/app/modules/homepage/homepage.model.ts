import { model, Schema } from "mongoose";
import type {
  IHero,
  IHomeSection,
  IHomepage,
} from "./homepage.interface";

export const HOMEPAGE_SINGLETON_KEY = "homepage" as const;

const heroSchema = new Schema<IHero>(
  {
    image: {
      type: String,
      trim: true,
      default: "",
    },
    eyebrow: {
      type: String,
      trim: true,
      required: true,
    },
    title: {
      type: String,
      trim: true,
      required: true,
    },
    subtitle: {
      type: String,
      trim: true,
      required: true,
    },
    ctaLabel: {
      type: String,
      trim: true,
      required: true,
    },
    ctaHref: {
      type: String,
      trim: true,
      required: true,
    },
  },
  { _id: false },
);

const homeSectionSchema = new Schema<IHomeSection>(
  {
    title: {
      type: String,
      trim: true,
      required: true,
    },
    collection: {
      type: Schema.Types.ObjectId,
      ref: "Collection",
      required: true,
    },
    limit: {
      type: Number,
      default: 6,
      min: 1,
      max: 24,
    },
    displayOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    showShopAll: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false, suppressReservedKeysWarning: true },
);

const homepageSchema = new Schema<IHomepage>(
  {
    key: {
      type: String,
      default: HOMEPAGE_SINGLETON_KEY,
      enum: [HOMEPAGE_SINGLETON_KEY],
      immutable: true,
      required: true,
    },
    hero: {
      type: heroSchema,
      required: true,
    },
    sections: {
      type: [homeSectionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// The stable singleton key is the only way a homepage document is addressed.
// A unique index prevents a second document from ever being inserted.
homepageSchema.index({ key: 1 }, { unique: true });

export const Homepage = model<IHomepage>("Homepage", homepageSchema);
