import httpStatus from "http-status-codes";
import mongoose, {
  Types,
  type QueryFilter,
  type SortOrder,
} from "mongoose";
import { env } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import {
  deleteImagesFromCloudinary,
  uploadBufferToCloudinary,
} from "../../utils/upload";
import { Collection } from "../collection/collection.model";
import {
  findUniqueProductSlug,
  Product,
} from "./product.model";
import type {
  AdminProductCard,
  AdminProductListQuery,
  CollectionRef,
  IProduct,
  ProductCard,
  ProductDetail,
  ProductListMeta,
  ProductListQuery,
  ProductSort,
} from "./product.interface";
import type {
  CreateProductInput,
  UpdateProductInput,
} from "./product.validation";

const CARD_PROJECTION =
  "_id name slug price images collections stockStatus sizes isFeatured";

const DETAIL_PROJECTION = `${CARD_PROJECTION} description status tags fabric careInstructions deliveryInfo returnPolicy displayOrder`;

const SORT_MAP: Record<ProductSort, Record<string, SortOrder>> = {
  newest: { createdAt: -1 },
  "price-asc": { price: 1 },
  "price-desc": { price: -1 },
  name: { name: 1 },
};

type ProductDetailRecord = Omit<
  ProductDetail,
  "ratingAverage" | "reviewCount" | "related"
>;

type AdminProductRecord = Omit<IProduct, "collections"> & {
  _id: Types.ObjectId;
  collections: CollectionRef[];
};

interface ReviewSummaryRow {
  _id: null;
  average: number;
  count: number;
}

interface ReviewSummary {
  ratingAverage: number;
  reviewCount: number;
}

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const buildMeta = (
  page: number,
  limit: number,
  total: number,
): ProductListMeta => ({
  page,
  limit,
  total,
  totalPage: Math.max(1, Math.ceil(total / limit)),
});

const collectionsPopulate = {
  path: "collections",
  select: "_id name slug",
} as const;

async function assertCollectionsExist(ids: string[]): Promise<void> {
  const uniqueIds = [...new Set(ids)];
  if (uniqueIds.length === 0) return;

  const count = await Collection.countDocuments({ _id: { $in: uniqueIds } });
  if (count !== uniqueIds.length) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "One or more collections do not exist",
    );
  }
}

async function getReviewSummary(
  productId: Types.ObjectId,
): Promise<ReviewSummary> {
  try {
    const reviews = mongoose.connection.collection("reviews");
    const rows = await reviews
      .aggregate<ReviewSummaryRow>([
        {
          $match: {
            product: { $in: [productId, productId.toString()] },
            isVisible: true,
          },
        },
        {
          $group: {
            _id: null,
            average: { $avg: "$rating" },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();

    const row = rows[0];
    if (!row || row.count === 0) {
      return { ratingAverage: 0, reviewCount: 0 };
    }

    return {
      ratingAverage: Math.round(row.average * 10) / 10,
      reviewCount: row.count,
    };
  } catch {
    return { ratingAverage: 0, reviewCount: 0 };
  }
}

async function getRelatedProducts(
  productId: Types.ObjectId,
  collectionIds: Types.ObjectId[],
): Promise<ProductCard[]> {
  if (collectionIds.length === 0) return [];

  return Product.find({
    status: "PUBLISHED",
    _id: { $ne: productId },
    collections: { $in: collectionIds },
  })
    .select(CARD_PROJECTION)
    .populate(collectionsPopulate)
    .sort({ displayOrder: 1, createdAt: -1 })
    .limit(4)
    .lean<ProductCard[]>();
}

export async function getPublicProducts(query: ProductListQuery): Promise<{
  data: ProductCard[];
  meta: ProductListMeta;
}> {
  const filter: QueryFilter<IProduct> = { status: "PUBLISHED" };

  if (query.collection) {
    const collection = await Collection.findOne({
      slug: query.collection,
      isActive: true,
    })
      .select("_id")
      .lean<{ _id: Types.ObjectId } | null>();

    if (!collection) {
      return {
        data: [],
        meta: buildMeta(query.page, query.limit, 0),
      };
    }

    filter.collections = collection._id;
  }

  if (query.search) {
    const term = escapeRegex(query.search);
    filter.$or = [
      { name: { $regex: term, $options: "i" } },
      { tags: { $regex: term, $options: "i" } },
      { description: { $regex: term, $options: "i" } },
    ];
  }

  const price: { $gte?: number; $lte?: number } = {};
  if (query.minPrice !== undefined) price.$gte = query.minPrice;
  if (query.maxPrice !== undefined) price.$lte = query.maxPrice;
  if (Object.keys(price).length > 0) {
    filter.price = price;
  }

  if (query.stockStatus) {
    filter.stockStatus = query.stockStatus;
  }

  const skip = (query.page - 1) * query.limit;

  const [data, total] = await Promise.all([
    Product.find(filter)
      .select(CARD_PROJECTION)
      .populate(collectionsPopulate)
      .sort(SORT_MAP[query.sort])
      .skip(skip)
      .limit(query.limit)
      .lean<ProductCard[]>(),
    Product.countDocuments(filter),
  ]);

  return {
    data,
    meta: buildMeta(query.page, query.limit, total),
  };
}

/**
 * Admin catalogue list. Unlike the public list this includes DRAFT products
 * and exposes `status` so the admin can see what is live.
 */
export async function getAdminProducts(query: AdminProductListQuery): Promise<{
  data: AdminProductCard[];
  meta: ProductListMeta;
}> {
  const filter: QueryFilter<IProduct> = {};

  if (query.status) {
    filter.status = query.status;
  }

  if (query.collection) {
    const collection = await Collection.findOne({ slug: query.collection })
      .select("_id")
      .lean<{ _id: Types.ObjectId } | null>();

    if (!collection) {
      return {
        data: [],
        meta: buildMeta(query.page, query.limit, 0),
      };
    }

    filter.collections = collection._id;
  }

  if (query.search) {
    const term = escapeRegex(query.search);
    filter.$or = [
      { name: { $regex: term, $options: "i" } },
      { tags: { $regex: term, $options: "i" } },
      { description: { $regex: term, $options: "i" } },
    ];
  }

  const price: { $gte?: number; $lte?: number } = {};
  if (query.minPrice !== undefined) price.$gte = query.minPrice;
  if (query.maxPrice !== undefined) price.$lte = query.maxPrice;
  if (Object.keys(price).length > 0) {
    filter.price = price;
  }

  if (query.stockStatus) {
    filter.stockStatus = query.stockStatus;
  }

  const skip = (query.page - 1) * query.limit;
  const projection = `${CARD_PROJECTION} status`;

  const [data, total] = await Promise.all([
    Product.find(filter)
      .select(projection)
      .populate(collectionsPopulate)
      .sort(SORT_MAP[query.sort])
      .skip(skip)
      .limit(query.limit)
      .lean<AdminProductCard[]>(),
    Product.countDocuments(filter),
  ]);

  return {
    data,
    meta: buildMeta(query.page, query.limit, total),
  };
}

/**
 * Admin detail lookup. Unlike the public detail this works for DRAFT products
 * and includes every editable field the admin form needs.
 */
export async function getAdminProductBySlug(
  slug: string,
): Promise<Omit<ProductDetail, "related">> {
  const product = await Product.findOne({ slug })
    .select(DETAIL_PROJECTION)
    .populate(collectionsPopulate)
    .lean<ProductDetailRecord | null>();

  if (!product) {
    throw new AppError(httpStatus.NOT_FOUND, "Product not found");
  }

  const summary = await getReviewSummary(product._id);

  return {
    ...product,
    ...summary,
  };
}

export async function getProductBySlug(
  slug: string,
): Promise<ProductDetail> {
  const product = await Product.findOne({
    slug,
    status: "PUBLISHED",
  })
    .select(DETAIL_PROJECTION)
    .populate(collectionsPopulate)
    .lean<ProductDetailRecord | null>();

  if (!product) {
    throw new AppError(httpStatus.NOT_FOUND, "Product not found");
  }

  const collectionIds = (product.collections ?? []).map((item) => item._id);

  const [summary, related] = await Promise.all([
    getReviewSummary(product._id),
    getRelatedProducts(product._id, collectionIds),
  ]);

  return {
    ...product,
    ...summary,
    related,
  };
}

async function findAdminProduct(id: string): Promise<AdminProductRecord> {
  const product = await Product.findById(id)
    .populate(collectionsPopulate)
    .lean<AdminProductRecord | null>();

  if (!product) {
    throw new AppError(httpStatus.NOT_FOUND, "Product not found");
  }

  return product;
}

export async function createProduct(
  payload: CreateProductInput,
  files: Express.Multer.File[],
): Promise<AdminProductRecord> {
  await assertCollectionsExist(payload.collections);

  const slug = await findUniqueProductSlug(payload.name);
  const folder = `${env.CLOUDINARY_FOLDER}/products/${slug}`;
  const uploadedImages: string[] = [];
  let saved = false;

  try {
    for (const file of files) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, { folder });
      uploadedImages.push(uploaded.url);
    }

    const product = await Product.create({
      ...payload,
      slug,
      collections: payload.collections.map((id) => new Types.ObjectId(id)),
      images: uploadedImages,
    });
    saved = true;

    return await findAdminProduct(product._id.toString());
  } catch (error) {
    if (!saved) {
      await deleteImagesFromCloudinary(uploadedImages);
    }
    throw error;
  }
}

export async function updateProduct(
  id: string,
  payload: UpdateProductInput,
  files: Express.Multer.File[],
): Promise<AdminProductRecord> {
  const product = await Product.findById(id);
  if (!product) {
    throw new AppError(httpStatus.NOT_FOUND, "Product not found");
  }

  const {
    deleteImagesUrl = [],
    imagesOrder,
    ...fields
  } = payload;

  if (fields.collections !== undefined) {
    await assertCollectionsExist(fields.collections);
    product.collections = fields.collections.map(
      (collectionId) => new Types.ObjectId(collectionId),
    );
  }

  if (fields.name !== undefined && fields.name !== product.name) {
    product.slug = await findUniqueProductSlug(fields.name, product._id);
    product.name = fields.name;
  }

  if (fields.description !== undefined) {
    product.description = fields.description;
  }
  if (fields.price !== undefined) product.price = fields.price;
  if (fields.tags !== undefined) product.tags = fields.tags;
  if (fields.fabric !== undefined) product.fabric = fields.fabric;
  if (fields.careInstructions !== undefined) {
    product.careInstructions = fields.careInstructions;
  }
  if (fields.deliveryInfo !== undefined) {
    product.deliveryInfo = fields.deliveryInfo;
  }
  if (fields.returnPolicy !== undefined) {
    product.returnPolicy = fields.returnPolicy;
  }
  if (fields.isFeatured !== undefined) {
    product.isFeatured = fields.isFeatured;
  }
  if (fields.displayOrder !== undefined) {
    product.displayOrder = fields.displayOrder;
  }
  if (fields.stockStatus !== undefined) {
    product.stockStatus = fields.stockStatus;
  }
  if (fields.sizes !== undefined) {
    product.sizes = fields.sizes;
  }
  if (fields.status !== undefined) {
    product.status = fields.status;
  }

  const deletedUrls = product.images.filter((url) =>
    deleteImagesUrl.includes(url),
  );
  const remainingImages = product.images.filter(
    (url) => !deleteImagesUrl.includes(url),
  );

  const folder = `${env.CLOUDINARY_FOLDER}/products/${product.slug}`;
  const uploadedImages: string[] = [];

  try {
    for (const file of files) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, { folder });
      uploadedImages.push(uploaded.url);
    }

    if (imagesOrder && imagesOrder.length > 0) {
      const orderedExisting = imagesOrder.filter((url) =>
        remainingImages.includes(url),
      );
      const unorderedExisting = remainingImages.filter(
        (url) => !orderedExisting.includes(url),
      );
      product.images = [
        ...orderedExisting,
        ...uploadedImages,
        ...unorderedExisting,
      ];
    } else {
      product.images = [...remainingImages, ...uploadedImages];
    }
    await product.save();
  } catch (error) {
    await deleteImagesFromCloudinary(uploadedImages);
    throw error;
  }

  await deleteImagesFromCloudinary(deletedUrls);

  return findAdminProduct(id);
}

export async function deleteProduct(
  id: string,
): Promise<{ _id: string }> {
  const product = await Product.findById(id)
    .select("_id images")
    .lean<{ _id: Types.ObjectId; images: string[] } | null>();

  if (!product) {
    throw new AppError(httpStatus.NOT_FOUND, "Product not found");
  }

  await mongoose.connection.collection("reviews").deleteMany({
    product: { $in: [product._id, product._id.toString()] },
  });
  await Product.deleteOne({ _id: product._id });
  await deleteImagesFromCloudinary(product.images ?? []);

  return { _id: product._id.toString() };
}
