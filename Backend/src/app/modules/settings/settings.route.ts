import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import httpStatus from "http-status-codes";
import { multerUpload } from "../../config/multer.config";
import AppError from "../../errorHelpers/AppError";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import * as settingsController from "./settings.controller";
import { updateSettingsSchema } from "./settings.validation";

const normalizeUploadError = (error: unknown, next: NextFunction): void => {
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

// Private helper: a shared multipart wrapper is proposed to BE-01 in the
// report so this block can live in one place for all modules.
const uploadSettingsImages = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  multerUpload.fields([
    { name: "logoLight", maxCount: 1 },
    { name: "logoDark", maxCount: 1 },
    { name: "favicon", maxCount: 1 },
  ])(req, res, (error: unknown) => {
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

export const settingsRouter = Router();

settingsRouter.get("/", settingsController.getSettings);

settingsRouter.patch(
  "/",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  uploadSettingsImages,
  ensureValidJsonData,
  validateRequest(updateSettingsSchema),
  settingsController.updateSettings,
);
