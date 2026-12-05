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
import { Collection } from "../collection/collection.model";
import { Product } from "../product/product.model";
import { Role } from "../user/user.interface";
import { User } from "../user/user.model";
import { Homepage } from "./homepage.model";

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
        url: `https://res.cloudinary.com/demo/image/upload/${folder}/hero-${counter}.jpg`,
        publicId: `${folder}/hero-${counter}`,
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
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-unused-homepage-db",
    JWT_ACCESS_SECRET: "test-access-secret-value-123456",
    JWT_REFRESH_SECRET: "test-refresh-secret-value-123456",
    SUPER_ADMIN_USERNAME: "admin",
    SUPER_ADMIN_PASSWORD: "password123",
    FRONTEND_URL: "http://localhost:3000",
    CLOUDINARY_CLOUD_NAME: "test",
    CLOUDINARY_API_KEY: "test",
    CLOUDINARY_API_SECRET: "test",
    CLOUDINARY_FOLDER: "riwaaz-test",
  } as const;

  for (const [key, value] of Object.entries(env)) {
    process.env[key] = value;
  }

  return env;
});

const API = "/api/v1/homepage";

const HERO_KEYS = [
  "ctaHref",
  "ctaLabel",
  "eyebrow",
  "image",
  "subtitle",
  "title",
].sort();

const SECTION_KEYS = [
  "displayOrder",
  "isActive",
  "limit",
  "products",
  "showShopAll",
  "slug",
  "title",
].sort();

const CARD_KEYS = [
  "_id",
  "collections",
  "images",
  "isFeatured",
  "name",
  "price",
  "sizes",
  "slug",
  "stockStatus",
].sort();

const OLD_HERO_IMAGE =
  "https://res.cloudinary.com/demo/image/upload/riwaaz-test/homepage/old-hero.jpg";

type CollectionKey = "newArrivals" | "festiveEdit" | "signature" | "hidden";

let mongod: MongoMemoryServer;
let authHeader: { Authorization: string };
let collectionIds: Record<CollectionKey, Types.ObjectId>;

const auth = () => authHeader;

function heroPayload(overrides: Record<string, string> = {}) {
  return {
    image: OLD_HERO_IMAGE,
    eyebrow: "New Arrivals",
    title: "RIWAAZ, WORN FORWARD",
    subtitle: "Explore the Collection",
    ctaLabel: "Explore the Collection",
    ctaHref: "/products",
    ...overrides,
  };
}

function homepagePayload(overrides: Record<string, unknown> = {}) {
  return {
    hero: heroPayload(),
    sections: [
      {
        title: "New Arrivals",
        collection: collectionIds.newArrivals.toString(),
        limit: 2,
        displayOrder: 1,
        isActive: true,
        showShopAll: false,
      },
      {
        title: "Festive Edit",
        collection: collectionIds.festiveEdit.toString(),
        limit: 10,
        displayOrder: 2,
        isActive: true,
        showShopAll: true,
      },
    ],
    ...overrides,
  };
}

async function insertFixtures(): Promise<void> {
  collectionIds = {
    newArrivals: (
      await Collection.create({
        name: "New Arrivals",
        slug: "new-arrivals",
        displayOrder: 1,
        isActive: true,
      })
    )._id,
    festiveEdit: (
      await Collection.create({
        name: "Festive Edit",
        slug: "festive-edit",
        displayOrder: 2,
        isActive: true,
      })
    )._id,
    signature: (
      await Collection.create({
        name: "Signature",
        slug: "signature",
        displayOrder: 3,
        isActive: true,
      })
    )._id,
    hidden: (
      await Collection.create({
        name: "Hidden",
        slug: "hidden",
        displayOrder: 4,
        isActive: false,
      })
    )._id,
  };

  const products = [
    {
      name: "Aariz",
      slug: "aariz",
      price: 28500,
      images: ["https://res.cloudinary.com/demo/image/upload/riwaaz/aariz.jpg"],
      collections: [collectionIds.newArrivals, collectionIds.festiveEdit],
      status: "PUBLISHED" as const,
      displayOrder: 1,
      isFeatured: true,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
      updatedAt: new Date("2026-01-01T00:00:00.000Z"),
    },
    {
      name: "Faras",
      slug: "faras",
      price: 26500,
      images: [],
      collections: [collectionIds.newArrivals],
      status: "PUBLISHED" as const,
      displayOrder: 2,
      createdAt: new Date("2026-01-02T00:00:00.000Z"),
      updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    },
    {
      name: "Rihan",
      slug: "rihan",
      price: 24500,
      images: [],
      collections: [collectionIds.newArrivals],
      status: "PUBLISHED" as const,
      displayOrder: 3,
      createdAt: new Date("2026-01-03T00:00:00.000Z"),
      updatedAt: new Date("2026-01-03T00:00:00.000Z"),
    },
    {
      name: "Zayn",
      slug: "zayn",
      price: 27500,
      images: [],
      collections: [collectionIds.newArrivals],
      status: "PUBLISHED" as const,
      displayOrder: 4,
      createdAt: new Date("2026-01-04T00:00:00.000Z"),
      updatedAt: new Date("2026-01-04T00:00:00.000Z"),
    },
    {
      name: "Draft Piece",
      slug: "draft-piece",
      price: 9000,
      images: [],
      collections: [collectionIds.newArrivals, collectionIds.festiveEdit],
      status: "DRAFT" as const,
      displayOrder: 0,
      createdAt: new Date("2026-01-05T00:00:00.000Z"),
      updatedAt: new Date("2026-01-05T00:00:00.000Z"),
    },
    {
      name: "Jashn",
      slug: "jashn",
      price: 32000,
      images: [],
      collections: [collectionIds.festiveEdit],
      status: "PUBLISHED" as const,
      displayOrder: 1,
      createdAt: new Date("2026-01-06T00:00:00.000Z"),
      updatedAt: new Date("2026-01-06T00:00:00.000Z"),
    },
    {
      name: "Noor",
      slug: "noor",
      price: 27500,
      images: [],
      collections: [collectionIds.signature],
      status: "PUBLISHED" as const,
      displayOrder: 1,
      createdAt: new Date("2026-01-07T00:00:00.000Z"),
      updatedAt: new Date("2026-01-07T00:00:00.000Z"),
    },
  ];

  await Product.insertMany(products, { timestamps: false });

  await Homepage.create({
    hero: heroPayload(),
    sections: [
      {
        title: "Festive Edit",
        collection: collectionIds.festiveEdit,
        limit: 2,
        displayOrder: 2,
        isActive: true,
        showShopAll: true,
      },
      {
        title: "New Arrivals",
        collection: collectionIds.newArrivals,
        limit: 2,
        displayOrder: 1,
        isActive: true,
        showShopAll: false,
      },
      {
        title: "Signature",
        collection: collectionIds.signature,
        limit: 6,
        displayOrder: 3,
        isActive: false,
        showShopAll: true,
      },
    ],
  });
}

async function resetData(): Promise<void> {
  await Promise.all([
    Homepage.deleteMany({}),
    Product.deleteMany({}),
    Collection.deleteMany({}),
  ]);
  await insertFixtures();
}

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    binary: { version: process.env.MONGOMS_VERSION ?? "7.0.14" },
  });
  await mongoose.connect(mongod.getUri(), {
    dbName: "riwaaz-homepage-test",
  });
  await Homepage.init();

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

describe("GET /api/v1/homepage", () => {
  it("returns exactly the public hero and section shape", async () => {
    const res = await request(app).get(API).expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Homepage retrieved");
    expect(Object.keys(res.body.data).sort()).toEqual(["hero", "sections"]);
    expect(Object.keys(res.body.data.hero).sort()).toEqual(HERO_KEYS);
    expect(res.body.data.hero).toEqual(heroPayload());

    expect(res.body.data.sections).toHaveLength(2);
    for (const section of res.body.data.sections) {
      expect(Object.keys(section).sort()).toEqual(SECTION_KEYS);
    }
  });

  it("returns only active sections ordered by displayOrder", async () => {
    const res = await request(app).get(API).expect(200);

    expect(
      res.body.data.sections.map(
        (section: { title: string }) => section.title,
      ),
    ).toEqual(["New Arrivals", "Festive Edit"]);
    expect(
      res.body.data.sections.some(
        (section: { title: string }) => section.title === "Signature",
      ),
    ).toBe(false);
  });

  it("limits products per section and returns only published cards", async () => {
    const res = await request(app).get(API).expect(200);

    const [newArrivals, festiveEdit] = res.body.data.sections;

    expect(newArrivals.slug).toBe("new-arrivals");
    expect(newArrivals.limit).toBe(2);
    expect(newArrivals.products).toHaveLength(2);
    expect(
      newArrivals.products.map((product: { slug: string }) => product.slug),
    ).toEqual(["aariz", "faras"]);
    expect(
      newArrivals.products.some(
        (product: { slug: string }) => product.slug === "draft-piece",
      ),
    ).toBe(false);
    expect(Object.keys(newArrivals.products[0]).sort()).toEqual(CARD_KEYS);

    expect(festiveEdit.slug).toBe("festive-edit");
    expect(festiveEdit.limit).toBe(2);
    expect(festiveEdit.products).toHaveLength(2);
    expect(
      festiveEdit.products.map((product: { slug: string }) => product.slug),
    ).toEqual(["jashn", "aariz"]);
  });

  it("places a product with multiple collection refs in every matching section", async () => {
    const res = await request(app).get(API).expect(200);

    const slugsBySection = res.body.data.sections.map(
      (section: { products: { slug: string }[] }) =>
        section.products.map((product) => product.slug),
    );

    expect(slugsBySection[0]).toContain("aariz");
    expect(slugsBySection[1]).toContain("aariz");
  });

  it("keeps the product card collections as refs", async () => {
    const res = await request(app).get(API).expect(200);
    const aariz = res.body.data.sections[0].products.find(
      (product: { slug: string }) => product.slug === "aariz",
    );

    expect(aariz.collections).toHaveLength(2);
    expect(Object.keys(aariz.collections[0]).sort()).toEqual([
      "_id",
      "name",
      "slug",
    ]);
  });

  it("returns 404 when no homepage document exists and never writes", async () => {
    await Homepage.deleteMany({});

    const res = await request(app).get(API).expect(404);

    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Homepage is not configured yet");
    expect(await Homepage.countDocuments({})).toBe(0);
  });
});

describe("PATCH /api/v1/homepage", () => {
  it("requires an admin token", async () => {
    const res = await request(app)
      .patch(API)
      .field("data", JSON.stringify(homepagePayload()));

    expect(res.status).toBe(401);
  });

  it("updates the singleton and public GET reflects it immediately", async () => {
    const payload = homepagePayload({
      hero: heroPayload({ title: "NEW SEASON", ctaHref: "/products" }),
      sections: [
        {
          title: "Signature",
          collection: collectionIds.signature.toString(),
          limit: 3,
          displayOrder: 1,
          isActive: true,
          showShopAll: true,
        },
      ],
    });

    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(payload))
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe("Homepage updated");
    expect(res.body.data.hero.title).toBe("NEW SEASON");
    expect(res.body.data.sections[0].collection).toBe(
      collectionIds.signature.toString(),
    );

    const publicRes = await request(app).get(API).expect(200);
    expect(publicRes.body.data.hero.title).toBe("NEW SEASON");
    expect(publicRes.body.data.sections).toHaveLength(1);
    expect(publicRes.body.data.sections[0].title).toBe("Signature");
    expect(
      publicRes.body.data.sections[0].products.map(
        (product: { slug: string }) => product.slug,
      ),
    ).toEqual(["noor"]);

    expect(await Homepage.countDocuments({})).toBe(1);
  });

  it("creates the singleton when it is missing and never inserts a second", async () => {
    await Homepage.deleteMany({});

    await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(homepagePayload()))
      .expect(200);

    await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(homepagePayload()))
      .expect(200);

    expect(await Homepage.countDocuments({})).toBe(1);
  });

  it("replaces the hero image and deletes the old one after saving", async () => {
    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(homepagePayload()))
      .attach("file", Buffer.from("fake-image"), {
        filename: "hero.png",
        contentType: "image/png",
      })
      .expect(200);

    expect(cloudinary.upload).toHaveBeenCalledTimes(1);
    expect(cloudinary.upload.mock.calls[0]?.[1]).toMatchObject({
      folder: "riwaaz-test/homepage",
    });
    expect(res.body.data.hero.image).toContain("riwaaz-test/homepage/hero-");
    expect(cloudinary.remove).toHaveBeenCalledWith([OLD_HERO_IMAGE]);
    expect(res.body.data.hero.image).not.toBe(OLD_HERO_IMAGE);
  });

  it("keeps the old hero image when no new file is supplied", async () => {
    await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(homepagePayload()))
      .expect(200);

    expect(cloudinary.upload).not.toHaveBeenCalled();
    expect(cloudinary.remove).not.toHaveBeenCalled();
    expect(await Homepage.countDocuments({})).toBe(1);
  });

  it("rolls back an uploaded hero image when the save fails", async () => {
    const failure = new Error("database unavailable");
    const spy = vi
      .spyOn(Homepage, "findOneAndUpdate")
      .mockRejectedValueOnce(failure);

    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(homepagePayload()))
      .attach("file", Buffer.from("fake-image"), {
        filename: "hero.png",
        contentType: "image/png",
      });

    expect(res.status).toBe(500);
    expect(cloudinary.upload).toHaveBeenCalledTimes(1);
    expect(cloudinary.remove).toHaveBeenCalledWith([
      "https://res.cloudinary.com/demo/image/upload/riwaaz-test/homepage/hero-1.jpg",
    ]);

    const homepage = await Homepage.findOne().lean();
    expect(homepage?.hero.image).toBe(OLD_HERO_IMAGE);
    spy.mockRestore();
  });

  it("rejects an unknown collection reference", async () => {
    const payload = homepagePayload({
      sections: [
        {
          title: "Missing",
          collection: new Types.ObjectId().toString(),
          limit: 6,
          displayOrder: 1,
          isActive: true,
          showShopAll: true,
        },
      ],
    });

    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(payload));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe(
      "One or more collections do not exist",
    );
    expect(await Homepage.countDocuments({})).toBe(1);
  });

  it.each([
    { label: "relative ctaHref", ctaHref: "products" },
    {
      label: "absolute ctaHref",
      ctaHref: "https://example.com/products",
    },
  ])("rejects an invalid $label", async ({ ctaHref }) => {
    const payload = homepagePayload({
      hero: heroPayload({ ctaHref }),
    });
    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", JSON.stringify(payload));

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation error");
    expect(
      res.body.errorSource.some(
        (source: { path: string }) => source.path === "hero.ctaHref",
      ),
    ).toBe(true);
  });

  it("rejects a section limit below 1 and above 24", async () => {
    for (const limit of [0, 25]) {
      const payload = homepagePayload({
        sections: [
          {
            title: "Bad limit",
            collection: collectionIds.newArrivals.toString(),
            limit,
            displayOrder: 1,
            isActive: true,
            showShopAll: true,
          },
        ],
      });

      const res = await request(app)
        .patch(API)
        .set(auth())
        .field("data", JSON.stringify(payload));

      expect(res.status).toBe(400);
      expect(res.body.errorSource[0].path).toBe("sections.0.limit");
    }
  });

  it("rejects malformed data JSON", async () => {
    const res = await request(app)
      .patch(API)
      .set(auth())
      .field("data", "{not-json");

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Invalid data payload");
  });
});
