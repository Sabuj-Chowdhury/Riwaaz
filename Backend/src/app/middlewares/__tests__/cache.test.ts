import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

// Hoisted because `env` is parsed while the app modules are imported.
vi.hoisted(() => {
  const env = {
    NODE_ENV: "test",
    PORT: "5096",
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-cache-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    JWT_REFRESH_EXPIRES: "7d",
    BCRYPT_SALT_ROUND: "10",
    SUPER_ADMIN_NAME: "Cache Test Admin",
    SUPER_ADMIN_USERNAME: "cacheadmin",
    SUPER_ADMIN_PASSWORD: "CachePass123!",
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
});

import app from "../../../app";
import { env } from "../../config/env";
import { Collection } from "../../modules/collection/collection.model";
import { Homepage } from "../../modules/homepage/homepage.model";
import { Product } from "../../modules/product/product.model";
import { Review } from "../../modules/review/review.model";
import { Settings } from "../../modules/settings/settings.model";

const PUBLIC_CACHE = "public, max-age=30, stale-while-revalidate=120";
const NO_STORE = "no-store";

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({
    binary: {
      version: "7.0.14",
      downloadDir: path.join(os.homedir(), ".cache", "mongodb-binaries"),
    },
  });
  await mongoose.connect(mongo.getUri(), { dbName: "riwaaz-cache-test" });
  await Promise.all([
    Collection.init(),
    Product.init(),
    Review.init(),
    Homepage.init(),
    Settings.init(),
  ]);
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
  }
}, 60_000);

beforeEach(async () => {
  await Promise.all([
    Collection.deleteMany({}),
    Product.deleteMany({}),
    Review.deleteMany({}),
    Homepage.deleteMany({}),
    Settings.deleteMany({}),
  ]);
});

async function seedFixtures(): Promise<void> {
  const collection = await Collection.create({
    name: "Signature",
    slug: "signature",
    displayOrder: 1,
    isActive: true,
  });

  const product = await Product.create({
    name: "Aariz",
    slug: "aariz",
    price: 28500,
    collections: [collection._id],
    status: "PUBLISHED",
    stockStatus: "IN_STOCK",
  });

  await Review.create({
    product: product._id,
    name: "Nadia",
    rating: 5,
    comment: "Beautiful fabric and finish.",
    isVisible: true,
  });

  await Settings.create({
    email: "hello@riwaaz.example",
    whatsapp: "https://wa.me/8801000000000",
    messenger: "https://m.me/riwaaz",
    instagram: "https://instagram.com/riwaaz",
    facebook: "https://facebook.com/riwaaz",
    address: "Dhaka",
    footerBlurb: "Menswear, quietly made.",
    seoTitle: "Riwaaz",
    seoDescription: "Comfort in scents.",
    copyright: "Riwaaz",
  });

  await Homepage.create({
    key: "homepage",
    hero: {
      image: "https://res.cloudinary.com/demo/image/upload/hero.jpg",
      eyebrow: "New season",
      title: "Quiet luxury",
      subtitle: "Menswear for every day",
      ctaLabel: "Shop now",
      ctaHref: "/products",
    },
    sections: [
      {
        title: "Signature",
        collection: collection._id,
        limit: 6,
        displayOrder: 1,
        isActive: true,
        showShopAll: true,
      },
    ],
  });
}

describe("public cache headers", () => {
  it("marks the public catalogue reads as cacheable", async () => {
    await seedFixtures();

    const paths = [
      "/api/v1/products",
      "/api/v1/products/aariz",
      "/api/v1/products/aariz/reviews",
      "/api/v1/collections",
      "/api/v1/collections/signature",
      "/api/v1/homepage",
      "/api/v1/settings",
    ];

    for (const url of paths) {
      const response = await request(app).get(url);
      expect(response.status, url).toBe(200);
      expect(response.headers["cache-control"], url).toBe(PUBLIC_CACHE);
    }
  });

  it("does not cache admin or auth reads", async () => {
    const paths = [
      "/api/v1/products/admin",
      "/api/v1/products/admin/aariz",
      "/api/v1/collections/admin",
      "/api/v1/homepage/admin",
      "/api/v1/auth/me",
      "/api/v1/dashboard/stats",
    ];

    for (const url of paths) {
      const response = await request(app).get(url);
      expect([401, 403], url).toContain(response.status);
      expect(response.headers["cache-control"], url).toBe(NO_STORE);
    }
  });

  it("does not cache errors or writes", async () => {
    await seedFixtures();

    const missing = await request(app).get("/api/v1/products/not-a-product");
    expect(missing.status).toBe(404);
    expect(missing.headers["cache-control"]).toBe(NO_STORE);

    const write = await request(app).post("/api/v1/reviews").send({
      productId: "000000000000000000000000",
      name: "A",
      rating: 9,
      comment: "short",
    });
    expect(write.status).toBe(400);
    expect(write.headers["cache-control"]).toBe(NO_STORE);
  });

  it("can be disabled with PUBLIC_CACHE_ENABLED=false", async () => {
    await seedFixtures();
    const previous = env.PUBLIC_CACHE_ENABLED;
    env.PUBLIC_CACHE_ENABLED = false;

    try {
      const response = await request(app).get("/api/v1/products");
      expect(response.status).toBe(200);
      expect(response.headers["cache-control"]).toBe(NO_STORE);
    } finally {
      env.PUBLIC_CACHE_ENABLED = previous;
    }
  });
});
