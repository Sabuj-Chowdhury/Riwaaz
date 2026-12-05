import { Router } from "express";
import { checkAuth } from "../../middlewares/checkAuth";
import { publicWriteLimiter } from "../../middlewares/rateLimiter";
import { validateRequest } from "../../middlewares/validateRequest";
import * as reviewController from "./review.controller";
import {
  createReviewSchema,
  updateReviewSchema,
} from "./review.validation";

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN"] as const;

export const reviewRouter = Router();

reviewRouter.get(
  "/",
  checkAuth(...ADMIN_ROLES),
  reviewController.getReviews,
);

reviewRouter.post(
  "/",
  publicWriteLimiter,
  validateRequest(createReviewSchema),
  reviewController.createReview,
);

reviewRouter.patch(
  "/:id",
  checkAuth(...ADMIN_ROLES),
  validateRequest(updateReviewSchema),
  reviewController.updateReview,
);

reviewRouter.delete(
  "/:id",
  checkAuth(...ADMIN_ROLES),
  reviewController.deleteReview,
);

/**
 * Public product-scoped review list. BE-01 mounts this at `/products` so the
 * route resolves to `GET /products/:slug/reviews`. It lives in a separate
 * router so the review module never edits the product module's routes.
 */
export const productReviewRouter = Router();

productReviewRouter.get("/:slug/reviews", reviewController.getProductReviews);
