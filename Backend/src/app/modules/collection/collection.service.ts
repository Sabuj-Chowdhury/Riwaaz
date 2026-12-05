import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import { env } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import {
  deleteImagesFromCloudinary,
  uploadBufferToCloudinary,
} from "../../utils/upload";
import {
  HOMEPAGE_SINGLETON_KEY,
  Homepage,
} from "../homepage/homepage.model";
import { Product } from "../product/product.model";
import type {
  CollectionRecord,
  ICollection,
} from "./collection.interface";
import {
  Collection,
  findUniqueCollectionSlug,
} from "./collection.model";
import type {
  CreateCollectionInput,
  UpdateCollectionInput,
} from "./collection.validation";

const PUBLIC_PROJECTION =
  "_id name slug description image displayOrder isActive";

type AdminCollectionRecord = ICollection & { _id: Types.ObjectId };

export async function getPublicCollections(): Promise<CollectionRecord[]> {
  return Collection.find({ isActive: true })
    .select(PUBLIC_PROJECTION)
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean<CollectionRecord[]>();
}

/** Admin list: every collection, including inactive ones. */
export async function getAdminCollections(): Promise<CollectionRecord[]> {
  return Collection.find({})
    .select(PUBLIC_PROJECTION)
    .sort({ displayOrder: 1, createdAt: 1 })
    .lean<CollectionRecord[]>();
}

export async function getCollectionBySlug(
  slug: string,
): Promise<CollectionRecord> {
  const collection = await Collection.findOne({
    slug,
    isActive: true,
  })
    .select(PUBLIC_PROJECTION)
    .lean<CollectionRecord | null>();

  if (!collection) {
    throw new AppError(httpStatus.NOT_FOUND, "Collection not found");
  }

  return collection;
}

async function findAdminCollection(
  id: string,
): Promise<AdminCollectionRecord> {
  const collection = await Collection.findById(id).lean<AdminCollectionRecord | null>();

  if (!collection) {
    throw new AppError(httpStatus.NOT_FOUND, "Collection not found");
  }

  return collection;
}

/**
 * A collection is referenced by a homepage section even when that section is
 * inactive, so the count deliberately ignores `isActive`.
 */
async function countHomepageSectionReferences(
  collectionId: Types.ObjectId,
): Promise<number> {
  const [result] = await Homepage.aggregate<{ count: number }>([
    { $match: { key: HOMEPAGE_SINGLETON_KEY } },
    { $unwind: "$sections" },
    { $match: { "sections.collection": collectionId } },
    { $count: "count" },
  ]);

  return result?.count ?? 0;
}

export async function createCollection(
  payload: CreateCollectionInput,
  file?: Express.Multer.File,
): Promise<AdminCollectionRecord> {
  const slug = await findUniqueCollectionSlug(payload.name);
  const folder = `${env.CLOUDINARY_FOLDER}/collections/${slug}`;
  let uploadedImage: string | undefined;
  let saved = false;

  try {
    if (file) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, {
        folder,
      });
      uploadedImage = uploaded.url;
    }

    const collection = await Collection.create({
      ...payload,
      slug,
      ...(uploadedImage ? { image: uploadedImage } : {}),
    });
    saved = true;

    return await findAdminCollection(collection._id.toString());
  } catch (error) {
    if (!saved && uploadedImage) {
      await deleteImagesFromCloudinary([uploadedImage]);
    }
    throw error;
  }
}

export async function updateCollection(
  id: string,
  payload: UpdateCollectionInput,
  file?: Express.Multer.File,
): Promise<AdminCollectionRecord> {
  const collection = await Collection.findById(id);
  if (!collection) {
    throw new AppError(httpStatus.NOT_FOUND, "Collection not found");
  }

  const oldImage = collection.image;

  if (payload.name !== undefined && payload.name !== collection.name) {
    collection.slug = await findUniqueCollectionSlug(
      payload.name,
      collection._id,
    );
    collection.name = payload.name;
  }

  if (payload.description !== undefined) {
    collection.description = payload.description;
  }
  if (payload.displayOrder !== undefined) {
    collection.displayOrder = payload.displayOrder;
  }
  if (payload.isActive !== undefined) {
    collection.isActive = payload.isActive;
  }

  const folder = `${env.CLOUDINARY_FOLDER}/collections/${collection.slug}`;
  let uploadedImage: string | undefined;

  try {
    if (file) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, {
        folder,
      });
      uploadedImage = uploaded.url;
      collection.image = uploadedImage;
    }

    await collection.save();
  } catch (error) {
    if (uploadedImage) {
      await deleteImagesFromCloudinary([uploadedImage]);
    }
    throw error;
  }

  if (uploadedImage && oldImage && oldImage !== uploadedImage) {
    await deleteImagesFromCloudinary([oldImage]);
  }

  return findAdminCollection(id);
}

export async function deleteCollection(
  id: string,
): Promise<{ _id: string }> {
  const collection = await Collection.findById(id)
    .select("_id image")
    .lean<{ _id: Types.ObjectId; image?: string } | null>();

  if (!collection) {
    throw new AppError(httpStatus.NOT_FOUND, "Collection not found");
  }

  const referencedByProducts = await Product.countDocuments({
    collections: collection._id,
  });

  if (referencedByProducts > 0) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Collection is in use by products",
    );
  }

  const referencedByHomepageSections =
    await countHomepageSectionReferences(collection._id);

  if (referencedByHomepageSections > 0) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Collection is in use by homepage sections",
    );
  }

  await Collection.deleteOne({ _id: collection._id });

  if (collection.image) {
    await deleteImagesFromCloudinary([collection.image]);
  }

  return { _id: collection._id.toString() };
}
