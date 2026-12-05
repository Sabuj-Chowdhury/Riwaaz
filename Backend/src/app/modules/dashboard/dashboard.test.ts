import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import os from "node:os";
import path from "node:path";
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

const testEnv = vi.hoisted(() => {
  const env = {
    NODE_ENV: "test",
    PORT: "5098",
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-dashboard-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    JWT_REFRESH_EXPIRES: "7d",
    BCRYPT_SALT_ROUND: "10",
    SUPER_ADMIN_NAME: "Dashboard Test Admin",
    SUPER_ADMIN_USERNAME: "dashboardadmin",
    SUPER_ADMIN_PASSWORD: "DashboardPass123!",
    FRONTEND_URL: "http://localhost:3000",
    CORS_ORIGINS: "http://localhost:3000",
    CLOUDINARY_CLOUD_NAME: "test-cloud",
    CLOUDINARY_API_KEY: "test-key",
    CLOUDINARY_API_SECRET: "test-secret",
    CLOUDINARY_FOLDER: "riwaaz-test",
  } as const;

  for (const [key, value] of Object.entries(env)) {
    process.env[key] = value;
  }

  return env;
});

import app from "../../../app";
import { generateToken } from "../../utils/jwt";
import { Collection } from "../collection/collection.model";
import { Product } from "../product/product.model";
import type { IProduct } from "../product/product.interface";
import { Review } from "../review/review.model";
import { Role } from "../user/user.interface";
import { User } from "../user/user.model";

let mongo: MongoMemoryServer;

interface ProductSeed extends Pick<
  IProduct,
  "name" | "price" | "status" | "stockStatus"
> {
  createdAt: Date;
}

const createAdminToken = async () => {
  const user = await User.create({
    name: "Dashboard Admin",
    username: `dashboard-admin-${new Types.ObjectId().toString()}`,
    password: "not-a-real-hash",
    role: Role.SUPER_ADMIN,
    isActive: true,
    isDeleted: false,
    tokenVersion: 0,
  });

  return generateToken(
    {
      userID: user._id.toString(),
      username: user.username,
      role: user.role,
      tokenVersion: user.tokenVersion,
    },
    testEnv.JWT_ACCESS_SECRET,
    "15m",
  );
};

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({
    binary: {
      version: "7.0.14",
      downloadDir: path.join(os.homedir(), ".cache", "mongodb-binaries"),
    },
  });
  await mongoose.connect(mongo.getUri(), { dbName: "riwaaz-dashboard-test" });
  await Promise.all([Review.init(), Product.init(), Collection.init()]);
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
  }
}, 60_000);

beforeEach(async () => {
  await Promise.all([
    Review.deleteMany({}),
    Product.deleteMany({}),
    Collection.deleteMany({}),
    User.deleteMany({}),
  ]);
});

const getStats = (token: string) =>
  request(app).get("/api/v1/dashboard/stats").set(bearer(token));

describe("GET /api/v1/dashboard/stats", () => {
  it("requires an admin token", async () => {
    const response = await request(app).get("/api/v1/dashboard/stats");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Authentication required");
  });

  it("returns counts and the five newest products", async () => {
    const token = await createAdminToken();

    const seeds: ProductSeed[] = [
      {
        name: "Aariz",
        price: 1200,
        status: "DRAFT",
        stockStatus: "IN_STOCK",
        createdAt: new Date("2026-03-01T00:00:00.000Z"),
      },
      {
        name: "Faras",
        price: 2200,
        status: "PUBLISHED",
        stockStatus: "IN_STOCK",
        createdAt: new Date("2026-03-02T00:00:00.000Z"),
      },
      {
        name: "Jashn",
        price: 3200,
        status: "PUBLISHED",
        stockStatus: "IN_STOCK",
        createdAt: new Date("2026-03-03T00:00:00.000Z"),
      },
      {
        name: "Shah",
        price: 4200,
        status: "PUBLISHED",
        stockStatus: "OUT_OF_STOCK",
        createdAt: new Date("2026-03-04T00:00:00.000Z"),
      },
      {
        name: "Noor",
        price: 5200,
        status: "PUBLISHED",
        stockStatus: "IN_STOCK",
        createdAt: new Date("2026-03-05T00:00:00.000Z"),
      },
      {
        name: "Zaid",
        price: 6200,
        status: "PUBLISHED",
        stockStatus: "OUT_OF_STOCK",
        createdAt: new Date("2026-03-06T00:00:00.000Z"),
      },
    ];

    const products = await Product.insertMany(seeds);
    const noor = products.find((product) => product.name === "Noor");

    await Collection.insertMany([
      { name: "Festive", isActive: true },
      { name: "Everyday", isActive: false },
    ]);

    await Review.insertMany([
      {
        product: noor!._id,
        name: "Tanvir",
        rating: 5,
        comment: "Fabric and finishing praised",
        isVisible: true,
      },
      {
        product: noor!._id,
        name: "Imran",
        rating: 4,
        comment: "Fit and delivery praised",
        isVisible: false,
      },
      {
        product: noor!._id,
        name: "Rafi",
        rating: 4,
        comment: "Festive look, slightly long",
        isVisible: true,
      },
    ]);

    const response = await getStats(token);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Dashboard stats retrieved");
    expect(response.body.data).toMatchObject({
      products: 6,
      inStock: 4,
      outOfStock: 2,
      collections: 2,
      reviews: 3,
    });

    const recent = response.body.data.recentProducts;
    expect(recent).toHaveLength(5);
    expect(recent.map((product: { name: string }) => product.name)).toEqual([
      "Zaid",
      "Noor",
      "Shah",
      "Jashn",
      "Faras",
    ]);
    expect(Object.keys(recent[0]).sort()).toEqual([
      "_id",
      "collections",
      "createdAt",
      "images",
      "isFeatured",
      "name",
      "price",
      "slug",
      "status",
      "stockStatus",
    ]);
    expect(recent[0]).toMatchObject({
      price: 6200,
      stockStatus: "OUT_OF_STOCK",
      status: "PUBLISHED",
      images: [],
      collections: [],
      isFeatured: false,
    });
  });

  it("returns zeros on an empty catalogue", async () => {
    const token = await createAdminToken();

    const response = await getStats(token);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      products: 0,
      inStock: 0,
      outOfStock: 0,
      collections: 0,
      reviews: 0,
      recentProducts: [],
    });
  });
});
