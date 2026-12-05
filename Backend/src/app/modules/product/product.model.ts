import { model, Schema, type Model, type Types } from "mongoose";
import { slugify } from "../../utils/slugify";
import {
  productSizes,
  productStatuses,
  stockStatuses,
  type IProduct,
} from "./product.interface";

const productSchema = new Schema<IProduct>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    images: {
      type: [String],
      default: [],
    },
    collections: [
      {
        type: Schema.Types.ObjectId,
        ref: "Collection",
      },
    ],
    stockStatus: {
      type: String,
      enum: [...stockStatuses],
      default: "IN_STOCK",
    },
    sizes: {
      type: [String],
      enum: [...productSizes],
      default: () => [...productSizes],
      required: true,
      validate: {
        validator: (value: string[]) => Array.isArray(value) && value.length > 0,
        message: "At least one size is required",
      },
    },
    status: {
      type: String,
      enum: [...productStatuses],
      default: "PUBLISHED",
    },
    tags: {
      type: [String],
      default: [],
    },
    fabric: {
      type: String,
      trim: true,
    },
    careInstructions: {
      type: String,
      trim: true,
    },
    deliveryInfo: {
      type: String,
      trim: true,
    },
    returnPolicy: {
      type: String,
      trim: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    displayOrder: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

productSchema.index({ slug: 1 }, { unique: true });
productSchema.index({ status: 1, displayOrder: 1 });
productSchema.index({ status: 1, price: 1 });
productSchema.index({ status: 1, createdAt: -1 });
productSchema.index({ collections: 1 });
// Substring searches use case-insensitive regexes, so keep the searched
// fields indexed for the common prefix case and for tag lookups.
productSchema.index({ name: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ description: 1 });

productSchema.pre("validate", async function () {
  const slugWasProvided = this.isModified("slug") && Boolean(this.slug);
  if (slugWasProvided) return;

  if (this.isNew || this.isModified("name") || !this.slug) {
    const ProductModel = this.constructor as Model<IProduct>;
    const base = slugify(this.name) || "product";
    let candidate = base;
    let suffix = 1;

    while (
      await ProductModel.exists({
        slug: candidate,
        ...(this._id ? { _id: { $ne: this._id } } : {}),
      })
    ) {
      suffix += 1;
      candidate = `${base}-${suffix}`;
    }

    this.slug = candidate;
  }
});

export const Product = model<IProduct>("Product", productSchema);

async function slugExists(slug: string, excludeId?: Types.ObjectId) {
  const filter: Record<string, unknown> = { slug };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }
  return Boolean(await Product.exists(filter));
}

export async function findUniqueProductSlug(
  name: string,
  excludeId?: Types.ObjectId,
): Promise<string> {
  const base = slugify(name) || "product";
  let candidate = base;
  let suffix = 1;

  while (await slugExists(candidate, excludeId)) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }

  return candidate;
}

