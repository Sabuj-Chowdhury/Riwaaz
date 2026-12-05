import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import os from "node:os";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  const env = {
    NODE_ENV: "test",
    PORT: "5097",
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-routes-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    JWT_REFRESH_EXPIRES: "7d",
    BCRYPT_SALT_ROUND: "10",
    SUPER_ADMIN_NAME: "Routes Test Admin",
    SUPER_ADMIN_USERNAME: "routesadmin",
    SUPER_ADMIN_PASSWORD: "RoutesPass123!",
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
import { Product } from "../../modules/product/product.model";

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create({
    binary: {
      version: "7.0.14",
      downloadDir: path.join(os.homedir(), ".cache", "mongodb-binaries"),
    },
  });
  await mongoose.connect(mongo.getUri(), { dbName: "riwaaz-routes-test" });
  await Product.init();
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
  }
}, 60_000);

beforeEach(async () => {
  await Product.deleteMany({});
});

describe("route wiring", () => {
  it("keeps GET /api/v1/products working", async () => {
    const response = await request(app).get("/api/v1/products");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data)).toBe(true);
    expect(response.body.meta).toMatchObject({ page: 1, limit: 12 });
  });

  it("routes GET /api/v1/products/:slug/reviews to the review module", async () => {
    await Product.create({ name: "Route Review Kurta", price: 15000 });

    const response = await request(app).get(
      "/api/v1/products/route-review-kurta/reviews",
    );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data).toEqual({
      reviews: [],
      ratingAverage: 0,
      reviewCount: 0,
    });
  });

  it("returns the review module 404, not the generic route 404, for an unknown product", async () => {
    const response = await request(app).get(
      "/api/v1/products/does-not-exist/reviews",
    );

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Product not found");
    expect(response.body.message).not.toBe("Route not found");
  });
});
