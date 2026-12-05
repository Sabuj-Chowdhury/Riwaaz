import { model, Schema, type Model, type Types } from "mongoose";
import { slugify } from "../../utils/slugify";
import type { ICollection } from "./collection.interface";

const collectionSchema = new Schema<ICollection>(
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
    },
    image: {
      type: String,
      trim: true,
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
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

collectionSchema.index({ slug: 1 }, { unique: true });
collectionSchema.index({ isActive: 1, displayOrder: 1 });

collectionSchema.pre("validate", async function () {
  const slugWasProvided = this.isModified("slug") && Boolean(this.slug);
  if (slugWasProvided) return;

  if (this.isNew || this.isModified("name") || !this.slug) {
    const CollectionModel = this.constructor as Model<ICollection>;
    const base = slugify(this.name) || "collection";
    let candidate = base;
    let suffix = 1;

    while (
      await CollectionModel.exists({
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

export const Collection = model<ICollection>("Collection", collectionSchema);

async function slugExists(slug: string, excludeId?: Types.ObjectId) {
  const filter: Record<string, unknown> = { slug };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }
  return Boolean(await Collection.exists(filter));
}

export async function findUniqueCollectionSlug(
  name: string,
  excludeId?: Types.ObjectId,
): Promise<string> {
  const base = slugify(name) || "collection";
  let candidate = base;
  let suffix = 1;

  while (await slugExists(candidate, excludeId)) {
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }

  return candidate;
}

