import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import httpStatus from "http-status-codes";
import { multerUpload } from "../../config/multer.config";
import AppError from "../../errorHelpers/AppError";
import { checkAuth } from "../../middlewares/checkAuth";
import { validateRequest } from "../../middlewares/validateRequest";
import * as homepageController from "./homepage.controller";
import { updateHomepageSchema } from "./homepage.validation";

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

// Private helper: the shared multer wrapper in the collection module is not
// exported. A shared `runMulter` helper is proposed to BE-01 in the report.
const uploadHeroImage = (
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

export const homepageRouter = Router();

homepageRouter.get("/", homepageController.getHomepage);

homepageRouter.get(
  "/admin",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  homepageController.getAdminHomepage,
);

homepageRouter.patch(
  "/",
  checkAuth("SUPER_ADMIN", "ADMIN"),
  uploadHeroImage,
  ensureValidJsonData,
  validateRequest(updateHomepageSchema),
  homepageController.updateHomepage,
);
