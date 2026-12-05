import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose, { Types } from "mongoose";
import os from "node:os";
import path from "node:path";
import express from "express";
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
    DB_URL: "mongodb://127.0.0.1:27017/riwaaz-review-unused-test-db",
    JWT_ACCESS_SECRET: "test-access-secret-at-least-32-characters",
    JWT_ACCESS_EXPIRES: "15m",
    JWT_REFRESH_SECRET: "test-refresh-secret-at-least-32-characters",
    JWT_REFRESH_EXPIRES: "7d",
    BCRYPT_SALT_ROUND: "10",
    SUPER_ADMIN_NAME: "Review Test Admin",
    SUPER_ADMIN_USERNAME: "reviewadmin",
    SUPER_ADMIN_PASSWORD: "ReviewPass123!",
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
import { globalErrorHandler } from "../../middlewares/globalErrorHandler";
import { Role } from "../user/user.interface";
import { User } from "../user/user.model";
import { Collection } from "../collection/collection.model";
import { Product } from "../product/product.model";
import { generateToken } from "../../utils/jwt";
import type { IProduct } from "../product/product.interface";
import { productReviewRouter } from "./review.route";
import { Review } from "./review.model";

let mongo: MongoMemoryServer;

interface ProductOverrides {
  name?: string;
  price?: number;
  status?: IProduct["status"];
  stockStatus?: IProduct["stockStatus"];
  createdAt?: Date;
}

interface ReviewOverrides {
  name?: string;
  rating?: number;
  comment?: string;
  isVisible?: boolean;
  createdAt?: Date;
}

const createProduct = (overrides: ProductOverrides = {}) =>
  Product.create({
    name: "Aariz",
    price: 1200,
    ...overrides,
  });

const createReviewRecord = (
  productId: Types.ObjectId,
  overrides: ReviewOverrides = {},
) =>
  Review.create({
    product: productId,
    name: "Tanvir",
    rating: 5,
    comment: "Lovely fabric and finishing",
    isVisible: true,
    ...overrides,
  });

const createAdminToken = async (role: Role = Role.ADMIN) => {
  const user = await User.create({
    name: "Review Admin",
    username: `review-admin-${new Types.ObjectId().toString()}`,
    // Authentication only checks the stored hash's existence here.
    password: "not-a-real-hash",
    role,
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

const submitReview = (payload: Record<string, unknown>) =>
  request(app).post("/api/v1/reviews").send(payload);

// BE-01 mounts `productReviewRouter` at `/products`. Until that shared mount
// lands, the test app reproduces exactly that mount for this module's tests.
const productApp = express();
productApp.use("/api/v1/products", productReviewRouter);
productApp.use(globalErrorHandler);

const getProductReviews = (slug: string) =>
  request(productApp).get(`/api/v1/products/${slug}/reviews`);

beforeAll(async () => {
  // Pin the same binary/cache as the BE-02 suite. Never touches real DB_URL.
  mongo = await MongoMemoryServer.create({
    binary: {
      version: "7.0.14",
      downloadDir: path.join(os.homedir(), ".cache", "mongodb-binaries"),
    },
  });
  await mongoose.connect(mongo.getUri(), { dbName: "riwaaz-review-test" });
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

describe("POST /api/v1/reviews", () => {
  it("auto-publishes a review and makes it visible immediately", async () => {
    const product = await createProduct();

    const response = await submitReview({
      productId: product._id.toString(),
      name: "Tanvir",
      email: "Tanvir@Example.com",
      rating: 5,
      comment: "Beautiful fabric and finishing",
    });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Review submitted");
    expect(response.body.data).toMatchObject({
      product: product._id.toString(),
      name: "Tanvir",
      email: "tanvir@example.com",
      rating: 5,
      comment: "Beautiful fabric and finishing",
      isVisible: true,
    });
    expect(typeof response.body.data._id).toBe("string");
    expect(typeof response.body.data.createdAt).toBe("string");

    const list = await getProductReviews(product.slug);

    expect(list.status).toBe(200);
    expect(list.body.data).toMatchObject({
      ratingAverage: 5,
      reviewCount: 1,
    });
    expect(list.body.data.reviews).toEqual([
      {
        _id: response.body.data._id,
        name: "Tanvir",
        rating: 5,
        comment: "Beautiful fabric and finishing",
        createdAt: response.body.data.createdAt,
      },
    ]);
    expect(list.body.data.reviews[0]).not.toHaveProperty("email");
  });

  it("ignores a public isVisible override", async () => {
    const product = await createProduct();

    const response = await submitReview({
      productId: product._id.toString(),
      name: "Rafi",
      rating: 4,
      comment: "Festive look, slightly long",
      isVisible: false,
    });

    expect(response.status).toBe(201);
    expect(response.body.data.isVisible).toBe(true);

    const list = await getProductReviews(product.slug);
    expect(list.body.data.reviewCount).toBe(1);
  });

  it("rejects a review for a product that does not exist", async () => {
    const response = await submitReview({
      productId: new Types.ObjectId().toString(),
      name: "Imran",
      rating: 5,
      comment: "Fit and delivery were great",
    });

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Product not found");
  });

  it("rejects a review for a draft product", async () => {
    const product = await createProduct({ status: "DRAFT" });

    const response = await submitReview({
      productId: product._id.toString(),
      name: "Imran",
      rating: 5,
      comment: "Fit and delivery were great",
    });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Product not found");
  });

  it("validates the rating range", async () => {
    const product = await createProduct();

    const response = await submitReview({
      productId: product._id.toString(),
      name: "Adnan",
      rating: 6,
      comment: "Embroidery detail is excellent",
    });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Validation error");
    expect(response.body.errorSource).toEqual([
      {
        path: "rating",
        message: "Rating must be between 1 and 5",
      },
    ]);
  });

  it("validates the comment length and rejects HTML", async () => {
    const product = await createProduct();

    const shortComment = await submitReview({
      productId: product._id.toString(),
      name: "Sajid",
      rating: 4,
      comment: "Nice",
    });

    expect(shortComment.status).toBe(400);
    expect(shortComment.body.errorSource).toEqual([
      {
        path: "comment",
        message: "Comment must be at least 5 characters",
      },
    ]);

    const htmlComment = await submitReview({
      productId: product._id.toString(),
      name: "Sajid",
      rating: 4,
      comment: "Great <strong>fabric</strong>",
    });

    expect(htmlComment.status).toBe(400);
    expect(htmlComment.body.errorSource).toEqual([
      {
        path: "comment",
        message: "HTML is not allowed in comments",
      },
    ]);
  });

  it("validates the name length", async () => {
    const product = await createProduct();

    const response = await submitReview({
      productId: product._id.toString(),
      name: "M",
      rating: 5,
      comment: "Everyday wear and comfort",
    });

    expect(response.status).toBe(400);
    expect(response.body.errorSource).toEqual([
      {
        path: "name",
        message: "Name must be at least 2 characters",
      },
    ]);
  });

  it("validates an optional email when provided", async () => {
    const product = await createProduct();

    const response = await submitReview({
      productId: product._id.toString(),
      name: "Mahin",
      email: "not-an-email",
      rating: 5,
      comment: "Everyday wear and comfort",
    });

    expect(response.status).toBe(400);
    expect(response.body.errorSource).toEqual([
      {
        path: "email",
        message: "Invalid email address",
      },
    ]);
  });
});

describe("GET /api/v1/products/:slug/reviews", () => {
  it("returns the average and count for visible reviews, newest first", async () => {
    const product = await createProduct();

    await Review.insertMany([
      {
        product: product._id,
        name: "Tanvir",
        rating: 5,
        comment: "Fabric and finishing praised",
        isVisible: true,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        product: product._id,
        name: "Imran",
        rating: 4,
        comment: "Fit and delivery praised",
        isVisible: true,
        createdAt: new Date("2026-01-02T00:00:00.000Z"),
      },
    ]);

    const response = await getProductReviews(product.slug);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe("Reviews retrieved");
    expect(response.body.data.ratingAverage).toBe(4.5);
    expect(response.body.data.reviewCount).toBe(2);
    expect(
      response.body.data.reviews.map((review: { name: string }) => review.name),
    ).toEqual(["Imran", "Tanvir"]);
  });

  it("excludes hidden reviews from the public list and average", async () => {
    const product = await createProduct();

    await Review.insertMany([
      {
        product: product._id,
        name: "Zaheer",
        rating: 5,
        comment: "Visible review text",
        isVisible: true,
      },
      {
        product: product._id,
        name: "Hidden",
        rating: 1,
        comment: "Hidden review text",
        isVisible: false,
      },
    ]);

    const response = await getProductReviews(product.slug);

    expect(response.status).toBe(200);
    expect(response.body.data.reviewCount).toBe(1);
    expect(response.body.data.ratingAverage).toBe(5);
    expect(response.body.data.reviews).toHaveLength(1);
    expect(response.body.data.reviews[0].name).toBe("Zaheer");
    expect(response.body.data.reviews[0]).not.toHaveProperty("email");
  });

  it("returns zeros when a product has no visible reviews", async () => {
    const product = await createProduct();

    const response = await getProductReviews(product.slug);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      reviews: [],
      ratingAverage: 0,
      reviewCount: 0,
    });
  });

  it("404s for an unknown or unpublished product", async () => {
    const draft = await createProduct({ status: "DRAFT" });

    const unknown = await getProductReviews("does-not-exist");
    expect(unknown.status).toBe(404);
    expect(unknown.body.message).toBe("Product not found");

    const unpublished = await getProductReviews(draft.slug);
    expect(unpublished.status).toBe(404);
    expect(unpublished.body.message).toBe("Product not found");
  });
});

describe("GET /api/v1/reviews (admin)", () => {
  it("requires an admin token", async () => {
    const response = await request(app).get("/api/v1/reviews");

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe("Authentication required");
  });

  it("paginates and counts the filtered query", async () => {
    const token = await createAdminToken();
    const product = await createProduct();

    await Review.insertMany(
      Array.from({ length: 5 }, (_, index) => ({
        product: product._id,
        name: `Reviewer ${index + 1}`,
        rating: 5,
        comment: `Comment number ${index + 1}`,
        isVisible: index % 2 === 0,
        createdAt: new Date(`2026-02-0${index + 1}T00:00:00.000Z`),
      })),
    );

    const response = await request(app)
      .get("/api/v1/reviews?page=2&limit=2")
      .set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body.meta).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPage: 3,
    });
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].product).toEqual({
      _id: product._id.toString(),
      name: product.name,
      slug: product.slug,
      images: [],
    });
    expect(response.body.data[0]).not.toHaveProperty("__v");

    const filtered = await request(app)
      .get("/api/v1/reviews?isVisible=false")
      .set(bearer(token));

    expect(filtered.status).toBe(200);
    expect(filtered.body.meta.total).toBe(2);
    expect(
      filtered.body.data.every(
        (review: { isVisible: boolean }) => review.isVisible === false,
      ),
    ).toBe(true);
  });
});

describe("PATCH /api/v1/reviews/:id (admin)", () => {
  it("hides and shows a review", async () => {
    const token = await createAdminToken();
    const product = await createProduct();
    const review = await createReviewRecord(product._id);

    const hide = await request(app)
      .patch(`/api/v1/reviews/${review._id.toString()}`)
      .set(bearer(token))
      .send({ isVisible: false });

    expect(hide.status).toBe(200);
    expect(hide.body.message).toBe("Review updated");
    expect(hide.body.data.isVisible).toBe(false);
    expect(hide.body.data.product).toEqual({
      _id: product._id.toString(),
      name: product.name,
      slug: product.slug,
      images: [],
    });

    const hiddenList = await getProductReviews(product.slug);
    expect(hiddenList.body.data.reviewCount).toBe(0);

    const show = await request(app)
      .patch(`/api/v1/reviews/${review._id.toString()}`)
      .set(bearer(token))
      .send({ isVisible: true });

    expect(show.status).toBe(200);
    expect(show.body.data.isVisible).toBe(true);

    const visibleList = await getProductReviews(product.slug);
    expect(visibleList.body.data.reviewCount).toBe(1);
  });

  it("requires an admin token", async () => {
    const review = await createReviewRecord(new Types.ObjectId());

    const response = await request(app)
      .patch(`/api/v1/reviews/${review._id.toString()}`)
      .send({ isVisible: false });

    expect(response.status).toBe(401);
  });

  it("404s when the review is missing", async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .patch(`/api/v1/reviews/${new Types.ObjectId().toString()}`)
      .set(bearer(token))
      .send({ isVisible: false });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Review not found");
  });
});

describe("DELETE /api/v1/reviews/:id (admin)", () => {
  it("deletes a review and removes it from the public list", async () => {
    const token = await createAdminToken();
    const product = await createProduct();
    const review = await createReviewRecord(product._id);

    const response = await request(app)
      .delete(`/api/v1/reviews/${review._id.toString()}`)
      .set(bearer(token));

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: "Review deleted",
      data: { _id: review._id.toString() },
    });

    expect(await Review.countDocuments({})).toBe(0);

    const list = await getProductReviews(product.slug);
    expect(list.body.data.reviewCount).toBe(0);
  });

  it("404s when the review is missing", async () => {
    const token = await createAdminToken();

    const response = await request(app)
      .delete(`/api/v1/reviews/${new Types.ObjectId().toString()}`)
      .set(bearer(token));

    expect(response.status).toBe(404);
    expect(response.body.message).toBe("Review not found");
  });

  it("requires an admin token", async () => {
    const review = await createReviewRecord(new Types.ObjectId());

    const response = await request(app).delete(
      `/api/v1/reviews/${review._id.toString()}`,
    );

    expect(response.status).toBe(401);
  });
});
