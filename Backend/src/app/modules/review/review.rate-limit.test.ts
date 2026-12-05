import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

// Hoisted because `env` is parsed while the app modules are imported.
vi.hoisted(() => {
  const env = {
    NODE_ENV: "test",
    PORT: "5098",
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-review-rate-limit-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    JWT_REFRESH_EXPIRES: "7d",
    BCRYPT_SALT_ROUND: "10",
    SUPER_ADMIN_NAME: "Rate Limit Test Admin",
    SUPER_ADMIN_USERNAME: "ratelimitadmin",
    SUPER_ADMIN_PASSWORD: "RateLimitPass123!",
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

import { globalErrorHandler } from "../../middlewares/globalErrorHandler";
import { reviewRouter } from "./review.route";

/**
 * Public writes are rate limited by the shared `publicWriteLimiter` (12 per
 * minute per IP). Invalid bodies still consume the quota, so this suite never
 * needs a database connection: the 12 allowed requests fail validation and the
 * 13th is blocked by the limiter.
 */
const buildLimitedApp = () => {
  const limited = express();
  limited.use(express.json());
  limited.use("/api/v1/reviews", reviewRouter);
  limited.use(globalErrorHandler);
  return limited;
};

describe("POST /api/v1/reviews rate limiting", () => {
  it("returns the contract 429 envelope after the public write limit", async () => {
    const limited = buildLimitedApp();

    for (let attempt = 0; attempt < 12; attempt += 1) {
      const allowed = await request(limited).post("/api/v1/reviews").send({});
      expect(allowed.status).toBe(400);
    }

    const blocked = await request(limited).post("/api/v1/reviews").send({});

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      success: false,
      message: "Too many requests. Please try again shortly.",
      errorSource: [],
      err: null,
      stack: null,
    });
  });
});
