import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import os from "node:os";
import path from "node:path";
import express, { type Request, type Response } from "express";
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
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-core-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    JWT_REFRESH_EXPIRES: "7d",
    BCRYPT_SALT_ROUND: "10",
    SUPER_ADMIN_NAME: "Core Test Admin",
    SUPER_ADMIN_USERNAME: "coreadmin",
    SUPER_ADMIN_PASSWORD: "CorePass123!",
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
import { env } from "../../config/env";
import AppError from "../../errorHelpers/AppError";
import { Role } from "../../modules/user/user.interface";
import { User } from "../../modules/user/user.model";
import { generateToken } from "../../utils/jwt";
import { checkAuth } from "../checkAuth";
import { globalErrorHandler } from "../globalErrorHandler";
import { authLimiter } from "../rateLimiter";

const INVALID_SESSION = "Invalid or expired session";

let mongo: MongoMemoryServer;

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

const tokenFor = (
  user: { _id?: mongoose.Types.ObjectId | string; username: string; role: Role },
  tokenVersion = 0,
) =>
  generateToken(
    {
      userID: user._id?.toString() ?? "",
      username: user.username,
      role: user.role,
      tokenVersion,
    },
    testEnv.JWT_ACCESS_SECRET,
    "15m",
  );

const createUser = async (role: Role, username: string) =>
  User.create({
    name: `${role} User`,
    username,
    // Password hashing is irrelevant to core middleware behaviour.
    password: "not-a-real-hash",
    role,
    isActive: true,
    isDeleted: false,
    tokenVersion: 0,
  });

const buildGuardedApp = () => {
  const guarded = express();
  guarded.get("/super-only", checkAuth(Role.SUPER_ADMIN), (_req, res) => {
    res.status(200).json({ success: true });
  });
  guarded.use(globalErrorHandler);
  return guarded;
};

const buildLimitedApp = () => {
  const limited = express();
  limited.get("/limited", authLimiter, (_req, res) => {
    res.status(200).json({ success: true });
  });
  return limited;
};

const buildResponse = () => {
  const response = {
    statusCode: 0,
    body: undefined as Record<string, unknown> | undefined,
    status(code: number) {
      response.statusCode = code;
      return response;
    },
    json(payload: unknown) {
      response.body = payload as Record<string, unknown>;
      return response;
    },
  };

  return response;
};

beforeAll(async () => {
  // Pin a binary that runs on this macOS version and share the cache with the
  // auth suite. Never touches the real `DB_URL` from `.env`.
  mongo = await MongoMemoryServer.create({
    binary: {
      version: "7.0.14",
      downloadDir: path.join(os.homedir(), ".cache", "mongodb-binaries"),
    },
  });
  await mongoose.connect(mongo.getUri(), { dbName: "riwaaz-core-test" });
  await User.init();
}, 120_000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongo) {
    await mongo.stop();
  }
}, 60_000);

beforeEach(async () => {
  await User.deleteMany({});
});

describe("GET /health", () => {
  it("returns the contract shape while MongoDB is connected", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: "Riwaaz API is healthy",
      data: { status: "ok", database: "connected" },
    });
    expect(typeof response.body.data.uptime).toBe("number");
  });
});

describe("notFound", () => {
  it("returns the contract 404 envelope", async () => {
    const response = await request(app).get("/api/v1/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      success: false,
      message: "Route not found",
      errorSource: [],
      err: null,
      stack: null,
    });
  });
});

describe("checkAuth", () => {
  it("rejects a missing token with 401", async () => {
    const response = await request(app).post("/api/v1/products").send({});

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Authentication required");
  });

  it("rejects a non-Bearer authorization header with 401", async () => {
    const response = await request(app)
      .post("/api/v1/products")
      .set({ Authorization: "Basic abc" });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it("converts a malformed token into a 401, not a 500", async () => {
    const response = await request(app)
      .post("/api/v1/products")
      .set(bearer("this-is-not-a-jwt"));

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(INVALID_SESSION);
  });

  it("converts an expired token into a 401, not a 500", async () => {
    const user = await createUser(Role.SUPER_ADMIN, "expired-admin");
    const expired = generateToken(
      {
        userID: user._id.toString(),
        username: user.username,
        role: user.role,
        tokenVersion: user.tokenVersion,
      },
      testEnv.JWT_ACCESS_SECRET,
      "-1s",
    );

    const response = await request(app)
      .post("/api/v1/products")
      .set(bearer(expired));

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(INVALID_SESSION);
  });

  it("rejects a signed token whose userID is not an ObjectId with 401", async () => {
    const token = generateToken(
      {
        userID: "not-an-object-id",
        username: "ghost",
        role: Role.SUPER_ADMIN,
        tokenVersion: 0,
      },
      testEnv.JWT_ACCESS_SECRET,
      "15m",
    );

    const response = await request(app)
      .post("/api/v1/products")
      .set(bearer(token));

    expect(response.status).toBe(401);
    expect(response.body.message).toBe(INVALID_SESSION);
  });

  it("rejects a token whose tokenVersion no longer matches with 401", async () => {
    const user = await createUser(Role.SUPER_ADMIN, "revoked-admin");
    const stale = tokenFor(user, 99);

    const response = await request(app)
      .post("/api/v1/products")
      .set(bearer(stale));

    expect(response.status).toBe(401);
    expect(response.body.message).toBe("Session has been revoked");
  });

  it("allows the required role through", async () => {
    const user = await createUser(Role.SUPER_ADMIN, "allowed-admin");

    const response = await request(buildGuardedApp())
      .get("/super-only")
      .set(bearer(tokenFor(user)));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true });
  });

  it("rejects the wrong role with 403", async () => {
    const user = await createUser(Role.ADMIN, "plain-admin");

    const response = await request(buildGuardedApp())
      .get("/super-only")
      .set(bearer(tokenFor(user)));

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe(
      "You are not permitted to access this route",
    );
  });
});

describe("globalErrorHandler", () => {
  it("returns null err and stack in production", () => {
    const previous = env.NODE_ENV;
    env.NODE_ENV = "production";

    try {
      const response = buildResponse();
      globalErrorHandler(
        new AppError(401, INVALID_SESSION),
        {} as Request,
        response as unknown as Response,
        vi.fn(),
      );

      expect(response.statusCode).toBe(401);
      expect(response.body).toEqual({
        success: false,
        message: INVALID_SESSION,
        errorSource: [],
        err: null,
        stack: null,
      });
    } finally {
      env.NODE_ENV = previous;
    }
  });

  it("keeps err and stack for development diagnostics", () => {
    const previous = env.NODE_ENV;
    env.NODE_ENV = "development";

    try {
      const response = buildResponse();
      globalErrorHandler(
        new AppError(400, "Validation error"),
        {} as Request,
        response as unknown as Response,
        vi.fn(),
      );

      expect(response.statusCode).toBe(400);
      expect(response.body).toMatchObject({
        success: false,
        message: "Validation error",
        errorSource: [],
      });
      expect(response.body).toHaveProperty("err");
      expect(typeof response.body.stack).toBe("string");
    } finally {
      env.NODE_ENV = previous;
    }
  });
});

describe("shared rate limiter", () => {
  it("returns the contract 429 envelope", async () => {
    const limited = buildLimitedApp();

    for (let attempt = 0; attempt < 20; attempt += 1) {
      const allowed = await request(limited).get("/limited");
      expect(allowed.status).toBe(200);
    }

    const blocked = await request(limited).get("/limited");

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
