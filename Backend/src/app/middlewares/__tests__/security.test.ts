import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";

// Hoisted because `env` is parsed while the app modules are imported.
vi.hoisted(() => {
  const env = {
    NODE_ENV: "test",
    PORT: "5095",
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-security-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    JWT_REFRESH_EXPIRES: "7d",
    BCRYPT_SALT_ROUND: "10",
    SUPER_ADMIN_NAME: "Security Test Admin",
    SUPER_ADMIN_USERNAME: "securityadmin",
    SUPER_ADMIN_PASSWORD: "SecurityPass123!",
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
import { multerUpload } from "../../config/multer.config";
import { redactSecrets } from "../../config/redact";
import AppError from "../../errorHelpers/AppError";
import { globalErrorHandler } from "../globalErrorHandler";

const uploadApp = express();
uploadApp.post("/upload", (req, res, next) => {
  multerUpload.array("files", 8)(req, res, (error: unknown) => {
    if (error) {
      next(
        error instanceof AppError
          ? error
          : new AppError(400, error instanceof Error ? error.message : "Upload failed"),
      );
      return;
    }
    res.status(200).json({
      success: true,
      count: (req.files as Express.Multer.File[]).length,
    });
  });
});
uploadApp.use(globalErrorHandler);

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

describe("CORS", () => {
  it("allows the configured frontend origin", async () => {
    const response = await request(app)
      .get("/")
      .set("Origin", "http://localhost:3000");

    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:3000",
    );
  });

  it("rejects an unknown origin with the contract error envelope", async () => {
    const previous = env.NODE_ENV;
    env.NODE_ENV = "production";

    try {
      const response = await request(app)
        .get("/")
        .set("Origin", "http://evil.example");

      expect(response.status).toBe(403);
      expect(response.body).toMatchObject({
        success: false,
        errorSource: [],
        err: null,
        stack: null,
      });
      expect(response.headers["access-control-allow-origin"]).toBeUndefined();
      expect(JSON.stringify(response.body)).not.toContain("node_modules");
    } finally {
      env.NODE_ENV = previous;
    }
  });

  it("answers a preflight with the allowed methods and headers", async () => {
    const response = await request(app)
      .options("/api/v1/products")
      .set("Origin", "http://localhost:3000")
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "Authorization,Content-Type");

    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(
      "http://localhost:3000",
    );
    expect(response.headers["access-control-allow-methods"]).toContain("POST");
    expect(response.headers["access-control-allow-headers"]).toContain(
      "Authorization",
    );
  });
});

describe("request body limits", () => {
  it("returns 413 for a JSON body over 1mb", async () => {
    const response = await request(app)
      .post("/api/v1/reviews")
      .send({ comment: "x".repeat(1024 * 1024 + 1) });

    expect(response.status).toBe(413);
    expect(response.body).toMatchObject({
      success: false,
      message: "Request payload is too large",
    });
  });

  it("returns 400 for malformed JSON instead of a 500", async () => {
    const response = await request(app)
      .post("/api/v1/reviews")
      .set("Content-Type", "application/json")
      .send('{"comment":');

    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({
      success: false,
      message: "Invalid request body",
    });
  });

  it("does not leak parser internals in production", async () => {
    const previous = env.NODE_ENV;
    env.NODE_ENV = "production";

    try {
      const response = await request(app)
        .post("/api/v1/reviews")
        .send({ comment: "x".repeat(1024 * 1024 + 1) });

      expect(response.status).toBe(413);
      expect(response.body).toMatchObject({
        success: false,
        message: "Request payload is too large",
        err: null,
        stack: null,
      });
    } finally {
      env.NODE_ENV = previous;
    }
  });
});

describe("upload limits", () => {
  it("accepts image files up to the 8-file limit", async () => {
    let pending = request(uploadApp).post("/upload");
    for (let index = 0; index < 8; index += 1) {
      pending = pending.attach("files", PNG_BYTES, {
        filename: `image-${index}.png`,
        contentType: "image/png",
      });
    }

    const response = await pending;
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, count: 8 });
  });

  it("rejects a file larger than 5mb", async () => {
    const response = await request(uploadApp)
      .post("/upload")
      .attach("files", Buffer.alloc(5 * 1024 * 1024 + 1), {
        filename: "huge.jpg",
        contentType: "image/jpeg",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toContain("File too large");
  });

  it("rejects a non-image mime type", async () => {
    const response = await request(uploadApp)
      .post("/upload")
      .attach("files", Buffer.from("not an image"), {
        filename: "note.txt",
        contentType: "text/plain",
      });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe("Only image files are allowed");
  });

  it("rejects more than eight files", async () => {
    let pending = request(uploadApp).post("/upload");
    for (let index = 0; index < 9; index += 1) {
      pending = pending.attach("files", PNG_BYTES, {
        filename: `image-${index}.png`,
        contentType: "image/png",
      });
    }

    const response = await pending;
    expect(response.status).toBe(400);
    expect(response.body.message).toContain("Too many files");
  });
});

describe("compression", () => {
  it("gzips a large response and varies on Accept-Encoding", async () => {
    const response = await request(app)
      .get("/api-docs/swagger-ui-bundle.js")
      .set("Accept-Encoding", "gzip");

    expect(response.status).toBe(200);
    expect(response.headers["content-encoding"]).toBe("gzip");
    expect(response.headers.vary).toContain("Accept-Encoding");
  });
});

describe("log redaction", () => {
  it("strips credentials from a MongoDB URI in an error", () => {
    const error = new Error(
      "connect failed for mongodb://admin:super-secret@db.example/riwaaz",
    );
    const redacted = redactSecrets(error) as Error;

    expect(redacted.message).not.toContain("super-secret");
    expect(redacted.message).toContain("mongodb://[redacted]@db.example/riwaaz");
    expect(redacted.stack ?? "").not.toContain("super-secret");
  });
});
