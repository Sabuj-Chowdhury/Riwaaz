import { Router } from "express";
import { authRouter } from "../modules/auth/auth.route";
import { collectionRouter } from "../modules/collection/collection.route";
import { dashboardRouter } from "../modules/dashboard/dashboard.route";
import { homepageRouter } from "../modules/homepage/homepage.route";
import { productRouter } from "../modules/product/product.route";
import {
  productReviewRouter,
  reviewRouter,
} from "../modules/review/review.route";
import { settingsRouter } from "../modules/settings/settings.route";
import { userRouter } from "../modules/user/user.route";

export const router = Router();

const moduleRoutes = [
  { path: "/auth", route: authRouter },
  { path: "/users", route: userRouter },
  { path: "/products", route: productRouter },
  { path: "/collections", route: collectionRouter },
  { path: "/homepage", route: homepageRouter },
  { path: "/settings", route: settingsRouter },
  { path: "/reviews", route: reviewRouter },
  { path: "/dashboard", route: dashboardRouter },
];

moduleRoutes.forEach(({ path, route }) => {
  router.use(path, route);
});

// Product-scoped review list (`GET /products/:slug/reviews`). Mounted at the
// same base as the product router; `/:slug` only matches one segment, so this
// does not shadow the product routes.
router.use("/products", productReviewRouter);
