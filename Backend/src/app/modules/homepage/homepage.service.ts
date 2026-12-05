import httpStatus from "http-status-codes";
import { Types } from "mongoose";
import { env } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import {
  deleteImagesFromCloudinary,
  uploadBufferToCloudinary,
} from "../../utils/upload";
import { Collection } from "../collection/collection.model";
import { Product } from "../product/product.model";
import type {
  CollectionRef,
  ProductCard,
} from "../product/product.interface";
import type {
  AdminHomepageRecord,
  Homepage as HomepagePayload,
  HomeSection,
  PopulatedHomepage,
  PopulatedHomeSection,
} from "./homepage.interface";
import { HOMEPAGE_SINGLETON_KEY, Homepage } from "./homepage.model";
import type { UpdateHomepageInput } from "./homepage.validation";

const HERO_PROJECTION = "hero";
const SECTION_PROJECTION =
  "sections.title sections.collection sections.limit sections.displayOrder sections.isActive sections.showShopAll";

const CARD_PROJECTION =
  "_id name slug price images collections stockStatus sizes isFeatured";

const collectionPopulate = {
  path: "collections",
  select: "_id name slug",
} as const;

const sectionCollectionPopulate = {
  path: "sections.collection",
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

async function loadSectionProducts(
  section: PopulatedHomeSection,
): Promise<ProductCard[]> {
  if (!section.collection) return [];

  const collectionId = section.collection._id ?? section.collection;
  if (!Types.ObjectId.isValid(collectionId)) return [];

  return Product.find({
    status: "PUBLISHED",
    collections: collectionId,
  })
    .select(CARD_PROJECTION)
    .populate(collectionPopulate)
    .sort({ displayOrder: 1, createdAt: -1 })
    .limit(section.limit)
    .lean<ProductCard[]>();
}

export async function getPublicHomepage(): Promise<HomepagePayload> {
  const homepage = await Homepage.findOne({
    key: HOMEPAGE_SINGLETON_KEY,
  })
    .select(`${HERO_PROJECTION} ${SECTION_PROJECTION}`)
    .populate(sectionCollectionPopulate)
    .lean<PopulatedHomepage | null>();

  if (!homepage) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Homepage is not configured yet",
    );
  }

  const activeSections = [...homepage.sections]
    .filter((section) => section.isActive)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const sections = await Promise.all(
    activeSections.map(async (section): Promise<HomeSection | null> => {
      const collection = section.collection as CollectionRef | null;
      if (!collection?.slug) return null;

      const products = await loadSectionProducts(section);

      return {
        title: section.title,
        slug: collection.slug,
        limit: section.limit,
        displayOrder: section.displayOrder,
        isActive: section.isActive,
        showShopAll: section.showShopAll,
        products,
      };
    }),
  );

  return {
    hero: homepage.hero,
    sections: sections.filter(
      (section): section is HomeSection => section !== null,
    ),
  };
}

/** Admin read: raw singleton, including inactive sections and collection ids. */
export async function getAdminHomepage(): Promise<AdminHomepageRecord> {
  const homepage = await Homepage.findOne({
    key: HOMEPAGE_SINGLETON_KEY,
  }).lean<AdminHomepageRecord | null>();

  if (!homepage) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Homepage is not configured yet",
    );
  }

  return homepage;
}

export async function updateHomepage(
  payload: UpdateHomepageInput,
  file?: Express.Multer.File,
): Promise<AdminHomepageRecord> {
  await assertCollectionsExist(
    payload.sections.map((section) => section.collection),
  );

  const existing = await Homepage.findOne({
    key: HOMEPAGE_SINGLETON_KEY,
  })
    .select(`${HERO_PROJECTION} ${SECTION_PROJECTION}`)
    .lean<Pick<AdminHomepageRecord, "hero"> | null>();

  const folder = `${env.CLOUDINARY_FOLDER}/homepage`;
  let uploadedImage: string | undefined;

  try {
    if (file) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, { folder });
      uploadedImage = uploaded.url;
    }

    const heroImage =
      uploadedImage ?? payload.hero.image ?? existing?.hero?.image;

    if (!heroImage) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Hero image is required",
      );
    }

    const saved = await Homepage.findOneAndUpdate(
      { key: HOMEPAGE_SINGLETON_KEY },
      {
        $set: {
          hero: { ...payload.hero, image: heroImage },
          sections: payload.sections.map((section) => ({
            ...section,
            collection: new Types.ObjectId(section.collection),
          })),
        },
        $setOnInsert: { key: HOMEPAGE_SINGLETON_KEY },
      },
      {
        upsert: true,
        returnDocument: "after",
        runValidators: true,
        setDefaultsOnInsert: true,
      },
    ).lean<AdminHomepageRecord | null>();

    if (!saved) {
      throw new AppError(
        httpStatus.INTERNAL_SERVER_ERROR,
        "Homepage could not be saved",
      );
    }

    const previousImage = existing?.hero?.image;
    if (
      previousImage &&
      previousImage !== saved.hero.image
    ) {
      await deleteImagesFromCloudinary([previousImage]);
    }

    return saved;
  } catch (error) {
    if (uploadedImage) {
      await deleteImagesFromCloudinary([uploadedImage]);
    }
    throw error;
  }
}
