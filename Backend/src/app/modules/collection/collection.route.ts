import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import httpStatus from "http-status-codes";
import { multerUpload } from "../../config/multer.config";
import AppError from "../../errorHelpers/AppError";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import * as collectionController from "./collection.controller";
import {
  createCollectionSchema,
  updateCollectionSchema,
} from "./collection.validation";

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

const uploadCollectionImage = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  multerUpload.single("file")(req, res, (error: unknown) => {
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

export const collectionRouter = Router();

collectionRouter.get(
  "/",
  collectionController.getCollections,
);
collectionRouter.get(
  "/admin",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  collectionController.getAdminCollections,
);
collectionRouter.get(
  "/:slug",
  collectionController.getCollectionBySlug,
);

collectionRouter.post(
  "/",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  uploadCollectionImage,
  ensureValidJsonData,
  validateRequest(createCollectionSchema),
  collectionController.createCollection,
);

collectionRouter.patch(
  "/:id",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  uploadCollectionImage,
  ensureValidJsonData,
  validateRequest(updateCollectionSchema),
  collectionController.updateCollection,
);

collectionRouter.delete(
  "/:id",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  collectionController.deleteCollection,
);
