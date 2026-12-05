import mongoose, { Types } from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import app from "../../../app";
import { generateToken } from "../../utils/jwt";
import { HOMEPAGE_SINGLETON_KEY, Homepage } from "../homepage/homepage.model";
import { Product } from "../product/product.model";
import { Role } from "../user/user.interface";
import { User } from "../user/user.model";
import { Collection } from "./collection.model";

const cloudinary = vi.hoisted(() => {
  let counter = 0;
  const upload = vi.fn(
    async (
      _buffer: Buffer,
      options: { folder?: string; publicId?: string } = {},
    ) => {
      counter += 1;
      const folder = options.folder ?? "riwaaz";
      return {
        url: `https://res.cloudinary.com/demo/image/upload/${folder}/image-${counter}.jpg`,
        publicId: `${folder}/image-${counter}`,
      };
    },
  );
  const remove = vi.fn(async (_urls: string[]) => undefined);

  return {
    upload,
    remove,
    reset: () => {
      counter = 0;
      upload.mockClear();
      remove.mockClear();
    },
  };
});

vi.mock("../../utils/upload", () => ({
  uploadBufferToCloudinary: cloudinary.upload,
  deleteImagesFromCloudinary: cloudinary.remove,
}));

const testEnv = vi.hoisted(() => {
  const env = {
    NODE_ENV: "test",
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-value-123456",
    JWT_REFRESH_SECRET: "test-refresh-secret-value-123456",
    SUPER_ADMIN_USERNAME: "admin",
    SUPER_ADMIN_PASSWORD: "password123",
    FRONTEND_URL: "http://localhost:3000",
    CLOUDINARY_CLOUD_NAME: "test",
    CLOUDINARY_API_KEY: "test",
    CLOUDINARY_API_SECRET: "test",
  } as const;

  for (const [key, value] of Object.entries(env)) {
    process.env[key] = value;
  }

  return env;
});

const COLLECTION_KEYS = [
  "_id",
  "description",
  "displayOrder",
  "image",
  "isActive",
  "name",
  "slug",
].sort();

type CollectionKey = "signature" | "newArrivals" | "hidden";

let mongod: MongoMemoryServer;
let authHeader: { Authorization: string };
let collectionIds: Record<CollectionKey, Types.ObjectId>;

const auth = () => authHeader;

async function insertFixtures(): Promise<void> {
  collectionIds = {
    signature: (
      await Collection.create({
        name: "Signature",
        slug: "signature",
        description: "House signatures",
        image:
          "https://res.cloudinary.com/demo/image/upload/riwaaz/collections/signature.jpg",
        displayOrder: 2,
        isActive: true,
      })
    )._id,
    newArrivals: (
      await Collection.create({
        name: "New Arrivals",
        slug: "new-arrivals",
        description: "Latest cuts",
        image:
          "https://res.cloudinary.com/demo/image/upload/riwaaz/collections/new-arrivals.jpg",
        displayOrder: 1,
        isActive: true,
      })
    )._id,
    hidden: (
      await Collection.create({
        name: "Hidden",
        slug: "hidden",
        description: "Not public",
        displayOrder: 3,
        isActive: false,
      })
    )._id,
  };
}

async function resetData(): Promise<void> {
  await Promise.all([
    Homepage.deleteMany({}),
    Product.deleteMany({}),
    Collection.deleteMany({}),
    mongoose.connection.collection("reviews").deleteMany({}),
  ]);
  await insertFixtures();
}

async function createHomepageWithSections(
  sections: { collection: Types.ObjectId; isActive: boolean }[],
): Promise<void> {
  await Homepage.create({
    key: HOMEPAGE_SINGLETON_KEY,
    hero: {
      image:
        "https://res.cloudinary.com/demo/image/upload/riwaaz/homepage/hero.jpg",
      eyebrow: "New Arrivals",
      title: "Riwaaz",
      subtitle: "Explore the collection",
      ctaLabel: "Shop now",
      ctaHref: "/products",
    },
    sections: sections.map((section, index) => ({
      title: `Section ${index + 1}`,
      collection: section.collection,
      limit: 4,
      displayOrder: index + 1,
      isActive: section.isActive,
      showShopAll: true,
    })),
  });
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION ?? "7.0.14" },
  });
  await mongoose.connect(mongod.getUri(), {
    dbName: "riwaaz-collection-test",
  });

  const admin = await User.create({
    name: "Test Admin",
    username: "test-admin",
    password: "hashed-password",
    role: Role.SUPER_ADMIN,
    isActive: true,
    isDeleted: false,
    tokenVersion: 0,
  });

  const token = generateToken(
    {
      userID: admin._id.toString(),
      username: admin.username,
      role: admin.role,
      tokenVersion: admin.tokenVersion,
    },
    testEnv.JWT_ACCESS_SECRET,
    "15m",
  );

  authHeader = { Authorization: `Bearer ${token}` };
}, 120_000);

beforeEach(async () => {
  cloudinary.reset();
  await resetData();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
}, 30_000);

describe("public collection routes", () => {
  it("lists active collections sorted by display order", async () => {
    const res = await request(app).get("/api/v1/collections").expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Collections retrieved");
    expect(res.body.data).toHaveLength(2);
    expect(
      res.body.data.map((item: { slug: string }) => item.slug),
    ).toEqual(["new-arrivals", "signature"]);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(
      COLLECTION_KEYS,
    );
  });

  it("returns an active collection by slug", async () => {
    const res = await request(app)
      .get("/api/v1/collections/signature")
      .expect(200);

    expect(res.body.message).toBe("Collection retrieved");
    expect(res.body.data.name).toBe("Signature");
    expect(Object.keys(res.body.data).sort()).toEqual(COLLECTION_KEYS);
  });

  it("returns 404 for inactive or unknown collections", async () => {
    await request(app).get("/api/v1/collections/hidden").expect(404);
    await request(app).get("/api/v1/collections/missing").expect(404);
  });
});

describe("admin collection routes", () => {
  it("requires authentication", async () => {
    await request(app)
      .post("/api/v1/collections")
      .send({ name: "No Auth" })
      .expect(401);
  });

  it("creates a collection with an image", async () => {
    const res = await request(app)
      .post("/api/v1/collections")
      .set(auth())
      .field(
        "data",
        JSON.stringify({
          name: "Summer",
          description: "Warm weather pieces",
          displayOrder: 4,
          isActive: true,
        }),
      )
      .attach("file", Buffer.from("fake-image"), {
        filename: "summer.jpg",
        contentType: "image/jpeg",
      })
      .expect(201);

    expect(res.body.message).toBe("Collection created");
    expect(res.body.data.slug).toBe("summer");
    expect(res.body.data.image).toContain("riwaaz/collections/summer");
    expect(cloudinary.upload).toHaveBeenCalledTimes(1);
    expect(cloudinary.upload.mock.calls[0]?.[1]).toEqual({
      folder: "riwaaz/collections/summer",
    });
  });

  it("suffixes duplicate collection slugs", async () => {
    const first = await request(app)
      .post("/api/v1/collections")
      .set(auth())
      .field("data", JSON.stringify({ name: "Summer" }))
      .expect(201);
    expect(first.body.data.slug).toBe("summer");

    const second = await request(app)
      .post("/api/v1/collections")
      .set(auth())
      .field("data", JSON.stringify({ name: "Summer" }))
      .expect(201);
    expect(second.body.data.slug).toBe("summer-2");
  });

  it("replaces the image and deletes the old one after saving", async () => {
    const oldImage = (
      await Collection.findById(collectionIds.signature).lean()
    )?.image;

    const res = await request(app)
      .patch(`/api/v1/collections/${collectionIds.signature.toString()}`)
      .set(auth())
      .field(
        "data",
        JSON.stringify({ name: "Signature Edit", isActive: true }),
      )
      .attach("file", Buffer.from("new-image"), {
        filename: "new.jpg",
        contentType: "image/jpeg",
      })
      .expect(200);

    expect(res.body.data.slug).toBe("signature-edit");
    expect(res.body.data.name).toBe("Signature Edit");
    expect(cloudinary.upload.mock.calls[0]?.[1]).toEqual({
      folder: "riwaaz/collections/signature-edit",
    });
    expect(cloudinary.remove).toHaveBeenCalledWith([oldImage]);
  });

  it("hides a collection without replacing its image", async () => {
    await request(app)
      .patch(`/api/v1/collections/${collectionIds.signature.toString()}`)
      .set(auth())
      .field("data", JSON.stringify({ isActive: false }))
      .expect(200);

    await request(app).get("/api/v1/collections/signature").expect(404);
    expect(cloudinary.remove).not.toHaveBeenCalled();
  });

  it("returns 409 when products still reference the collection", async () => {
    await Product.create({
      name: "Referencing Product",
      price: 1000,
      collections: [collectionIds.signature],
    });

    const res = await request(app)
      .delete(`/api/v1/collections/${collectionIds.signature.toString()}`)
      .set(auth())
      .expect(409);

    expect(res.body.message).toBe("Collection is in use by products");
    expect(
      await Collection.findById(collectionIds.signature),
    ).not.toBeNull();
  });

  it("returns 409 when a homepage section references the collection", async () => {
    await createHomepageWithSections([
      { collection: collectionIds.signature, isActive: true },
    ]);

    const res = await request(app)
      .delete(`/api/v1/collections/${collectionIds.signature.toString()}`)
      .set(auth())
      .expect(409);

    expect(res.body.message).toBe(
      "Collection is in use by homepage sections",
    );
    expect(
      await Collection.findById(collectionIds.signature),
    ).not.toBeNull();
  });

  it("returns 409 when only an inactive homepage section references the collection", async () => {
    await createHomepageWithSections([
      { collection: collectionIds.newArrivals, isActive: false },
    ]);

    const res = await request(app)
      .delete(
        `/api/v1/collections/${collectionIds.newArrivals.toString()}`,
      )
      .set(auth())
      .expect(409);

    expect(res.body.message).toBe(
      "Collection is in use by homepage sections",
    );
    expect(
      await Collection.findById(collectionIds.newArrivals),
    ).not.toBeNull();
  });

  it("deletes a collection referenced by neither products nor homepage sections", async () => {
    await createHomepageWithSections([
      { collection: collectionIds.signature, isActive: true },
    ]);

    const res = await request(app)
      .delete(`/api/v1/collections/${collectionIds.hidden.toString()}`)
      .set(auth())
      .expect(200);

    expect(res.body.data._id).toBe(collectionIds.hidden.toString());
    expect(
      await Collection.findById(collectionIds.hidden),
    ).toBeNull();
  });

  it("deletes an unused collection and its image", async () => {
    const collection = await Collection.findById(
      collectionIds.newArrivals,
    ).lean();
    const image = collection?.image;

    const res = await request(app)
      .delete(
        `/api/v1/collections/${collectionIds.newArrivals.toString()}`,
      )
      .set(auth())
      .expect(200);

    expect(res.body.data._id).toBe(
      collectionIds.newArrivals.toString(),
    );
    expect(
      await Collection.findById(collectionIds.newArrivals),
    ).toBeNull();
    expect(cloudinary.remove).toHaveBeenCalledWith([image]);
  });

  it("returns 404 when deleting a missing collection", async () => {
    await request(app)
      .delete(`/api/v1/collections/${new Types.ObjectId().toString()}`)
      .set(auth())
      .expect(404);
  });
});
