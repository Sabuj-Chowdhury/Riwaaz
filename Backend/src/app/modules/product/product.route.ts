import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import httpStatus from "http-status-codes";
import { multerUpload } from "../../config/multer.config";
import AppError from "../../errorHelpers/AppError";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import * as productController from "./product.controller";
import {
  createProductSchema,
  updateProductSchema,
} from "./product.validation";

const normalizeUploadError = (
  error: unknown,
  next: NextFunction,
): void => {
  if (error instanceof AppError) {
    next(error);
    return;
  }

  const message =
    error instanceof Error && error.message
      ? error.message
      : "Invalid image upload";

  next(new AppError(httpStatus.BAD_REQUEST, message));
};

const uploadProductFiles = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  multerUpload.array("files", 8)(req, res, (error: unknown) => {
    if (error) {
      normalizeUploadError(error, next);
      return;
    }
    next();
  });
};

const ensureValidJsonData = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const data: unknown = req.body?.data;
  if (typeof data === "string") {
    try {
      JSON.parse(data);
    } catch {
      next(new AppError(httpStatus.BAD_REQUEST, "Invalid data payload"));
      return;
    }
  }
  next();
};

export const productRouter = Router();

productRouter.get("/", productController.getProducts);

// Admin reads must be declared before `/:slug` so `/admin` is not treated as
// a product slug.
productRouter.get(
  "/admin",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  productController.getAdminProducts,
);
productRouter.get(
  "/admin/:slug",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  productController.getAdminProductBySlug,
);

productRouter.get("/:slug", productController.getProductBySlug);

productRouter.post(
  "/",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  uploadProductFiles,
  ensureValidJsonData,
  validateRequest(createProductSchema),
  productController.createProduct,
);

productRouter.patch(
  "/:id",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  uploadProductFiles,
  ensureValidJsonData,
  validateRequest(updateProductSchema),
  productController.updateProduct,
);

productRouter.delete(
  "/:id",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  productController.deleteProduct,
);
