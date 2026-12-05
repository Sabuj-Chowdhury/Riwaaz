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
import { Role } from "../user/user.interface";
import { User } from "../user/user.model";
import { Collection } from "../collection/collection.model";
import { Product } from "./product.model";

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

const CARD_KEYS = [
  "_id",
  "collections",
  "images",
  "isFeatured",
  "name",
  "price",
  "slug",
  "stockStatus",
  "sizes",
].sort();

const DETAIL_KEYS = [
  "_id",
  "careInstructions",
  "collections",
  "deliveryInfo",
  "description",
  "displayOrder",
  "fabric",
  "images",
  "isFeatured",
  "name",
  "price",
  "ratingAverage",
  "related",
  "returnPolicy",
  "reviewCount",
  "slug",
  "status",
  "stockStatus",
  "sizes",
  "tags",
].sort();

let mongod: MongoMemoryServer;
type CollectionKey = "newArrivals" | "festiveEdit" | "hidden";
type FixtureSlug =
  | "aariz"
  | "faras"
  | "jashn"
  | "amaan"
  | "noor"
  | "zayn"
  | "rawan";

let authHeader: { Authorization: string };
let collectionIds: Record<CollectionKey, Types.ObjectId>;
let productIds: Record<FixtureSlug, Types.ObjectId>;

const auth = () => authHeader;

async function insertProductFixtures(): Promise<void> {
  collectionIds = {
    newArrivals: (
      await Collection.create({
        name: "New Arrivals",
        slug: "new-arrivals",
        description: "Latest cuts",
        displayOrder: 1,
        isActive: true,
      })
    )._id,
    festiveEdit: (
      await Collection.create({
        name: "Festive Edit",
        slug: "festive-edit",
        description: "Occasion pieces",
        displayOrder: 2,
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

  const docs = [
    {
      name: "Aariz",
      slug: "aariz",
      description: "Hand embroidered festive panjabi",
      price: 28500,
      images: [
        "https://res.cloudinary.com/demo/image/upload/riwaaz/aariz-1.jpg",
        "https://res.cloudinary.com/demo/image/upload/riwaaz/aariz-2.jpg",
      ],
      collections: [collectionIds.newArrivals, collectionIds.festiveEdit],
      stockStatus: "IN_STOCK" as const,
      sizes: ["S", "M"],
      status: "PUBLISHED" as const,
      tags: ["panjabi", "festive"],
      fabric: "Cotton silk",
      careInstructions: "Dry clean only",
      deliveryInfo: "3-5 working days",
      returnPolicy: "Exchange within 3 days",
      isFeatured: true,
      displayOrder: 1,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    },
    {
      name: "Faras",
      slug: "faras",
      price: 26500,
      images: [
        "https://res.cloudinary.com/demo/image/upload/riwaaz/faras-1.jpg",
      ],
      collections: [collectionIds.newArrivals],
      stockStatus: "IN_STOCK" as const,
      status: "PUBLISHED" as const,
      tags: ["panjabi"],
      isFeatured: false,
      displayOrder: 2,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    },
    {
      name: "Jashn",
      slug: "jashn",
      price: 32000,
      images: [],
      collections: [collectionIds.festiveEdit],
      stockStatus: "IN_STOCK" as const,
      status: "PUBLISHED" as const,
      tags: ["festive"],
      isFeatured: false,
      displayOrder: 3,
      createdAt: new Date("2026-01-03T00:00:00.000Z"),
      updatedAt: new Date("2026-01-03T00:00:00.000Z"),
    },
    {
      name: "Amaan",
      slug: "amaan",
      price: 18500,
      images: [],
      collections: [collectionIds.newArrivals],
      stockStatus: "OUT_OF_STOCK" as const,
      status: "PUBLISHED" as const,
      tags: ["daily"],
      isFeatured: false,
      displayOrder: 4,
      createdAt: new Date("2026-01-04T00:00:00.000Z"),
      updatedAt: new Date("2026-01-04T00:00:00.000Z"),
    },
    {
      name: "Noor",
      slug: "noor",
      price: 27500,
      images: [],
      collections: [collectionIds.festiveEdit],
      stockStatus: "IN_STOCK" as const,
      status: "PUBLISHED" as const,
      tags: ["signature"],
      isFeatured: false,
      displayOrder: 5,
      createdAt: new Date("2026-01-05T00:00:00.000Z"),
      updatedAt: new Date("2026-01-05T00:00:00.000Z"),
    },
    {
      name: "Zayn",
      slug: "zayn",
      price: 27900,
      images: [],
      collections: [collectionIds.newArrivals],
      stockStatus: "IN_STOCK" as const,
      status: "PUBLISHED" as const,
      tags: ["signature"],
      isFeatured: false,
      displayOrder: 6,
      createdAt: new Date("2026-01-06T00:00:00.000Z"),
      updatedAt: new Date("2026-01-06T00:00:00.000Z"),
    },
    {
      name: "Rawan",
      slug: "rawan",
      price: 18000,
      images: [],
      collections: [collectionIds.festiveEdit],
      stockStatus: "OUT_OF_STOCK" as const,
      status: "PUBLISHED" as const,
      tags: ["daily"],
      isFeatured: false,
      displayOrder: 7,
      createdAt: new Date("2026-01-07T00:00:00.000Z"),
      updatedAt: new Date("2026-01-07T00:00:00.000Z"),
    },
    {
      name: "Draft Piece",
      slug: "draft-piece",
      price: 9999,
      images: [],
      collections: [collectionIds.newArrivals],
      stockStatus: "IN_STOCK" as const,
      status: "DRAFT" as const,
      tags: ["draft"],
      isFeatured: false,
      displayOrder: 8,
      createdAt: new Date("2026-01-08T00:00:00.000Z"),
      updatedAt: new Date("2026-01-08T00:00:00.000Z"),
    },
  ];

  const inserted = await Product.insertMany(
    docs.map((doc) => ({ sizes: ["S", "M", "L"], ...doc })),
    { timestamps: false },
  );
  const idOf = (slug: FixtureSlug): Types.ObjectId => {
    const found = inserted.find((product) => product.slug === slug);
    if (!found) {
      throw new Error(`Missing product fixture: ${slug}`);
    }
    return found._id;
  };

  productIds = {
    aariz: idOf("aariz"),
    faras: idOf("faras"),
    jashn: idOf("jashn"),
    amaan: idOf("amaan"),
    noor: idOf("noor"),
    zayn: idOf("zayn"),
    rawan: idOf("rawan"),
  };
}

async function resetData(): Promise<void> {
  await Promise.all([
    Product.deleteMany({}),
    Collection.deleteMany({}),
    mongoose.connection.collection("reviews").deleteMany({}),
  ]);
  await insertProductFixtures();
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION ?? "7.0.14" },
  });
  await mongoose.connect(mongod.getUri(), {
    dbName: "riwaaz-product-test",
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

describe("GET /api/v1/products", () => {
  it("returns only published products in the card shape", async () => {
    const res = await request(app).get("/api/v1/products").expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Products retrieved");
    expect(res.body.meta).toEqual({
      page: 1,
      limit: 12,
      total: 7,
      totalPage: 1,
    });
    expect(res.body.data).toHaveLength(7);
    expect(Object.keys(res.body.data[0]).sort()).toEqual(CARD_KEYS);
    expect(
      res.body.data.some(
        (item: { slug: string }) => item.slug === "draft-piece",
      ),
    ).toBe(false);

    const aariz = res.body.data.find(
      (item: { slug: string }) => item.slug === "aariz",
    );
    expect(aariz.collections).toHaveLength(2);
    expect(aariz.sizes).toEqual(["S", "M"]);
    expect(Object.keys(aariz.collections[0]).sort()).toEqual([
      "_id",
      "name",
      "slug",
    ]);
  });

  it("searches name, tags and description", async () => {
    const byName = await request(app)
      .get("/api/v1/products?search=aar")
      .expect(200);
    expect(byName.body.meta.total).toBe(1);
    expect(byName.body.data[0].slug).toBe("aariz");

    const byTag = await request(app)
      .get("/api/v1/products?search=festive")
      .expect(200);
    expect(byTag.body.meta.total).toBe(2);

    const byDescription = await request(app)
      .get("/api/v1/products?search=embroidered")
      .expect(200);
    expect(byDescription.body.meta.total).toBe(1);
    expect(byDescription.body.data[0].slug).toBe("aariz");
  });

  it("filters by collection slug and counts the filtered query", async () => {
    const res = await request(app)
      .get("/api/v1/products?collection=new-arrivals")
      .expect(200);

    expect(res.body.meta.total).toBe(4);
    expect(res.body.meta.totalPage).toBe(1);
    expect(
      res.body.data.map((item: { slug: string }) => item.slug).sort(),
    ).toEqual(["aariz", "amaan", "faras", "zayn"]);
  });

  it("returns an empty page for an unknown collection", async () => {
    const res = await request(app)
      .get("/api/v1/products?collection=missing")
      .expect(200);

    expect(res.body.data).toEqual([]);
    expect(res.body.meta.total).toBe(0);
  });

  it("filters by price range and stock status", async () => {
    const byPrice = await request(app)
      .get("/api/v1/products?minPrice=18000&maxPrice=22000")
      .expect(200);
    expect(byPrice.body.meta.total).toBe(2);
    expect(
      byPrice.body.data.map((item: { slug: string }) => item.slug).sort(),
    ).toEqual(["amaan", "rawan"]);

    const byStock = await request(app)
      .get("/api/v1/products?stockStatus=OUT_OF_STOCK")
      .expect(200);
    expect(byStock.body.meta.total).toBe(2);
    expect(
      byStock.body.data.every(
        (item: { stockStatus: string }) =>
          item.stockStatus === "OUT_OF_STOCK",
      ),
    ).toBe(true);
  });

  it("sorts by price and name", async () => {
    const ascending = await request(app)
      .get("/api/v1/products?sort=price-asc")
      .expect(200);
    expect(ascending.body.data[0].slug).toBe("rawan");
    expect(ascending.body.data.at(-1).slug).toBe("jashn");

    const descending = await request(app)
      .get("/api/v1/products?sort=price-desc")
      .expect(200);
    expect(descending.body.data[0].slug).toBe("jashn");

    const byName = await request(app)
      .get("/api/v1/products?sort=name")
      .expect(200);
    expect(
      byName.body.data.map((item: { name: string }) => item.name),
    ).toEqual([
      "Aariz",
      "Amaan",
      "Faras",
      "Jashn",
      "Noor",
      "Rawan",
      "Zayn",
    ]);
  });

  it("sorts by newest first", async () => {
    const res = await request(app)
      .get("/api/v1/products?sort=newest")
      .expect(200);

    expect(res.body.data[0].slug).toBe("rawan");
    expect(res.body.data.at(-1).slug).toBe("aariz");
  });

  it("paginates and reports filtered totals", async () => {
    const res = await request(app)
      .get("/api/v1/products?sort=name&page=2&limit=3")
      .expect(200);

    expect(res.body.meta).toEqual({
      page: 2,
      limit: 3,
      total: 7,
      totalPage: 3,
    });
    expect(
      res.body.data.map((item: { name: string }) => item.name),
    ).toEqual(["Jashn", "Noor", "Rawan"]);
  });

  it("rejects an invalid stock filter", async () => {
    const res = await request(app)
      .get("/api/v1/products?stockStatus=BAD")
      .expect(400);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Validation error");
  });
});

describe("GET /api/v1/products/:slug", () => {
  it("returns the contract detail shape with rating and related products", async () => {
    await mongoose.connection.collection("reviews").insertMany([
      {
        product: productIds.aariz,
        name: "Tanvir",
        rating: 5,
        comment: "Lovely fabric",
        isVisible: true,
      },
      {
        product: productIds.aariz,
        name: "Imran",
        rating: 3,
        comment: "Good fit",
        isVisible: true,
      },
      {
        product: productIds.aariz,
        name: "Hidden",
        rating: 1,
        comment: "Not visible",
        isVisible: false,
      },
    ]);

    const res = await request(app)
      .get("/api/v1/products/aariz")
      .expect(200);

    expect(res.body.message).toBe("Product retrieved");
    expect(Object.keys(res.body.data).sort()).toEqual(DETAIL_KEYS);
    expect(res.body.data.collections).toHaveLength(2);
    expect(res.body.data.sizes).toEqual(["S", "M"]);
    expect(res.body.data.ratingAverage).toBe(4);
    expect(res.body.data.reviewCount).toBe(2);
    expect(res.body.data.related).toHaveLength(4);
    expect(
      res.body.data.related.some(
        (item: { slug: string }) => item.slug === "aariz",
      ),
    ).toBe(false);
    expect(
      res.body.data.related.every(
        (item: { collections: unknown[] }) =>
          item.collections.length > 0,
      ),
    ).toBe(true);
    expect(Object.keys(res.body.data.related[0]).sort()).toEqual(
      CARD_KEYS,
    );
  });

  it("returns zero ratings when no reviews exist", async () => {
    const res = await request(app)
      .get("/api/v1/products/aariz")
      .expect(200);

    expect(res.body.data.ratingAverage).toBe(0);
    expect(res.body.data.reviewCount).toBe(0);
  });

  it("returns 404 for draft or unknown products", async () => {
    await request(app).get("/api/v1/products/draft-piece").expect(404);
    await request(app).get("/api/v1/products/nope").expect(404);
  });
});

describe("admin product reads", () => {
  it("requires authentication for admin list and detail", async () => {
    await request(app).get("/api/v1/products/admin").expect(401);
    await request(app).get("/api/v1/products/admin/aariz").expect(401);
  });

  it("lists drafts and exposes status to the admin", async () => {
    const res = await request(app)
      .get("/api/v1/products/admin?limit=48")
      .set(auth())
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.meta.total).toBeGreaterThanOrEqual(3);
    const draft = res.body.data.find(
      (row: { slug: string }) => row.slug === "draft-piece",
    );
    expect(draft).toBeDefined();
    expect(draft.status).toBe("DRAFT");
    expect(draft).toHaveProperty("stockStatus");
  });

  it("returns an editable draft without a related array", async () => {
    const res = await request(app)
      .get("/api/v1/products/admin/draft-piece")
      .set(auth())
      .expect(200);

    expect(res.body.data.status).toBe("DRAFT");
    expect(res.body.data).toHaveProperty("tags");
    expect(res.body.data).not.toHaveProperty("related");
  });

  it("returns 404 for an unknown admin slug", async () => {
    await request(app)
      .get("/api/v1/products/admin/not-a-product")
      .set(auth())
      .expect(404);
  });
});

describe("admin product routes", () => {
  it("requires authentication", async () => {
    await request(app)
      .post("/api/v1/products")
      .send({ name: "No Auth" })
      .expect(401);
  });

  it("rejects malformed multipart JSON", async () => {
    const res = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field("data", "{not-json")
      .expect(400);

    expect(res.body.message).toBe("Invalid data payload");
    expect(cloudinary.upload).not.toHaveBeenCalled();
  });

  it("creates a product with uploaded images", async () => {
    const payload = {
      name: "Naya",
      description: "A new piece",
      price: 19000,
      collections: [
        collectionIds.newArrivals.toString(),
        collectionIds.festiveEdit.toString(),
      ],
      stockStatus: "IN_STOCK",
      sizes: ["M", "L"],
      status: "PUBLISHED",
      tags: ["panjabi"],
      isFeatured: true,
      displayOrder: 9,
    };

    const res = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field("data", JSON.stringify(payload))
      .attach("files", Buffer.from("fake-image"), {
        filename: "one.jpg",
        contentType: "image/jpeg",
      })
      .attach("files", Buffer.from("fake-image-2"), {
        filename: "two.jpg",
        contentType: "image/jpeg",
      })
      .expect(201);

    expect(res.body.data.slug).toBe("naya");
    expect(res.body.data.images).toHaveLength(2);
    expect(res.body.data.sizes).toEqual(["M", "L"]);
    expect(res.body.data.collections).toHaveLength(2);
    expect(res.body.data.collections[0]).toHaveProperty("slug");
    expect(cloudinary.upload).toHaveBeenCalledTimes(2);
    expect(cloudinary.upload.mock.calls[0]?.[1]).toEqual({
      folder: "riwaaz/products/naya",
    });
  });

  it("suffixes duplicate slugs", async () => {
    const payload = { name: "Naya", price: 19000 };

    const first = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field("data", JSON.stringify(payload))
      .expect(201);
    expect(first.body.data.slug).toBe("naya");

    const second = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field("data", JSON.stringify(payload))
      .expect(201);
    expect(second.body.data.slug).toBe("naya-2");
  });

  it("defaults sizes to all three when omitted", async () => {
    const res = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field("data", JSON.stringify({ name: "Default Sizes", price: 18000 }))
      .expect(201);

    expect(res.body.data.sizes).toEqual(["S", "M", "L"]);
  });

  it("rejects an invalid size", async () => {
    const res = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field(
        "data",
        JSON.stringify({ name: "Bad Size", price: 18000, sizes: ["XL"] }),
      )
      .expect(400);

    expect(res.body.message).toBe("Validation error");
    expect(cloudinary.upload).not.toHaveBeenCalled();
  });

  it("rejects duplicate sizes", async () => {
    const res = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field(
        "data",
        JSON.stringify({ name: "Dup Sizes", price: 18000, sizes: ["S", "S"] }),
      )
      .expect(400);

    expect(res.body.message).toBe("Validation error");
    expect(cloudinary.upload).not.toHaveBeenCalled();
  });

  it("does not upload images when collections are invalid", async () => {
    const payload = {
      name: "Bad Collection",
      price: 1000,
      collections: [new Types.ObjectId().toString()],
    };

    const res = await request(app)
      .post("/api/v1/products")
      .set(auth())
      .field("data", JSON.stringify(payload))
      .attach("files", Buffer.from("fake-image"), {
        filename: "one.jpg",
        contentType: "image/jpeg",
      })
      .expect(400);

    expect(res.body.message).toBe(
      "One or more collections do not exist",
    );
    expect(cloudinary.upload).not.toHaveBeenCalled();
  });

  it("updates fields, regenerates the slug and cleans removed images", async () => {
    const product = await Product.findById(productIds.aariz).lean();
    const oldImages = product?.images ?? [];

    const res = await request(app)
      .patch(`/api/v1/products/${productIds.aariz.toString()}`)
      .set(auth())
      .field(
        "data",
        JSON.stringify({
          name: "Aariz Royal",
          deleteImagesUrl: [oldImages[0]],
          stockStatus: "OUT_OF_STOCK",
          sizes: ["S"],
        }),
      )
      .attach("files", Buffer.from("new-image"), {
        filename: "new.jpg",
        contentType: "image/jpeg",
      })
      .expect(200);

    expect(res.body.data.slug).toBe("aariz-royal");
    expect(res.body.data.name).toBe("Aariz Royal");
    expect(res.body.data.stockStatus).toBe("OUT_OF_STOCK");
    expect(res.body.data.sizes).toEqual(["S"]);
    expect(res.body.data.images).toHaveLength(2);
    expect(res.body.data.images[0]).toBe(oldImages[1]);
    expect(cloudinary.upload.mock.calls[0]?.[1]).toEqual({
      folder: "riwaaz/products/aariz-royal",
    });
    expect(cloudinary.remove).toHaveBeenCalledWith([oldImages[0]]);
  });

  it("can unpublish a product", async () => {
    await request(app)
      .patch(`/api/v1/products/${productIds.faras.toString()}`)
      .set(auth())
      .field("data", JSON.stringify({ status: "DRAFT" }))
      .expect(200);

    await request(app).get("/api/v1/products/faras").expect(404);
  });

  it("deletes the product, its reviews and its images", async () => {
    await mongoose.connection.collection("reviews").insertOne({
      product: productIds.faras,
      name: "Imran",
      rating: 5,
      comment: "Great",
      isVisible: true,
    });

    const product = await Product.findById(productIds.faras).lean();
    const images = product?.images ?? [];

    const res = await request(app)
      .delete(`/api/v1/products/${productIds.faras.toString()}`)
      .set(auth())
      .expect(200);

    expect(res.body.data._id).toBe(productIds.faras.toString());
    expect(await Product.findById(productIds.faras)).toBeNull();
    expect(
      await mongoose.connection
        .collection("reviews")
        .countDocuments({ product: productIds.faras }),
    ).toBe(0);
    expect(cloudinary.remove).toHaveBeenCalledWith(images);
  });

  it("returns 404 when deleting a missing product", async () => {
    await request(app)
      .delete(`/api/v1/products/${new Types.ObjectId().toString()}`)
      .set(auth())
      .expect(404);
  });
});
